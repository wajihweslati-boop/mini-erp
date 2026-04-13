// backend/models/userModel.js
const db = require('../config/db');
const bcrypt = require('bcryptjs');

const DEFAULT_USER_ROLE = process.env.DEFAULT_USER_ROLE || 'user';

const User = {
  // ========== CRÉER UN UTILISATEUR ==========
  create: async (userData) => {
    const { name, email, password, role, companyId, phone, department } = userData;
    console.log('📝 User.create - companyId reçu:', companyId);

    const roleValue = role || DEFAULT_USER_ROLE;
    let result;

    try {
      [result] = await db.query(
        'INSERT INTO users (name, email, phone, password, role, department, companyId, actif, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())',
        [name, email, phone || null, password, roleValue, department || null, companyId || null, true]
      );
    } catch (error) {
      if (error.code !== 'ER_BAD_FIELD_ERROR') {
        throw error;
      }

      [result] = await db.query(
        'INSERT INTO users (name, email, phone, password, role, companyId, actif, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())',
        [name, email, phone || null, password, roleValue, companyId || null, true]
      );
    }
    
    return { 
      id: result.insertId, 
      name, 
      email, 
      role: roleValue,
      companyId: companyId || null,
      phone: phone || null,
      department: department || null
    };
  },

  // ========== TROUVER UN UTILISATEUR PAR EMAIL ==========
  findByEmail: async (email) => {
    const [rows] = await db.query(
      'SELECT * FROM users WHERE LOWER(TRIM(email)) = LOWER(TRIM(?)) LIMIT 1',
      [email]
    );
    return rows[0];
  },

  // ========== TROUVER UN UTILISATEUR PAR TÉLÉPHONE ==========
  findByPhone: async (phone) => {
    const [rows] = await db.query(
      'SELECT * FROM users WHERE phone = ?',
      [phone]
    );
    return rows[0];
  },

  // ========== TROUVER UN UTILISATEUR PAR ID ==========
  findById: async (id) => {
    let rows;

    try {
      [rows] = await db.query(
        'SELECT id, name, email, role, department, companyId, actif, createdAt, updatedAt FROM users WHERE id = ?',
        [id]
      );
    } catch (error) {
      if (error.code !== 'ER_BAD_FIELD_ERROR') {
        throw error;
      }

      [rows] = await db.query(
        'SELECT id, name, email, role, companyId, actif, createdAt, updatedAt FROM users WHERE id = ?',
        [id]
      );
    }

    return rows[0];
  },

  // ========== RÉCUPÉRER TOUS LES UTILISATEURS D'UNE ENTREPRISE ==========
  getByCompany: async (companyId) => {
    console.log('🔍 getByCompany - companyId:', companyId);

    let rows;

    try {
      [rows] = await db.query(
        `SELECT id, name, email, role, department, actif, createdAt, updatedAt 
         FROM users 
         WHERE companyId = ? 
         ORDER BY createdAt DESC`,
        [companyId]
      );
    } catch (error) {
      if (error.code !== 'ER_BAD_FIELD_ERROR') {
        throw error;
      }

      [rows] = await db.query(
        `SELECT id, name, email, role, actif, createdAt, updatedAt 
         FROM users 
         WHERE companyId = ? 
         ORDER BY createdAt DESC`,
        [companyId]
      );
    }
    
    console.log('📋 Utilisateurs trouvés:', rows.length);
    return rows;
  },

  // ========== METTRE À JOUR UN UTILISATEUR ==========
  update: async (id, data) => {
    const { name, email, role, actif, department } = data;
    
    let query = 'UPDATE users SET ';
    const params = [];
    
    if (name !== undefined) {
      query += 'name = ?, ';
      params.push(name);
    }
    if (email !== undefined) {
      query += 'email = ?, ';
      params.push(email);
    }
    if (role !== undefined) {
      query += 'role = ?, ';
      params.push(role);
    }
    if (department !== undefined) {
      query += 'department = ?, ';
      params.push(department);
    }
    if (actif !== undefined) {
      query += 'actif = ?, ';
      params.push(actif);
    }
    
    query = query.slice(0, -2);
    query += ' WHERE id = ?';
    params.push(id);
    
    await db.query(query, params);
    return true;
  },

  // ========== METTRE À JOUR LE MOT DE PASSE ==========
  updatePassword: async (id, hashedPassword) => {
    await db.query(
      'UPDATE users SET password = ? WHERE id = ?',
      [hashedPassword, id]
    );
    return true;
  },

  // ========== METTRE À JOUR LE MOT DE PASSE PAR EMAIL ==========
  updatePasswordByEmail: async (email, hashedPassword) => {
    await db.query(
      'UPDATE users SET password = ? WHERE email = ?',
      [hashedPassword, email]
    );
    return true;
  },

  // ========== CHANGER LE RÔLE D'UN UTILISATEUR ==========
  changeRole: async (id, role) => {
    await db.query(
      'UPDATE users SET role = ? WHERE id = ?',
      [role, id]
    );
    return true;
  },

  // ========== SUPPRIMER UN UTILISATEUR ==========
  delete: async (id) => {
    // Supprimer d'abord les liens dans user_companies
    await db.query('DELETE FROM user_companies WHERE userId = ?', [id]);
    // Puis supprimer l'utilisateur
    await db.query('DELETE FROM users WHERE id = ?', [id]);
    return true;
  },

  // ========== LIER UN UTILISATEUR À UNE ENTREPRISE ==========
  linkToCompany: async (userId, companyId, role = DEFAULT_USER_ROLE) => {
    await db.query(
      'INSERT INTO user_companies (userId, companyId, role) VALUES (?, ?, ?)',
      [userId, companyId, role]
    );
    return true;
  },

  // ========== RÉCUPÉRER LES ENTREPRISES D'UN UTILISATEUR ==========
  getUserCompanies: async (userId) => {
    const [rows] = await db.query(
      `SELECT c.*, uc.role as userRole 
       FROM companies c 
       JOIN user_companies uc ON c.id = uc.companyId 
       WHERE uc.userId = ?`,
      [userId]
    );
    return rows;
  },

  

  // ========== VÉRIFIER SI L'EMAIL EXISTE DÉJÀ ==========
  emailExists: async (email, excludeId = null) => {
    let query = 'SELECT id FROM users WHERE LOWER(TRIM(email)) = LOWER(TRIM(?))';
    const params = [email];
    
    if (excludeId) {
      query += ' AND id != ?';
      params.push(excludeId);
    }
    
    const [rows] = await db.query(query, params);
    return rows.length > 0;
  }
};

module.exports = User;