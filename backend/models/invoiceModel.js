// backend/models/invoiceModel.js
const db = require('../config/db');

const Invoice = {
  // Récupérer toutes les factures d'une entreprise
  getAll: async (companyId) => {
    const [rows] = await db.query(
      `SELECT i.*, c.nom, c.prenom, c.email as client_email 
      FROM invoices i 
      LEFT JOIN clients c ON i.client_id = c.id 
      WHERE i.companyId = ?
      ORDER BY i.createdAt DESC`,
      [companyId]
    );
    return rows;
  },

  // Récupérer une facture par ID avec ses lignes
  getWithItems: async (id, companyId) => {
    const [invoice] = await db.query(
      'SELECT * FROM invoices WHERE id = ? AND companyId = ?',
      [id, companyId]
    );
    
    const [items] = await db.query(
      'SELECT * FROM invoice_items WHERE invoice_id = ? AND companyId = ?',
      [id, companyId]
    );
    
    const [client] = await db.query(
      'SELECT * FROM clients WHERE id = ? AND companyId = ?',
      [invoice[0]?.client_id, companyId]
    );
    
    return { 
      invoice: invoice[0], 
      items,
      client: client[0]
    };
  },

  // Récupérer une facture par ID (simple)
  getById: async (id, companyId) => {
    const [rows] = await db.query(
      'SELECT * FROM invoices WHERE id = ? AND companyId = ?',
      [id, companyId]
    );
    return rows[0];
  },

  // Créer une facture
  create: async (data) => {
    const { 
      invoice_number, client_id, amount, subtotal, tva, discount,
      status, invoice_date, due_date, notes, companyId, createdBy 
    } = data;
    
    const [result] = await db.query(
      `INSERT INTO invoices 
      (invoice_number, client_id, amount, subtotal, tva, discount, 
       status, invoice_date, due_date, notes, companyId, createdBy) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        invoice_number, client_id, amount, subtotal || amount, 
        tva || 0, discount || 0, status || 'pending', 
        invoice_date, due_date, notes || null, companyId, createdBy
      ]
    );
    return { id: result.insertId, ...data };
  },

  // Mettre à jour une facture
  update: async (id, data, companyId) => {
    const { amount, status, notes, paid_at, paid_by } = data;
    
    let query = 'UPDATE invoices SET ';
    const params = [];
    
    if (amount !== undefined) {
      query += 'amount = ?, ';
      params.push(amount);
    }
    if (status !== undefined) {
      query += 'status = ?, ';
      params.push(status);
    }
    if (notes !== undefined) {
      query += 'notes = ?, ';
      params.push(notes);
    }
    if (paid_at !== undefined) {
      query += 'paid_at = ?, ';
      params.push(paid_at);
    }
    if (paid_by !== undefined) {
      query += 'paid_by = ?, ';
      params.push(paid_by);
    }
    
    query = query.slice(0, -2);
    query += ' WHERE id = ? AND companyId = ?';
    params.push(id, companyId);
    
    await db.query(query, params);
    return { id, ...data };
  },

  // Supprimer une facture
  delete: async (id, companyId) => {
    await db.query('DELETE FROM invoices WHERE id = ? AND companyId = ?', [id, companyId]);
    return true;
  },

  // Récupérer les factures impayées en retard
  getOverdue: async (companyId) => {
    const [rows] = await db.query(
      `SELECT i.*, c.nom, c.prenom, c.email 
      FROM invoices i
      JOIN clients c ON i.client_id = c.id
      WHERE i.companyId = ? 
        AND i.status IN ('pending')
        AND i.due_date < CURDATE()
      ORDER BY i.due_date ASC`,
      [companyId]
    );
    return rows;
  },

  // Statistiques des factures
  getStats: async (companyId) => {
    const [total] = await db.query(
      'SELECT COUNT(*) as count FROM invoices WHERE companyId = ?',
      [companyId]
    );
    
    const [paid] = await db.query(
      'SELECT COUNT(*) as count, SUM(amount) as total FROM invoices WHERE companyId = ? AND status = "paid"',
      [companyId]
    );
    
    const [pending] = await db.query(
      'SELECT COUNT(*) as count, SUM(amount) as total FROM invoices WHERE companyId = ? AND status = "pending"',
      [companyId]
    );
    
    const [overdue] = await db.query(
      'SELECT COUNT(*) as count FROM invoices WHERE companyId = ? AND status = "pending" AND due_date < CURDATE()',
      [companyId]
    );

    return {
      total: total[0].count,
      paid: paid[0].count,
      paidAmount: paid[0].total || 0,
      pending: pending[0].count,
      pendingAmount: pending[0].total || 0,
      overdue: overdue[0].count
    };
  }
};

module.exports = Invoice;