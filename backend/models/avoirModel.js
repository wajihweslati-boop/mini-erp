const db = require('../config/db');

const Avoir = {
  async getAll(companyId) {
    const [rows] = await db.query(
      `SELECT a.*, i.invoice_number, c.nom, c.prenom, c.email AS client_email,
              u.name AS created_by_name
       FROM avoirs a
       JOIN invoices i ON i.id = a.facture_liee
       JOIN clients c ON c.id = a.client_id
       LEFT JOIN users u ON u.id = a.created_by
       WHERE a.companyId = ?
       ORDER BY a.created_at DESC`,
      [companyId]
    );

    return rows;
  },

  async getById(id, companyId) {
    const [rows] = await db.query(
      `SELECT a.*, i.invoice_number, i.status AS invoice_status,
              c.nom, c.prenom, c.email AS client_email, c.telephone AS client_phone,
              u.name AS created_by_name
       FROM avoirs a
       JOIN invoices i ON i.id = a.facture_liee
       JOIN clients c ON c.id = a.client_id
       LEFT JOIN users u ON u.id = a.created_by
       WHERE a.id = ? AND a.companyId = ?
       LIMIT 1`,
      [id, companyId]
    );

    return rows[0] || null;
  },

  async getItems(avoirId, companyId) {
    const [rows] = await db.query(
      `SELECT ai.*, p.nom AS product_name, p.reference AS product_reference
       FROM avoir_items ai
       LEFT JOIN products p ON p.id = ai.product_id
       WHERE ai.avoir_id = ? AND ai.companyId = ?
       ORDER BY ai.id ASC`,
      [avoirId, companyId]
    );

    return rows;
  }
};

module.exports = Avoir;
