// backend/controllers/invoiceController.js
const db = require('../config/db');
const Invoice = require('../models/invoiceModel');
const InvoiceItem = require('../models/invoiceItemModel');
const Client = require('../models/clientModel');
const Company = require('../models/companyModel');
const Product = require('../models/productModel');
const Audit = require('../models/auditModel');
const { sendInvoiceEmail } = require('../services/emailService');
const stripeCheckoutService = require('../services/stripeCheckoutService');
const PDFDocument = require('pdfkit');
const { publishFromRequest } = require('../events/publishers');
const { DOMAIN_EVENTS } = require('../events/eventTypes');
const { getRiskActionForLevel } = require('../services/riskScoreService');

const normalizeBaseUrl = (url) => String(url || '').replace(/\/$/, '');

const getRequestOrigin = (req) => {
  if (!req) return null;

  const forwardedProtoRaw = req.headers['x-forwarded-proto'];
  const forwardedHostRaw = req.headers['x-forwarded-host'];

  const forwardedProto = String(forwardedProtoRaw || '').split(',')[0].trim();
  const forwardedHost = String(forwardedHostRaw || '').split(',')[0].trim();

  const protocol = forwardedProto || req.protocol;
  const host = forwardedHost || req.get('host');

  if (!protocol || !host) {
    return null;
  }

  return normalizeBaseUrl(`${protocol}://${host}`);
};

const getBackendUrl = (req = null) => {
  if (process.env.BACKEND_URL) return normalizeBaseUrl(process.env.BACKEND_URL);
  if (process.env.API_URL) return normalizeBaseUrl(process.env.API_URL);
  const requestOrigin = getRequestOrigin(req);
  if (requestOrigin) return requestOrigin;
  return `http://localhost:${process.env.PORT || 5000}`;
};

const getPaymentRedirectUrl = (token, req = null) => `${getBackendUrl(req)}/api/invoices/payment/${token}/redirect`;

const sanitizeStripeCheckoutUrl = (url) => (url ? url.trim() : null);

const isStripeSessionActive = (session) => {
  if (!session || !session.url) return false;
  if (session.status !== 'open') return false;
  if (session.expires_at && session.expires_at <= Math.floor(Date.now() / 1000)) return false;
  return true;
};

let invoicePaymentColumnsCache = null;

async function getInvoicePaymentColumns() {
  if (invoicePaymentColumnsCache) {
    return invoicePaymentColumnsCache;
  }

  const [rows] = await db.query(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE()
       AND TABLE_NAME = 'invoices'
       AND COLUMN_NAME IN ('payment_link', 'payment_link_token', 'stripe_session_id')`
  );

  invoicePaymentColumnsCache = new Set(rows.map((row) => row.COLUMN_NAME));
  return invoicePaymentColumnsCache;
}

const extractTokenFromPaymentLink = (paymentLink) => {
  if (!paymentLink) return null;

  const fromFrontendPath = paymentLink.match(/\/pay\/([^/?#]+)/i);
  if (fromFrontendPath && fromFrontendPath[1]) {
    return fromFrontendPath[1];
  }

  const fromRedirectPath = paymentLink.match(/\/payment\/([^/?#]+)\/redirect/i);
  if (fromRedirectPath && fromRedirectPath[1]) {
    return fromRedirectPath[1];
  }

  return null;
};

const resolvePaymentTokenFromInvoice = (invoice) => {
  if (invoice.payment_link_token) {
    return invoice.payment_link_token;
  }
  return extractTokenFromPaymentLink(invoice.payment_link);
};

async function findInvoiceByPaymentToken(token) {
  const columns = await getInvoicePaymentColumns();

  if (columns.has('payment_link_token')) {
    const [invoices] = await db.query(
      `SELECT i.*,
              c.nom as client_nom, c.prenom as client_prenom, c.email as client_email,
              c.telephone as client_phone, c.rue as client_address
       FROM invoices i
       LEFT JOIN clients c ON i.client_id = c.id
       WHERE i.payment_link_token = ?`,
      [token]
    );
    return invoices[0] || null;
  }

  if (columns.has('payment_link')) {
    const [invoices] = await db.query(
      `SELECT i.*,
              c.nom as client_nom, c.prenom as client_prenom, c.email as client_email,
              c.telephone as client_phone, c.rue as client_address
       FROM invoices i
       LEFT JOIN clients c ON i.client_id = c.id
       WHERE i.payment_link LIKE ?
          OR i.payment_link LIKE ?`,
      [`%/pay/${token}%`, `%/payment/${token}/redirect%`]
    );
    return invoices[0] || null;
  }

  return null;
}

async function resolveActiveStripeCheckout(invoice, token, req = null) {
  if (invoice.stripe_session_id) {
    try {
      const existingSession = await stripeCheckoutService.getSessionDetails(invoice.stripe_session_id);
      if (isStripeSessionActive(existingSession)) {
        return {
          checkoutUrl: sanitizeStripeCheckoutUrl(existingSession.url),
          stripeSessionId: existingSession.id
        };
      }
      console.warn(`⚠️ Session Stripe expirée/invalide pour facture ${invoice.invoice_number}, création d'une nouvelle session`);
    } catch (stripeError) {
      console.warn(`⚠️ Session Stripe introuvable (${invoice.stripe_session_id}): ${stripeError.message}`);
    }
  }

  const company = await Company.getById(invoice.companyId);
  if (!company) {
    throw new Error(`Entreprise introuvable pour la facture ${invoice.invoice_number}`);
  }
  if (!invoice.client_email) {
    throw new Error(`Email client manquant pour la facture ${invoice.invoice_number}`);
  }

  const client = {
    id: invoice.client_id,
    nom: invoice.client_nom || '',
    prenom: invoice.client_prenom || '',
    email: invoice.client_email
  };

  const stripeSession = await stripeCheckoutService.createCheckoutSession(invoice, client, company, token);
  const checkoutUrl = sanitizeStripeCheckoutUrl(stripeSession.sessionUrl);
  if (!checkoutUrl || !stripeSession.sessionId) {
    throw new Error('Stripe n\'a pas retourné de session Checkout valide');
  }

  const paymentRedirectUrl = getPaymentRedirectUrl(token, req);

  try {
    await db.query(
      `UPDATE invoices
       SET payment_link = ?, stripe_session_id = ?
       WHERE id = ?`,
      [paymentRedirectUrl, stripeSession.sessionId, invoice.id]
    );
  } catch (saveError) {
    console.warn(`⚠️ Impossible de persister la session Stripe ${stripeSession.sessionId}: ${saveError.message}`);
  }

  return {
    checkoutUrl,
    stripeSessionId: stripeSession.sessionId
  };
}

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

    const requestedByProduct = new Map();
    for (const item of items) {
      const productId = Number(item.product_id || 0);
      const quantity = Number(item.quantity || 0);

      if (!productId || quantity <= 0) {
        continue;
      }

      requestedByProduct.set(
        productId,
        Number(requestedByProduct.get(productId) || 0) + quantity
      );
    }

    for (const [productId, totalQuantity] of requestedByProduct.entries()) {
      const product = await Product.getById(productId, req.user.companyId);
      if (!product) {
        return res.status(400).json({ success: false, message: `Produit introuvable (ID: ${productId})` });
      }

      if (Number(product.stock || 0) < totalQuantity) {
        return res.status(400).json({
          success: false,
          message: `Stock insuffisant pour le produit ${product.nom}`
        });
      }
    }
    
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
      createdBy: req.user.id,
      department: req.user.department || null
    });
    
    // Créer les lignes de facture
    for (const item of items) {
      await InvoiceItem.create({
        invoice_id: invoice.id,
        product_id: item.product_id || null,
        description: item.description,
        quantity: item.quantity,
        price: item.price,
        companyId: req.user.companyId
      });
    }

    const clientName = `${client.nom || ''} ${client.prenom || ''}`.trim() || client.nom || 'Client';

    await publishFromRequest(req, DOMAIN_EVENTS.FACTURE_CREEE, {
      companyId: req.user.companyId,
      invoiceId: invoice.id,
      invoiceNumber,
      amount,
      clientId: Number(client_id),
      clientName,
      items: items.map((item) => ({
        product_id: item.product_id || null,
        quantity: Number(item.quantity || 0),
        description: item.description
      }))
    });

    // ========== AUTO: Generate payment workflow (NEW) ==========
    try {
      if (client.email) {
        const paymentLinkService = require('../services/paymentLinkService');
        const emailTemplates = require('../services/emailTemplates');
        const { sendEmail } = require('../services/emailService');

        // Load company (needed for both Stripe and email)
        const company = await Company.getById(req.user.companyId);

        // 1. Generate payment token
        const paymentToken = await paymentLinkService.generatePaymentToken(invoice.id);
        console.log(`🔗 Payment token generated: ${paymentToken.substring(0, 16)}...`);

        const paymentRedirectUrl = getPaymentRedirectUrl(paymentToken, req);

        // 2. Create Stripe checkout session
        let stripeSessionId = null;
        try {
          const stripeSession = await stripeCheckoutService.createCheckoutSession(
            invoice,
            client,
            company,
            paymentToken
          );
          stripeSessionId = stripeSession.sessionId;
          console.log(`💳 Stripe session created: ${stripeSessionId}`);
        } catch (stripeError) {
          console.warn(`⚠️ Stripe session creation failed (non-blocking):`, stripeError.message);
        }

        // 3. Generate QR code
        const qrCodeBase64 = await paymentLinkService.generateQRCode(paymentRedirectUrl);
        console.log(`🎲 QR code generated`);

        // 4. Update invoice with payment tracking (non bloquant)
        try {
          const [columns] = await db.query(
            `SELECT COLUMN_NAME
             FROM INFORMATION_SCHEMA.COLUMNS
             WHERE TABLE_SCHEMA = DATABASE()
               AND TABLE_NAME = 'invoices'
               AND COLUMN_NAME IN ('payment_link', 'payment_link_token', 'qr_code_data', 'stripe_session_id', 'email_sent_at')`
          );

          const availableColumns = new Set(columns.map((col) => col.COLUMN_NAME));
          const updateClauses = [];
          const params = [];

          if (availableColumns.has('payment_link_token')) {
            updateClauses.push('payment_link_token = ?');
            params.push(paymentToken);
          }

          if (availableColumns.has('payment_link')) {
            updateClauses.push('payment_link = ?');
            params.push(paymentRedirectUrl);
          }

          if (availableColumns.has('qr_code_data')) {
            updateClauses.push('qr_code_data = ?');
            params.push(qrCodeBase64);
          }

          if (availableColumns.has('stripe_session_id')) {
            updateClauses.push('stripe_session_id = ?');
            params.push(stripeSessionId);
          }

          if (availableColumns.has('email_sent_at')) {
            updateClauses.push('email_sent_at = NOW()');
          }

          if (updateClauses.length > 0) {
            await db.query(
              `UPDATE invoices SET ${updateClauses.join(', ')} WHERE id = ?`,
              [...params, invoice.id]
            );
            console.log(`✅ Invoice payment metadata saved (${updateClauses.length} champs)`);
          } else {
            console.warn('⚠️ Aucun champ de suivi paiement disponible sur la table invoices');
          }
        } catch (dbUpdateError) {
          console.warn(`⚠️ Unable to persist payment metadata:`, dbUpdateError.message);
        }

        // 5. Send invoice email (non-blocking, fire-and-forget)
        const emailTemplate = emailTemplates.getInvoiceEmailTemplate(
          invoice,           // param 1: invoice
          client,            // param 2: client
          company,           // param 3: company
          paymentRedirectUrl, // param 4: checkoutUrl
          qrCodeBase64 && qrCodeBase64.startsWith('data:image/')
            ? 'cid:invoice-payment-qr'
            : qrCodeBase64
        );

        const qrAttachmentBase64 = qrCodeBase64 && qrCodeBase64.startsWith('data:image/')
          ? qrCodeBase64.split(',')[1]
          : null;

        // Send asynchronously without blocking
        sendEmail({
          to: client.email,
          subject: emailTemplate.subject,
          html: emailTemplate.html,
          attachments: qrAttachmentBase64
            ? [{
                filename: `qr-paiement-${invoice.invoice_number}.png`,
                content: qrAttachmentBase64,
                encoding: 'base64',
                cid: 'invoice-payment-qr'
              }]
            : []
        }).then(() => {
          console.log(`✉️ Invoice email sent to ${client.email}`);
        }).catch((error) => {
          console.warn(`⚠️ Email send failed (non-blocking):`, error.message);
        });
      }
    } catch (paymentError) {
      console.warn(`⚠️ Payment workflow setup failed (non-blocking):`, paymentError.message);
    }
    
    res.status(201).json({ 
      success: true, 
      data: invoice, 
      message: `Facture ${invoiceNumber} créée avec succès` 
    });
    
  } catch (error) {
    console.error('Erreur création facture:', error);
    if (error.message && (error.message.includes('Stock insuffisant') || error.message.includes('Produit introuvable'))) {
      return res.status(400).json({ success: false, message: error.message });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== 4. PUT modifier le statut ==========
exports.updateInvoiceStatus = async (req, res) => {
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
      try {
        await Invoice.update(req.params.id, {
          status,
          paid_at: new Date(),
          paid_by: req.user.id
        }, req.user.companyId);
      } catch (updateError) {
        if (updateError.code !== 'ER_BAD_FIELD_ERROR') {
          throw updateError;
        }

        await Invoice.update(req.params.id, {
          status,
          paid_at: new Date()
        }, req.user.companyId);
      }

      const [clientRows] = await db.query(
        'SELECT nom, prenom FROM clients WHERE id = ? AND companyId = ?',
        [invoice.client_id, req.user.companyId]
      );
      const clientName = `${clientRows[0]?.nom || ''} ${clientRows[0]?.prenom || ''}`.trim() || 'Client';

      await publishFromRequest(req, DOMAIN_EVENTS.PAIEMENT_RECU, {
        companyId: req.user.companyId,
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoice_number,
        amount: Number(invoice.amount || 0),
        clientId: invoice.client_id || null,
        clientName,
        paymentSource: 'manual'
      });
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
        await publishFromRequest(req, DOMAIN_EVENTS.AJUSTEMENT_STOCK, {
          companyId: req.user.companyId,
          productId: Number(item.product_id),
          deltaQuantity: Number(item.quantity || 0),
          reason: `Annulation facture ${invoice.invoice_number}`,
          notes: item.description || null
        });
      }
    }

    await InvoiceItem.deleteByInvoiceId(req.params.id, req.user.companyId);
    await Invoice.delete(req.params.id, req.user.companyId);

    try {
      const [clientRows] = await db.query(
        'SELECT nom, prenom FROM clients WHERE id = ? AND companyId = ?',
        [invoice.client_id, req.user.companyId]
      );
      const clientName = `${clientRows[0]?.nom || ''} ${clientRows[0]?.prenom || ''}`.trim() || 'Client';

      await publishFromRequest(req, DOMAIN_EVENTS.FACTURE_SUPPRIMEE, {
        companyId: req.user.companyId,
        invoiceId: Number(req.params.id),
        invoiceNumber: invoice.invoice_number,
        amount: Number(invoice.amount || 0),
        clientId: invoice.client_id || null,
        clientName,
        entityType: 'invoice'
      });
    } catch (eventError) {
      console.warn('⚠️ Event facture_supprimee non publié:', eventError.message);
    }
    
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

// ========== 7.b GET factures en retard avec score de risque ==========
exports.getOverdueInvoicesWithRisk = async (req, res) => {
  try {
    const validLevels = ['low', 'medium', 'high', 'critical'];
    const level = req.query.level && req.query.level !== 'all' ? String(req.query.level).toLowerCase() : null;

    if (level && !validLevels.includes(level)) {
      return res.status(400).json({ success: false, message: 'Niveau de risque invalide' });
    }

    const invoices = await Invoice.getOverdueWithRisk(req.user.companyId, level);
    const enriched = invoices.map((invoice) => ({
      ...invoice,
      recommended_action: getRiskActionForLevel(invoice.risk_level)
    }));

    res.json({ success: true, data: enriched });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== 7.c GET statistiques des niveaux de risque ==========
exports.getRiskStats = async (req, res) => {
  try {
    const stats = await Invoice.getRiskStats(req.user.companyId);
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== 7.d POST bloquer devis pour client à risque critique ==========
exports.blockQuoteForCriticalRisk = async (req, res) => {
  try {
    const invoice = await Invoice.getById(req.params.id, req.user.companyId);
    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Facture non trouvée' });
    }

    if (invoice.risk_level !== 'critical') {
      return res.status(400).json({
        success: false,
        message: 'Le blocage des devis est autorisé uniquement pour les factures au niveau critique.'
      });
    }

    const [clients] = await db.query(
      'SELECT id, nom, prenom, quote_blocked FROM clients WHERE id = ? AND companyId = ?',
      [invoice.client_id, req.user.companyId]
    );

    if (clients.length === 0) {
      return res.status(404).json({ success: false, message: 'Client introuvable' });
    }

    const client = clients[0];
    const alreadyBlocked = Boolean(client.quote_blocked);
    const reason = `Blocage automatique suite au risque critique (facture ${invoice.invoice_number})`;

    if (!alreadyBlocked) {
      await db.query(
        `UPDATE clients
         SET quote_blocked = 1,
             quote_block_reason = ?,
             quote_blocked_at = NOW()
         WHERE id = ? AND companyId = ?`,
        [reason, invoice.client_id, req.user.companyId]
      );
    }

    await Audit.log({
      userId: req.user.id,
      companyId: req.user.companyId,
      action: 'UPDATE',
      entity: 'client',
      entityId: invoice.client_id,
      details: {
        type: 'quote_block',
        reason,
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoice_number,
        previousBlockedState: alreadyBlocked,
        riskLevel: invoice.risk_level,
        riskScore: Number(invoice.risk_score || 0)
      },
      ipAddress: req.ip
    });

    return res.json({
      success: true,
      message: alreadyBlocked
        ? 'Ce client est déjà bloqué pour la création de devis.'
        : 'Les nouveaux devis ont été bloqués pour ce client.',
      data: {
        clientId: invoice.client_id,
        invoiceId: invoice.id,
        quoteBlocked: true
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ========== 8. POST envoyer une facture par email ==========
exports.sendInvoiceByEmail = async (req, res) => {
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
    try {
      await db.query(
        'UPDATE invoices SET status = ?, paid_at = NOW(), paid_by = ? WHERE id = ?',
        ['paid', req.user.id, id]
      );
    } catch (updateError) {
      if (updateError.code !== 'ER_BAD_FIELD_ERROR') {
        throw updateError;
      }

      await db.query(
        'UPDATE invoices SET status = ?, paid_at = NOW() WHERE id = ?',
        ['paid', id]
      );
    }

    const [clientRows] = await db.query(
      'SELECT nom, prenom FROM clients WHERE id = ? AND companyId = ?',
      [invoice.client_id, req.user.companyId]
    );
    const clientName = `${clientRows[0]?.nom || ''} ${clientRows[0]?.prenom || ''}`.trim() || 'Client';

    await publishFromRequest(req, DOMAIN_EVENTS.PAIEMENT_RECU, {
      companyId: req.user.companyId,
      invoiceId: Number(id),
      invoiceNumber: invoice.invoice_number,
      amount: Number(invoice.amount || 0),
      clientId: invoice.client_id || null,
      clientName,
      paymentSource: paymentIntentId ? 'stripe' : 'manual'
    });

    res.json({ 
      success: true, 
      message: 'Facture marquée comme payée' 
    });
  } catch (error) {
    console.error('❌ Erreur markAsPaid:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== GET /api/invoices/payment/:token - GET invoice by payment token (PUBLIC) ==========
exports.getInvoiceByPaymentToken = async (req, res) => {
  try {
    const { token } = req.params;

    const invoice = await findInvoiceByPaymentToken(token);

    if (!invoice) {
      return res.status(404).json({ 
        success: false, 
        message: 'Lien de paiement invalide' 
      });
    }

    // Vérifier que facture n'est pas déjà payée
    if (invoice.status === 'paid') {
      return res.status(410).json({ 
        success: false, 
        message: 'Cette facture a déjà été payée' 
      });
    }

    const paymentToken = resolvePaymentTokenFromInvoice(invoice) || token;
    const { checkoutUrl, stripeSessionId } = await resolveActiveStripeCheckout(invoice, paymentToken, req);

    // Récupérer les items
    const [items] = await db.query(
      `SELECT * FROM invoice_items WHERE invoice_id = ?`,
      [invoice.id]
    );

    res.json({
      success: true,
      data: {
        id: invoice.id,
        invoice_number: invoice.invoice_number,
        amount: invoice.amount,
        status: invoice.status,
        client: {
          nom: invoice.client_nom,
          email: invoice.client_email,
          phone: invoice.client_phone,
          address: invoice.client_address
        },
        items: items,
        total_ht: invoice.subtotal,
        tax: invoice.tva,
        total_ttc: invoice.amount,
        due_date: invoice.due_date,
        checkout_url: checkoutUrl,
        stripe_session_id: stripeSessionId || invoice.stripe_session_id,
        payment_link_token: paymentToken
      }
    });
  } catch (error) {
    console.error('❌ Erreur getInvoiceByPaymentToken:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== GET /api/invoices/payment/:token/redirect - Redirect to Stripe Checkout (PUBLIC) ==========
exports.redirectToStripeCheckoutByPaymentToken = async (req, res) => {
  try {
    const { token } = req.params;

    const invoice = await findInvoiceByPaymentToken(token);

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: 'Lien de paiement invalide'
      });
    }

    if (invoice.status === 'paid') {
      return res.status(410).json({
        success: false,
        message: 'Cette facture a déjà été payée'
      });
    }

    const paymentToken = resolvePaymentTokenFromInvoice(invoice) || token;
    const { checkoutUrl } = await resolveActiveStripeCheckout(invoice, paymentToken, req);
    return res.redirect(302, checkoutUrl);
  } catch (error) {
    console.error('❌ Erreur redirectToStripeCheckoutByPaymentToken:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ========== POST /api/invoices/:id/send-reminder - Send manual reminder ==========
exports.sendReminder = async (req, res) => {
  try {
    const { id } = req.params;

    // Vérifier que facture existe et appartient à l'entreprise
    const [invoices] = await db.query(
      `SELECT i.*,
              c.id as client_id,
              c.nom as client_nom,
              c.prenom as client_prenom,
              c.email as client_email
       FROM invoices i
       LEFT JOIN clients c ON i.client_id = c.id
       WHERE i.id = ? AND i.companyId = ?`,
      [id, req.user.companyId]
    );

    if (invoices.length === 0) {
      return res.status(404).json({ success: false, message: 'Facture non trouvée' });
    }

    const invoice = invoices[0];

    // Vérifier conditions
    if (invoice.status === 'paid') {
      return res.status(400).json({ 
        success: false, 
        message: 'Impossible d\'envoyer rappel pour facture payée' 
      });
    }

    if (invoice.reminder_count >= 3) {
      return res.status(400).json({ 
        success: false, 
        message: 'Nombre maximum de rappels atteint (3)' 
      });
    }

    if (!invoice.client_email) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email client manquant' 
      });
    }

    const paymentToken = resolvePaymentTokenFromInvoice(invoice);

    if (!paymentToken) {
      return res.status(400).json({
        success: false,
        message: 'Token de paiement manquant pour cette facture'
      });
    }

    try {
      // Importer services
      const { sendEmail } = require('../services/emailService');
      const emailTemplates = require('../services/emailTemplates');
      const paymentLinkService = require('../services/paymentLinkService');
      const company = await Company.getById(req.user.companyId);

      if (!company) {
        throw new Error('Entreprise introuvable');
      }

      const { stripeSessionId } = await resolveActiveStripeCheckout(
        invoice,
        paymentToken,
        req
      );

      const paymentRedirectUrl = getPaymentRedirectUrl(paymentToken, req);

      const qrCodeBase64 = await paymentLinkService.generateQRCode(paymentRedirectUrl);
      const qrAttachmentBase64 = qrCodeBase64 && qrCodeBase64.startsWith('data:image/')
        ? qrCodeBase64.split(',')[1]
        : null;

      // Calculer jours overdue
      const daysOverdue = Math.max(0, Math.floor(
        (new Date() - new Date(invoice.due_date)) / (1000 * 60 * 60 * 24)
      ));

      // Générer email
      const template = emailTemplates.getReminderEmailTemplate(
        invoice,
        {
          nom: invoice.client_nom,
          prenom: invoice.client_prenom,
          email: invoice.client_email
        },
        company,
        paymentRedirectUrl,
        qrAttachmentBase64 ? 'cid:reminder-payment-qr' : qrCodeBase64,
        daysOverdue
      );

      // Envoyer
      await sendEmail({
        to: invoice.client_email,
        subject: template.subject,
        html: template.html,
        attachments: qrAttachmentBase64
          ? [{
              filename: `qr-rappel-${invoice.invoice_number}.png`,
              content: qrAttachmentBase64,
              encoding: 'base64',
              cid: 'reminder-payment-qr'
            }]
          : []
      });

      // Mettre à jour
      await db.query(
        `UPDATE invoices 
         SET reminder_count = reminder_count + 1, 
             last_reminder_at = NOW(),
             stripe_session_id = ?
         WHERE id = ?`,
        [stripeSessionId || invoice.stripe_session_id, id]
      );

      console.log(`✉️ Rappel #${invoice.reminder_count + 1} envoyé à ${invoice.client_email}`);

      res.json({
        success: true,
        message: `✅ Rappel #${invoice.reminder_count + 1}/3 envoyé`,
        data: {
          invoice_id: id,
          reminder_count: invoice.reminder_count + 1,
          last_reminder_at: new Date()
        }
      });
    } catch (emailError) {
      console.error('❌ Erreur envoi email rappel:', emailError);
      res.status(500).json({ 
        success: false, 
        message: 'Erreur lors de l\'envoi du rappel: ' + emailError.message 
      });
    }
  } catch (error) {
    console.error('❌ Erreur sendReminder:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
