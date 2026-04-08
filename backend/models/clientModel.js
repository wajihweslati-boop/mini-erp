const db = require('../config/db');

const Client = {
  // Récupérer tous les clients d'une entreprise
  getAll: async (companyId) => {
    const [rows] = await db.query(
      'SELECT * FROM clients WHERE companyId = ? ORDER BY createdAt DESC',
      [companyId]
    );
    return rows;
  },

  // Récupérer un client par ID (vérifier companyId)
  getById: async (id, companyId) => {
    const [rows] = await db.query(
      'SELECT * FROM clients WHERE id = ? AND companyId = ?',
      [id, companyId]
    );
    return rows[0];
  },

  // Créer un client (avec companyId)
  create: async (data, companyId) => {
    const { nom, prenom, email, telephone, rue, ville, codePostal, pays, societe, actif } = data;
    const [result] = await db.query(
      'INSERT INTO clients (nom, prenom, email, telephone, rue, ville, codePostal, pays, societe, actif, companyId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [nom, prenom, email, telephone, rue, ville, codePostal, pays, societe || null, actif !== undefined ? actif : true, companyId]
    );
    return { id: result.insertId, ...data, companyId };
  },

  // Modifier un client (vérifier companyId)
  update: async (id, data, companyId) => {
    const { nom, prenom, email, telephone, rue, ville, codePostal, pays, societe, actif } = data;
    await db.query(
      'UPDATE clients SET nom=?, prenom=?, email=?, telephone=?, rue=?, ville=?, codePostal=?, pays=?, societe=?, actif=? WHERE id=? AND companyId=?',
      [nom, prenom, email, telephone, rue, ville, codePostal, pays, societe, actif, id, companyId]
    );
    return { id, ...data };
  },

  // Supprimer un client (vérifier companyId)
  delete: async (id, companyId) => {
    await db.query('DELETE FROM clients WHERE id = ? AND companyId = ?', [id, companyId]);
    return true;
  }
};

module.exports = Client;