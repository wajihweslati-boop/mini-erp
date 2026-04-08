const db = require('../config/db');

const Stock = {
  // Enregistrer une entrée de stock
  addEntry: async (data) => {
    const { product_id, quantity, reason, notes, companyId, userId } = data;
    const [result] = await db.query(
      `INSERT INTO stock_movements (product_id, quantity, type, reason, notes, companyId, userId) 
       VALUES (?, ?, 'entry', ?, ?, ?, ?)`,
      [product_id, quantity, reason, notes, companyId, userId]
    );
    
    // Mettre à jour le stock du produit
    await db.query(
      'UPDATE products SET stock = stock + ? WHERE id = ? AND companyId = ?',
      [quantity, product_id, companyId]
    );
    
    return { id: result.insertId };
  },

  // Enregistrer une sortie de stock
  addExit: async (data) => {
    const { product_id, quantity, reason, notes, companyId, userId } = data;
    
    // Vérifier le stock disponible
    const [product] = await db.query(
      'SELECT stock FROM products WHERE id = ? AND companyId = ?',
      [product_id, companyId]
    );
    
    if (product[0].stock < quantity) {
      throw new Error('Stock insuffisant');
    }
    
    const [result] = await db.query(
      `INSERT INTO stock_movements (product_id, quantity, type, reason, notes, companyId, userId) 
       VALUES (?, ?, 'exit', ?, ?, ?, ?)`,
      [product_id, quantity, reason, notes, companyId, userId]
    );
    
    await db.query(
      'UPDATE products SET stock = stock - ? WHERE id = ? AND companyId = ?',
      [quantity, product_id, companyId]
    );
    
    return { id: result.insertId };
  },

  // Récupérer l'historique des mouvements
  getMovements: async (productId, companyId, limit = 50) => {
    const [rows] = await db.query(
      `SELECT sm.*, u.name as user_name 
       FROM stock_movements sm
       LEFT JOIN users u ON sm.userId = u.id
       WHERE sm.product_id = ? AND sm.companyId = ?
       ORDER BY sm.createdAt DESC
       LIMIT ?`,
      [productId, companyId, limit]
    );
    return rows;
  },

  // Récupérer les alertes stock faible
  getLowStockAlerts: async (companyId, threshold = 5) => {
    const [rows] = await db.query(
      'SELECT * FROM products WHERE companyId = ? AND stock <= ? ORDER BY stock ASC',
      [companyId, threshold]
    );
    return rows;
  }
};

module.exports = Stock;