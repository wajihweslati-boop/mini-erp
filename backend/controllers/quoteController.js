const db = require('../config/db');
const Quote = require('../models/quoteModel');

const toSqlDate = (date) => date.toISOString().slice(0, 10);

const resolveValidUntil = (rawValue) => {
  const value = typeof rawValue === 'string' ? rawValue.trim() : rawValue;

  if (!value) {
    const fallbackDate = new Date();
    fallbackDate.setDate(fallbackDate.getDate() + 30);
    return toSqlDate(fallbackDate);
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return toSqlDate(parsed);
};

// Récupérer tous les devis
exports.getQuotes = async (req, res) => {
  try {
    const quotes = await Quote.getAll(req.user.companyId);
    res.json({ success: true, data: quotes });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Récupérer un devis par ID
exports.getQuote = async (req, res) => {
  try {
    const data = await Quote.getWithItems(req.params.id, req.user.companyId);
    if (!data.quote) {
      return res.status(404).json({ success: false, message: 'Devis non trouvé' });
    }
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Créer un devis
exports.createQuote = async (req, res) => {
  try {
    const { client_id, items, notes, valid_until, discount } = req.body;
    const validUntilDate = resolveValidUntil(valid_until);

    if (!validUntilDate) {
      return res.status(400).json({ success: false, message: 'Date de validité invalide' });
    }

    // Vérifier le client
    const [clientRows] = await db.query(
      'SELECT id, quote_blocked, quote_block_reason FROM clients WHERE id = ? AND companyId = ?',
      [client_id, req.user.companyId]
    );
    if (clientRows.length === 0) {
      return res.status(400).json({ success: false, message: 'Client non trouvé' });
    }
    if (clientRows[0].quote_blocked) {
      return res.status(403).json({
        success: false,
        message: clientRows[0].quote_block_reason || 'Création de devis bloquée pour ce client.'
      });
    }

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Ajoutez au moins un article' });
    }

    // Calculs
    let subtotal = 0;
    let totalTva = 0;
    for (const item of items) {
      const itemTotal = item.quantity * item.price;
      subtotal += itemTotal;
      totalTva += itemTotal * (item.tva || 20) / 100;
    }
    const discountAmount = discount ? (subtotal * discount / 100) : 0;
    const amount = subtotal + totalTva - discountAmount;

    // Générer un numéro de devis unique
    const year = new Date().getFullYear();
    const [count] = await db.query('SELECT COUNT(*) as c FROM quotes WHERE companyId = ? AND YEAR(createdAt) = ?', [req.user.companyId, year]);
    const quoteNumber = `DEV-${year}-${(count[0].c + 1).toString().padStart(4, '0')}`;

    const [result] = await db.query(
      `INSERT INTO quotes 
       (quote_number, client_id, amount, subtotal, tva, discount, status, valid_until, notes, companyId, createdBy)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [quoteNumber, client_id, amount, subtotal, totalTva, discount || 0, 'draft', validUntilDate, notes || null, req.user.companyId, req.user.id]
    );

    for (const item of items) {
      await db.query(
        `INSERT INTO quote_items (quote_id, product_id, description, quantity, price, tva, total, companyId)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [result.insertId, item.product_id || null, item.description, item.quantity, item.price, item.tva || 20, item.quantity * item.price, req.user.companyId]
      );
    }

    res.status(201).json({ success: true, data: { id: result.insertId, quote_number: quoteNumber }, message: 'Devis créé' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Mettre à jour un devis (statut uniquement)
exports.updateQuoteStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['draft', 'sent', 'accepted', 'refused', 'expired'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Statut invalide' });
    }

    const quote = await Quote.getById(req.params.id, req.user.companyId);
    if (!quote) {
      return res.status(404).json({ success: false, message: 'Devis non trouvé' });
    }

    await Quote.update(req.params.id, { status }, req.user.companyId);
    res.json({ success: true, message: 'Statut mis à jour' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Transformer devis en facture
exports.convertToInvoice = async (req, res) => {
  try {
    const result = await Quote.convertToInvoice(req.params.id, req.user.companyId, req.user.id);
    res.json({ success: true, data: result, message: 'Devis converti en facture' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Supprimer un devis
exports.deleteQuote = async (req, res) => {
  try {
    await Quote.delete(req.params.id, req.user.companyId);
    res.json({ success: true, message: 'Devis supprimé' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
