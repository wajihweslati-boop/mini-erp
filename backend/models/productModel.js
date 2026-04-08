const db = require('../config/db');

const Product = {
  // Récupérer tous les produits d'une entreprise
  getAll: async (companyId) => {
    const [rows] = await db.query(
      'SELECT * FROM products WHERE companyId = ? ORDER BY createdAt DESC',
      [companyId]
    );
    return rows;
  },

  // Récupérer un produit par ID (vérifier companyId)
  getById: async (id, companyId) => {
    const [rows] = await db.query(
      'SELECT * FROM products WHERE id = ? AND companyId = ?',
      [id, companyId]
    );
    return rows[0];
  },

  // Créer un produit (avec companyId)
  create: async (data, companyId) => {
    const { nom, description, prix, tva, stock, reference, actif } = data;
    const [result] = await db.query(
      'INSERT INTO products (nom, description, prix, tva, stock, reference, actif, companyId) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [nom, description || null, prix, tva || 20, stock || 0, reference || null, actif !== undefined ? actif : true, companyId]
    );
    return { id: result.insertId, ...data, companyId };
  },

  // Modifier un produit (vérifier companyId)
  update: async (id, data, companyId) => {
    const { nom, description, prix, tva, stock, reference, actif } = data;
    await db.query(
      'UPDATE products SET nom=?, description=?, prix=?, tva=?, stock=?, reference=?, actif=? WHERE id=? AND companyId=?',
      [nom, description, prix, tva, stock, reference, actif, id, companyId]
    );
    return { id, ...data };
  },

  // Supprimer un produit (vérifier companyId)
  delete: async (id, companyId) => {
    await db.query('DELETE FROM products WHERE id = ? AND companyId = ?', [id, companyId]);
    return true;
  },

  // Vérifier si la référence existe dans l'entreprise
  checkReference: async (reference, companyId, excludeId = null) => {
    let query = 'SELECT id FROM products WHERE reference = ? AND companyId = ?';
    const params = [reference, companyId];
    
    if (excludeId) {
      query += ' AND id != ?';
      params.push(excludeId);
    }
    
    const [rows] = await db.query(query, params);
    return rows.length > 0;
  },

  // Vérifier si le produit est utilisé dans des factures
  isUsedInInvoices: async (id, companyId) => {
    const [rows] = await db.query(
      'SELECT COUNT(*) as count FROM invoice_items WHERE product_id = ?',
      [id]
    );
    return rows[0].count > 0;
  },

  // Récupérer les produits en stock faible
  getLowStock: async (companyId, threshold = 5) => {
    const [rows] = await db.query(
      'SELECT * FROM products WHERE companyId = ? AND stock <= ? AND actif = 1 ORDER BY stock ASC',
      [companyId, threshold]
    );
    return rows;
  },

  // Mettre à jour le stock
  updateStock: async (id, stock, companyId) => {
    await db.query(
      'UPDATE products SET stock = ? WHERE id = ? AND companyId = ?',
      [stock, id, companyId]
    );
    return true;
  },

  // Statistiques des produits
  getStats: async (companyId) => {
    const [total] = await db.query(
      'SELECT COUNT(*) as count FROM products WHERE companyId = ?',
      [companyId]
    );
    
    const [actifs] = await db.query(
      'SELECT COUNT(*) as count FROM products WHERE companyId = ? AND actif = 1',
      [companyId]
    );
    
    const [lowStock] = await db.query(
      'SELECT COUNT(*) as count FROM products WHERE companyId = ? AND stock <= 5',
      [companyId]
    );
    
    const [totalValue] = await db.query(
      'SELECT SUM(prix * stock) as value FROM products WHERE companyId = ?',
      [companyId]
    );

    return {
      total: total[0].count,
      actifs: actifs[0].count,
      lowStock: lowStock[0].count,
      totalValue: totalValue[0].value || 0
    };
  }
};

module.exports = Product;