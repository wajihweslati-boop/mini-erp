const db = require('../config/db');

const Subscription = {
  // Créer un abonnement
  create: async (data) => {
    const { client_id, product_id, name, amount, frequency, start_date } = data;
    
    // Calculer la prochaine date de facturation
    const nextBillingDate = calculateNextBillingDate(start_date, frequency);
    
    const [result] = await db.query(
      `INSERT INTO subscriptions 
       (client_id, product_id, name, amount, frequency, start_date, next_billing_date, status) 
       VALUES (?, ?, ?, ?, ?, ?, ?, 'active')`,
      [client_id, product_id, name, amount, frequency, start_date, nextBillingDate]
    );
    
    return { id: result.insertId, ...data, next_billing_date: nextBillingDate };
  },

  // Récupérer les abonnements à facturer aujourd'hui
  getDueSubscriptions: async () => {
    const today = new Date().toISOString().split('T')[0];
    const [rows] = await db.query(
      `SELECT s.*, c.nom, c.prenom, c.email, c.telephone,
              p.nom as product_name
       FROM subscriptions s
       JOIN clients c ON s.client_id = c.id
       JOIN products p ON s.product_id = p.id
       WHERE s.status = 'active' 
         AND s.next_billing_date <= ?
         AND (s.end_date IS NULL OR s.end_date >= ?)`,
      [today, today]
    );
    return rows;
  },

  // Mettre à jour la prochaine date de facturation
  updateNextBillingDate: async (subscriptionId, currentDate, frequency) => {
    const nextDate = calculateNextBillingDate(currentDate, frequency);
    await db.query(
      'UPDATE subscriptions SET next_billing_date = ?, last_billing_date = ? WHERE id = ?',
      [nextDate, currentDate, subscriptionId]
    );
    return nextDate;
  },

  // Suspendre un abonnement
  pause: async (id) => {
    await db.query('UPDATE subscriptions SET status = "paused" WHERE id = ?', [id]);
    return true;
  },

  // Réactiver un abonnement
  resume: async (id) => {
    await db.query('UPDATE subscriptions SET status = "active" WHERE id = ?', [id]);
    return true;
  },

  // Annuler un abonnement
  cancel: async (id) => {
    await db.query('UPDATE subscriptions SET status = "cancelled" WHERE id = ?', [id]);
    return true;
  },

  // Récupérer les abonnements d'un client
  getByClient: async (clientId) => {
    const [rows] = await db.query(
      `SELECT s.*, p.nom as product_name 
       FROM subscriptions s
       JOIN products p ON s.product_id = p.id
       WHERE s.client_id = ? 
       ORDER BY s.created_at DESC`,
      [clientId]
    );
    return rows;
  }
};

// Fonction utilitaire pour calculer la prochaine date
const calculateNextBillingDate = (currentDate, frequency) => {
  const date = new Date(currentDate);
  switch (frequency) {
    case 'weekly':
      date.setDate(date.getDate() + 7);
      break;
    case 'monthly':
      date.setMonth(date.getMonth() + 1);
      break;
    case 'quarterly':
      date.setMonth(date.getMonth() + 3);
      break;
    case 'yearly':
      date.setFullYear(date.getFullYear() + 1);
      break;
    default:
      date.setMonth(date.getMonth() + 1);
  }
  return date.toISOString().split('T')[0];
};

module.exports = Subscription;