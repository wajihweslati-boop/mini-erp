const db = require('../config/db');

const Company = {
  // Récupérer toutes les entreprises
  getAll: async () => {
    const [rows] = await db.query('SELECT * FROM companies ORDER BY createdAt DESC');
    return rows;
  },

  // Récupérer une entreprise par ID
  getById: async (id) => {
    const [rows] = await db.query('SELECT * FROM companies WHERE id = ?', [id]);
    return rows[0];
  },

  // Créer une entreprise
  create: async (data) => {
    const { name, email, phone, address, ville, codePostal, pays, siret, activite } = data;
    const [result] = await db.query(
      'INSERT INTO companies (name, email, phone, address, ville, codePostal, pays, siret, activite) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [name, email, phone, address, ville, codePostal, pays, siret || null, activite || null]
    );
    return { id: result.insertId, ...data };
  },

  // Modifier une entreprise
  update: async (id, data) => {
    const { name, email, phone, address, ville, codePostal, pays, siret, activite } = data;
    await db.query(
      'UPDATE companies SET name=?, email=?, phone=?, address=?, ville=?, codePostal=?, pays=?, siret=?, activite=? WHERE id=?',
      [name, email, phone, address, ville, codePostal, pays, siret, activite, id]
    );
    return { id, ...data };
  },

  // Supprimer une entreprise
  delete: async (id) => {
    await db.query('DELETE FROM companies WHERE id = ?', [id]);
    return true;
  },

  // Vérifier si l'email existe
  checkEmail: async (email, excludeId = null) => {
    let query = 'SELECT id FROM companies WHERE email = ?';
    const params = [email];
    if (excludeId) {
      query += ' AND id != ?';
      params.push(excludeId);
    }
    const [rows] = await db.query(query, params);
    return rows.length > 0;
  },

  // Récupérer les entreprises d'un utilisateur (où il est admin)
  getUserCompanies: async (userId) => {
    const [rows] = await db.query(`
      SELECT c.* FROM companies c
      JOIN user_companies uc ON c.id = uc.companyId
      WHERE uc.userId = ? AND uc.role = 'admin'
    `, [userId]);
    return rows;
  }
};

module.exports = Company;