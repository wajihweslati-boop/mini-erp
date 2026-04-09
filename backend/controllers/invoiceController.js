// backend/controllers/invoiceController.js
const db = require('../config/db');
const Invoice = require('../models/invoiceModel');
const InvoiceItem = require('../models/invoiceItemModel');
const Client = require('../models/clientModel');
const Product = require('../models/productModel');
const { sendInvoiceEmail } = require('../services/emailService');
const PDFDocument = require('pdfkit');
const NotificationService = require('../services/notificationService');
const LOW_STOCK_THRESHOLD = 5;

// ========== Fonction utilitaire pour générer un numéro de facture unique ==========
const generateInvoiceNumber = async (companyId) => {
  const year = new Date().getFullYear();
  
  try {
    // Récupérer le dernier numéro de facture pour cette entreprise
    const [lastInvoice] = await db.query(
      `SELECT invoice_number FROM invoices 
       WHERE companyId = ? 
       AND invoice_number LIKE ? 
       ORDER BY id DESC LIMIT 1`,
      [companyId, `FACT-${year}-%`]
    );
    
    let nextNumber = 1;
    
    if (lastInvoice.length > 0) {
      // Extraire le numéro de la dernière facture
      const lastNumber = parseInt(lastInvoice[0].invoice_number.split('-')[2]);
      nextNumber = lastNumber + 1;
      console.log(`📊 Dernier numéro trouvé: ${lastNumber}, nouveau: ${nextNumber}`);
    } else {
      console.log(`📊 Aucune facture pour ${year}, départ à 1`);
    }
    
    const newNumber = `FACT-${year}-${nextNumber.toString().padStart(4, '0')}`;
    console.log(`📊 Nouveau numéro généré: ${newNumber}`);
    return newNumber;
    
  } catch (error) {
    console.error('Erreur génération numéro:', error);
    // Fallback: utiliser timestamp
    return `FACT-${year}-${Date.now().toString().slice(-4)}`;
  }
};

// ========== Fonction pour générer le PDF ==========
const generatePDFBuffer = async (invoice, company) => {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    let buffers = [];
    
    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => {
      const pdfBuffer = Buffer.concat(buffers);
      resolve(pdfBuffer);
    });
    doc.on('error', reject);
    
    // En-tête
    doc.fillColor('#667eea')
       .rect(0, 0, doc.page.width, 80)
       .fill();
    
    doc.fillColor('white')
       .fontSize(24)
       .text('FACTURE', 50, 25);
    
    doc.fontSize(12)
       .text(invoice.invoice.invoice_number, 50, 50);
    
    // Informations entreprise
    doc.fillColor('black')
       .fontSize(10)
       .text(company.name, doc.page.width - 150, 25, { align: 'right' })
       .text(company.email, doc.page.width - 150, 40, { align: 'right' })
       .text(company.phone, doc.page.width - 150, 55, { align: 'right' });
    
    // Informations client
    doc.fontSize(10)
       .text('Facturé à :', 50, 100)
       .fontSize(9)
       .text(`${invoice.client?.nom} ${invoice.client?.prenom}`, 50, 115)
       .text(invoice.client?.email, 50, 130)
       .text(invoice.client?.telephone, 50, 145);
    
    // Détails facture
    doc.text('Date :', doc.page.width - 100, 100)
       .text(new Date(invoice.invoice.invoice_date).toLocaleDateString('fr-FR'), doc.page.width - 50, 100, { align: 'right' })
       .text('Échéance :', doc.page.width - 100, 115)
       .text(new Date(invoice.invoice.due_date).toLocaleDateString('fr-FR'), doc.page.width - 50, 115, { align: 'right' });
    
    // Tableau des articles
    let startY = 180;
    doc.fontSize(10)
       .font('Helvetica-Bold')
       .text('Description', 50, startY)
       .text('Qté', 300, startY)
       .text('Prix HT', 370, startY)
       .text('Total', 450, startY);
    
    doc.moveTo(50, startY + 5)
       .lineTo(doc.page.width - 50, startY + 5)
       .stroke();
    
    let currentY = startY + 15;
    doc.font('Helvetica');
    
    invoice.items?.forEach(item => {
      const price = parseFloat(item.price) || 0;
      const quantity = parseInt(item.quantity) || 0;
      const total = price * quantity;
      
      doc.text(item.description || '-', 50, currentY)
         .text(quantity.toString(), 300, currentY)
         .text(`${price.toFixed(2)} €`, 370, currentY)
         .text(`${total.toFixed(2)} €`, 450, currentY);
      currentY += 20;
    });
    
    // Total
    doc.moveTo(50, currentY + 10)
       .lineTo(doc.page.width - 50, currentY + 10)
       .stroke();
    
    const amount = parseFloat(invoice.invoice.amount) || 0;
    doc.font('Helvetica-Bold')
       .text('Total TTC :', 350, currentY + 20)
       .text(`${amount.toFixed(2)} €`, 450, currentY + 20, { align: 'right' });
    
    doc.end();
  });
};

// ========== 1. GET toutes les factures ==========
exports.getInvoices = async (req, res) => {
  try {
    const invoices = await Invoice.getAll(req.user.companyId);
    res.json({ success: true, data: invoices });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== 2. GET une facture par ID ==========
exports.getInvoice = async (req, res) => {
  try {
    const data = await Invoice.getWithItems(req.params.id, req.user.companyId);
    if (!data.invoice) {
      return res.status(404).json({ success: false, message: 'Facture non trouvée' });
    }
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== 3. POST créer une facture ==========
exports.createInvoice = async (req, res) => {
  if (req.user.role !== 'admin' && req.user.role !== 'manager') {
    return res.status(403).json({ 
      success: false, 
      message: 'Accès refusé. Seuls les administrateurs et managers peuvent créer des factures.' 
    });
  }

  try {
    const { client_id, items, notes, discount, invoice_date, due_date } = req.body;
    
    // Validation
    if (!client_id) {
      return res.status(400).json({ success: false, message: 'Client requis' });
    }
    
    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'La facture doit contenir au moins un article' });
    }
    
    // Vérifier le client
    const client = await Client.getById(client_id, req.user.companyId);
    if (!client) {
      return res.status(400).json({ success: false, message: 'Client non trouvé' });
    }
    
    // Calculs
    let subtotal = 0;
    let totalTva = 0;
    
    for (const item of items) {
      if (!item.description) {
        return res.status(400).json({ success: false, message: 'Tous les articles doivent avoir une description' });
      }
      if (item.quantity <= 0) {
        return res.status(400).json({ success: false, message: 'Les quantités doivent être supérieures à 0' });
      }
      if (item.price <= 0) {
        return res.status(400).json({ success: false, message: 'Les prix doivent être supérieurs à 0' });
      }
      
      const itemTotal = item.quantity * item.price;
      subtotal += itemTotal;
      totalTva += itemTotal * (item.tva || 20) / 100;
    }
    
    const discountAmount = discount ? (subtotal * discount / 100) : 0;
    const amount = subtotal + totalTva - discountAmount;
    
    const invoiceDate = invoice_date || new Date();
    const dueDate = due_date || new Date(new Date(invoiceDate).setDate(new Date(invoiceDate).getDate() + 30));
    
    const invoiceNumber = await generateInvoiceNumber(req.user.companyId);
    
    // Créer la facture
    const invoice = await Invoice.create({
      invoice_number: invoiceNumber,
      client_id,
      amount,
      subtotal,
      tva: totalTva,
      discount: discount || 0,
      status: 'pending',
      invoice_date: invoiceDate,
      due_date: dueDate,
      notes: notes || null,
      companyId: req.user.companyId,
      createdBy: req.user.id
    });
    
    // Créer les lignes de facture
    const lowStockProducts = new Map();
    for (const item of items) {
      await InvoiceItem.create({
        invoice_id: invoice.id,
        product_id: item.product_id || null,
        description: item.description,
        quantity: item.quantity,
        price: item.price,
        companyId: req.user.companyId
      });
      
      if (item.product_id) {
        const product = await Product.getById(item.product_id, req.user.companyId);
        if (!product) {
          throw new Error(`Produit introuvable (ID: ${item.product_id})`);
        }

        const currentStock = Number(product.stock || 0);
        const quantityToDeduct = Number(item.quantity || 0);
        const updatedStock = currentStock - quantityToDeduct;

        if (updatedStock < 0) {
          throw new Error(`Stock insuffisant pour le produit ${product.nom}`);
        }

        await Product.updateStock(item.product_id, updatedStock, req.user.companyId);

        if (updatedStock <= LOW_STOCK_THRESHOLD) {
          lowStockProducts.set(product.id, {
            id: product.id,
            nom: product.nom,
            stock: updatedStock
          });
        }
      }
    }
    
    try {
      const io = req.app.get('io');
      const notificationService = new NotificationService(io);
      const clientName = `${client.nom || ''} ${client.prenom || ''}`.trim() || client.nom || 'Client';

      await notificationService.notifyInvoiceCreated({
        companyId: req.user.companyId,
        creatorId: req.user.id,
        creatorName: req.user.name || 'Un utilisateur',
        invoiceId: invoice.id,
        invoiceNumber,
        amount,
        clientName
      });

      for (const product of lowStockProducts.values()) {
        await notificationService.notifyLowStock({
          companyId: req.user.companyId,
          productId: product.id,
          productName: product.nom,
          currentStock: product.stock,
          threshold: LOW_STOCK_THRESHOLD,
          triggeredBy: req.user.id
        });
      }
    } catch (notifyError) {
      console.error('Erreur notifications createInvoice:', notifyError.message);
    }
    
    res.status(201).json({ 
      success: true, 
      data: invoice, 
      message: `Facture ${invoiceNumber} créée avec succès` 
    });
    
  } catch (error) {
    console.error('Erreur création facture:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== 4. PUT modifier le statut ==========
exports.updateInvoiceStatus = async (req, res) => {
  if (req.user.role !== 'admin' && req.user.role !== 'manager') {
    return res.status(403).json({ 
      success: false, 
      message: 'Accès refusé. Seuls les administrateurs et managers peuvent modifier le statut.' 
    });
  }

  try {
    const { status } = req.body;
    
    const validStatuses = ['draft', 'pending', 'paid', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Statut invalide' });
    }

    const invoice = await Invoice.getById(req.params.id, req.user.companyId);
    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Facture non trouvée' });
    }

    if (status === 'paid' && invoice.status !== 'paid') {
      await Invoice.update(req.params.id, { 
        status, 
        paid_at: new Date(),
        paid_by: req.user.id
      }, req.user.companyId);

      try {
        const io = req.app.get('io');
        const notificationService = new NotificationService(io);
        const [clientRows] = await db.query(
          'SELECT user_id FROM clients WHERE id = ?',
          [invoice.client_id]
        );

        await notificationService.notifyInvoicePaid({
          companyId: req.user.companyId,
          actorId: req.user.id,
          actorName: req.user.name || 'Un utilisateur',
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoice_number,
          amount: Number(invoice.amount || 0),
          clientUserId: clientRows[0]?.user_id || null
        });
      } catch (notifyError) {
        console.error('Erreur notifications updateInvoiceStatus:', notifyError.message);
      }
    } else {
      await Invoice.update(req.params.id, { status }, req.user.companyId);
    }

    res.json({ success: true, message: `Statut mis à jour: ${status}` });
    
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== 5. DELETE supprimer une facture ==========
exports.deleteInvoice = async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ 
      success: false, 
      message: 'Accès refusé. Seuls les administrateurs peuvent supprimer des factures.' 
    });
  }

  try {
    const invoice = await Invoice.getById(req.params.id, req.user.companyId);
    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Facture non trouvée' });
    }

    if (invoice.status === 'paid') {
      return res.status(400).json({ 
        success: false, 
        message: 'Impossible de supprimer une facture déjà payée' 
      });
    }

    const items = await InvoiceItem.getByInvoiceId(req.params.id, req.user.companyId);
    for (const item of items) {
      if (item.product_id) {
        await Product.restoreStock(item.product_id, item.quantity, req.user.companyId);
      }
    }

    await InvoiceItem.deleteByInvoiceId(req.params.id, req.user.companyId);
    await Invoice.delete(req.params.id, req.user.companyId);
    
    res.json({ success: true, message: 'Facture supprimée' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== 6. GET statistiques ==========
exports.getInvoiceStats = async (req, res) => {
  try {
    const stats = await Invoice.getStats(req.user.companyId);
    
    const [monthlyStats] = await db.query(
      `SELECT 
        DATE_FORMAT(invoice_date, '%Y-%m') as month,
        COUNT(*) as count,
        SUM(amount) as total
      FROM invoices 
      WHERE companyId = ? 
        AND invoice_date >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
      GROUP BY DATE_FORMAT(invoice_date, '%Y-%m')
      ORDER BY month DESC`,
      [req.user.companyId]
    );

    res.json({ 
      success: true, 
      data: {
        ...stats,
        monthly: monthlyStats || []
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== 7. GET factures impayées ==========
exports.getOverdueInvoices = async (req, res) => {
  try {
    const invoices = await Invoice.getOverdue(req.user.companyId);
    res.json({ success: true, data: invoices });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== 8. POST envoyer une facture par email ==========
exports.sendInvoiceByEmail = async (req, res) => {
  if (req.user.role !== 'admin' && req.user.role !== 'manager') {
    return res.status(403).json({ 
      success: false, 
      message: 'Accès refusé. Seuls les administrateurs et managers peuvent envoyer des factures.' 
    });
  }

  try {
    const { email } = req.body;
    
    // Récupérer la facture complète
    const invoiceData = await Invoice.getWithItems(req.params.id, req.user.companyId);
    
    if (!invoiceData.invoice) {
      return res.status(404).json({ success: false, message: 'Facture non trouvée' });
    }
    
    // Récupérer les infos de l'entreprise
    const [companies] = await db.query(
      'SELECT * FROM companies WHERE id = ?',
      [req.user.companyId]
    );
    const company = companies[0];
    
    // Générer le PDF
    const pdfBuffer = await generatePDFBuffer(invoiceData, company);
    
    // Envoyer l'email
    const emailSent = await sendInvoiceEmail(email, invoiceData, company, pdfBuffer);
    
    if (emailSent) {
      res.json({ 
        success: true, 
        message: `Facture ${invoiceData.invoice.invoice_number} envoyée à ${email}` 
      });
    } else {
      res.status(500).json({ 
        success: false, 
        message: 'Erreur lors de l\'envoi de l\'email' 
      });
    }
    
  } catch (error) {
    console.error('Erreur envoi email:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== 9. MARQUER UNE FACTURE COMME PAYÉE (PAIEMENT EN LIGNE) ==========
exports.markAsPaid = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentIntentId } = req.body;

    // Vérifier que la facture existe et appartient à l'entreprise
    const [invoices] = await db.query(
      'SELECT * FROM invoices WHERE id = ? AND companyId = ?',
      [id, req.user.companyId]
    );
    if (invoices.length === 0) {
      return res.status(404).json({ success: false, message: 'Facture non trouvée' });
    }

    const invoice = invoices[0];

    if (invoice.status === 'paid') {
      return res.status(400).json({ success: false, message: 'Facture déjà payée' });
    }

    // Mettre à jour le statut
    await db.query(
      'UPDATE invoices SET status = ?, paid_at = NOW(), paid_by = ? WHERE id = ?',
      ['paid', req.user.id, id]
    );

    // Enregistrer dans l'audit (optionnel)
    await db.query(
      `INSERT INTO audit_logs 
       (user_id, company_id, action, entity, entity_id, details, ip_address) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, req.user.companyId, 'UPDATE', 'invoice', id, 
       JSON.stringify({ status: 'paid', paymentIntentId }), req.ip]
    );

    try {
      const io = req.app.get('io');
      const notificationService = new NotificationService(io);
      const [clientRows] = await db.query(
        'SELECT user_id FROM clients WHERE id = ?',
        [invoice.client_id]
      );

      await notificationService.notifyInvoicePaid({
        companyId: req.user.companyId,
        actorId: req.user.id,
        actorName: req.user.name || 'Un utilisateur',
        invoiceId: Number(id),
        invoiceNumber: invoice.invoice_number,
        amount: Number(invoice.amount || 0),
        clientUserId: clientRows[0]?.user_id || null
      });
    } catch (notifyError) {
      console.error('Erreur notifications markAsPaid:', notifyError.message);
    }

    res.json({ 
      success: true, 
      message: 'Facture marquée comme payée' 
    });
  } catch (error) {
    console.error('❌ Erreur markAsPaid:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
