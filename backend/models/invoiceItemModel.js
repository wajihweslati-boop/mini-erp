// backend/models/invoiceItemModel.js
const db = require('../config/db');

const InvoiceItem = {
  // Créer une ligne de facture - calculer le total manuellement
  create: async (data) => {
    const { invoice_id, product_id, description, quantity, price, companyId } = data;
    
    // Calculer le total manuellement
    const total = quantity * price;
    
    const [result] = await db.query(
      'INSERT INTO invoice_items (invoice_id, product_id, description, quantity, price, total, companyId) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [invoice_id, product_id || null, description, quantity, price, total, companyId]
    );
    return { id: result.insertId, ...data, total };
  },

  // Récupérer les lignes d'une facture
  getByInvoiceId: async (invoice_id, companyId) => {
    const [rows] = await db.query(
      'SELECT * FROM invoice_items WHERE invoice_id = ? AND companyId = ?',
      [invoice_id, companyId]
    );
    return rows;
  },

  // Supprimer les lignes d'une facture
  deleteByInvoiceId: async (invoice_id, companyId) => {
    await db.query('DELETE FROM invoice_items WHERE invoice_id = ? AND companyId = ?', [invoice_id, companyId]);
    return true;
  }
};

module.exports = InvoiceItem;