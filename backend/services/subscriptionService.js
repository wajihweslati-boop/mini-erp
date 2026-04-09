const db = require('../config/db');

const subscriptionService = {
  // Get subscription by ID with company scope
  getById: async (id, companyId) => {
    const [rows] = await db.query(
      `SELECT s.*, c.nom as client_name, c.prenom as client_firstname, p.nom as product_name
       FROM subscriptions s
       JOIN clients c ON s.client_id = c.id
       LEFT JOIN products p ON s.product_id = p.id
       WHERE s.id = ? AND s.companyId = ?`,
      [id, companyId]
    );
    return rows[0] || null;
  },

  // Get subscriptions by client
  getByClient: async (clientId, companyId) => {
    const [rows] = await db.query(
      `SELECT s.*, p.nom as product_name
       FROM subscriptions s
       LEFT JOIN products p ON s.product_id = p.id
       WHERE s.client_id = ? AND s.companyId = ?
       ORDER BY s.created_at DESC`,
      [clientId, companyId]
    );
    return rows;
  }
};

module.exports = subscriptionService;
