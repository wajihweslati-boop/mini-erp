// backend/models/quoteModel.js
const db = require('../config/db');

const Quote = {
  // Récupérer tous les devis d'une entreprise
  getAll: async (companyId) => {
    const [rows] = await db.query(
      `SELECT q.*, c.nom, c.prenom, c.email as client_email 
       FROM quotes q 
       LEFT JOIN clients c ON q.client_id = c.id 
       WHERE q.companyId = ?
       ORDER BY q.createdAt DESC`,
      [companyId]
    );
    return rows;
  },

  // Récupérer un devis avec ses lignes
  getWithItems: async (id, companyId) => {
    const [quote] = await db.query(
      'SELECT * FROM quotes WHERE id = ? AND companyId = ?',
      [id, companyId]
    );
    const [items] = await db.query(
      'SELECT * FROM quote_items WHERE quote_id = ? AND companyId = ?',
      [id, companyId]
    );
    const [client] = await db.query(
      'SELECT * FROM clients WHERE id = ? AND companyId = ?',
      [quote[0]?.client_id, companyId]
    );
    return { quote: quote[0], items, client: client[0] };
  },

  // Récupérer un devis par ID (simple)
  getById: async (id, companyId) => {
    const [rows] = await db.query(
      'SELECT * FROM quotes WHERE id = ? AND companyId = ?',
      [id, companyId]
    );
    return rows[0];
  },

  // Créer un devis
  create: async (data) => {
    const { quote_number, client_id, amount, subtotal, tva, discount, status, valid_until, notes, companyId, createdBy } = data;
    const [result] = await db.query(
      `INSERT INTO quotes (quote_number, client_id, amount, subtotal, tva, discount, status, valid_until, notes, companyId, createdBy) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [quote_number, client_id, amount, subtotal, tva, discount, status || 'draft', valid_until, notes || null, companyId, createdBy]
    );
    return { id: result.insertId, ...data };
  },

  // Mettre à jour un devis
  update: async (id, data, companyId) => {
    const { status, notes } = data;
    await db.query(
      'UPDATE quotes SET status = ?, notes = ? WHERE id = ? AND companyId = ?',
      [status, notes, id, companyId]
    );
    return true;
  },

  // Transformer devis en facture
  convertToInvoice: async (quoteId, companyId, userId) => {
    const quote = await Quote.getWithItems(quoteId, companyId);
    if (!quote.quote) throw new Error('Devis non trouvé');

    // Générer numéro de facture
    const year = new Date().getFullYear();
    const [count] = await db.query(
      'SELECT COUNT(*) as count FROM invoices WHERE companyId = ? AND YEAR(createdAt) = ?',
      [companyId, year]
    );
    const invoiceNumber = `FACT-${year}-${(count[0].count + 1).toString().padStart(4, '0')}`;

    // Créer la facture
    const [result] = await db.query(
      `INSERT INTO invoices 
       (invoice_number, client_id, amount, subtotal, tva, discount, status, invoice_date, due_date, notes, companyId, createdBy) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [invoiceNumber, quote.quote.client_id, quote.quote.amount, quote.quote.subtotal, 
       quote.quote.tva, quote.quote.discount, 'pending', new Date(), 
       new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), 
       `Devis ${quote.quote.quote_number} converti en facture`, companyId, userId]
    );

    // Copier les lignes
    for (const item of quote.items) {
      await db.query(
        `INSERT INTO invoice_items (invoice_id, product_id, description, quantity, price, tva, total, companyId) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [result.insertId, item.product_id, item.description, item.quantity, item.price, item.tva, item.total, companyId]
      );
    }

    // Mettre à jour le statut du devis
    await Quote.update(quoteId, { status: 'accepted' }, companyId);

    return { invoiceId: result.insertId, invoiceNumber };
  },

  // Supprimer un devis
  delete: async (id, companyId) => {
    await db.query('DELETE FROM quote_items WHERE quote_id = ? AND companyId = ?', [id, companyId]);
    await db.query('DELETE FROM quotes WHERE id = ? AND companyId = ?', [id, companyId]);
    return true;
  }
};

module.exports = Quote;