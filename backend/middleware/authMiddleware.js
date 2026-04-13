// backend/middleware/authMiddleware.js
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { normalizeRole } = require('../utils/accessControl');

exports.protect = async (req, res, next) => {
  try {
    let token;
    
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'Non autorisé' 
      });
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Récupérer l'utilisateur avec son rôle
    let users;

    try {
      [users] = await db.query(
        'SELECT id, name, email, role, companyId, department FROM users WHERE id = ?',
        [decoded.id]
      );
    } catch (error) {
      if (error.code !== 'ER_BAD_FIELD_ERROR') {
        throw error;
      }

      [users] = await db.query(
        'SELECT id, name, email, role, companyId FROM users WHERE id = ?',
        [decoded.id]
      );
    }
    
    if (users.length === 0) {
      return res.status(401).json({ 
        success: false, 
        message: 'Utilisateur non trouvé' 
      });
    }
    
    req.user = {
      ...users[0],
      role: normalizeRole(users[0].role),
      department: users[0].department || null
    };
    next();
    
  } catch (error) {
    return res.status(401).json({ 
      success: false, 
      message: 'Non autorisé' 
    });
  }
};

exports.authenticateJWT = exports.protect;