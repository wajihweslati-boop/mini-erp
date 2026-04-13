// backend/controllers/userController.js
const User = require('../models/userModel');
const Company = require('../models/companyModel');
const bcrypt = require('bcryptjs');
const db = require('../config/db');

// ========== RÉCUPÉRER TOUS LES UTILISATEURS DE L'ENTREPRISE ==========
exports.getUsers = async (req, res) => {
  try {
    console.log('👤 getUsers - companyId:', req.user.companyId);
    
    if (!req.user.companyId) {
      console.warn('⚠️ Utilisateur sans entreprise:', req.user.id);
      return res.json({ 
        success: true, 
        data: [],
        message: 'Aucune entreprise associée à cet utilisateur'
      });
    }
    
    const users = await User.getByCompany(req.user.companyId);
    const visibleUsers = req.user.role === 'manager'
      ? users.filter((item) => item.role !== 'admin')
      : users;
    console.log('✅ Utilisateurs trouvés:', visibleUsers.length);
    
    res.json({ 
      success: true, 
      data: visibleUsers
    });
  } catch (error) {
    console.error('❌ Erreur getUsers:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message,
      data: []
    });
  }
};

// ========== RÉCUPÉRER UN UTILISATEUR PAR ID ==========
exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur non trouvé' });
    }
    
    // Vérifier que l'utilisateur appartient à la même entreprise
    if (user.companyId !== req.user.companyId && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Accès non autorisé' });
    }
    
    // Ne pas renvoyer le mot de passe
    const { password, ...userWithoutPassword } = user;
    
    res.json({ success: true, data: userWithoutPassword });
  } catch (error) {
    console.error('❌ Erreur getUser:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== CRÉER UN UTILISATEUR (ADMIN SEULEMENT) ==========
exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    
    console.log('📝 Création utilisateur - Données:', { name, email, role });
    console.log('🏢 CompanyId de l\'admin connecté:', req.user.companyId);

    // Vérifier que l'admin a une entreprise
    if (!req.user.companyId) {
      return res.status(400).json({ 
        success: false, 
        message: 'Vous devez d\'abord créer une entreprise' 
      });
    }

    // Vérifier si l'email existe déjà
    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Cet email est déjà utilisé' });
    }

    // Hasher le mot de passe
    const hashedPassword = await bcrypt.hash(password, 10);

    // Créer l'utilisateur
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role || (process.env.DEFAULT_USER_ROLE || 'user'),
      companyId: req.user.companyId
    });

    // Lier l'utilisateur à l'entreprise
    await User.linkToCompany(user.id, req.user.companyId, user.role);

    console.log('✅ Utilisateur créé:', user);

    // Ne pas renvoyer le mot de passe
    const { password: _, ...userWithoutPassword } = user;

    res.status(201).json({ 
      success: true, 
      data: userWithoutPassword,
      message: 'Utilisateur créé avec succès' 
    });
  } catch (error) {
    console.error('❌ Erreur createUser:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== METTRE À JOUR UN UTILISATEUR ==========
exports.updateUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur non trouvé' });
    }

    // Vérifier le périmètre entreprise pour les non-admin.
    if (req.user.role !== 'admin' && Number(user.companyId) !== Number(req.user.companyId)) {
      return res.status(403).json({ success: false, message: 'Accès non autorisé' });
    }

    // Un utilisateur standard ne peut modifier que son propre profil.
    if (req.user.role === 'user' && Number(req.user.id) !== Number(user.id)) {
      return res.status(403).json({ success: false, message: 'Accès non autorisé' });
    }

    // Un utilisateur standard ne peut pas modifier de rôle.
    if (req.body.role && req.user.role === 'user') {
      return res.status(403).json({ 
        success: false, 
        message: 'Accès non autorisé' 
      });
    }

    // Vérifier si l'email est modifié et déjà utilisé
    if (req.body.email && req.body.email !== user.email) {
      const emailExists = await User.emailExists(req.body.email, req.params.id);
      if (emailExists) {
        return res.status(400).json({ success: false, message: 'Cet email est déjà utilisé' });
      }
    }

    await User.update(req.params.id, req.body);
    
    const updatedUser = await User.findById(req.params.id);
    const { password, ...userWithoutPassword } = updatedUser;
    
    res.json({ 
      success: true, 
      data: userWithoutPassword,
      message: 'Utilisateur mis à jour avec succès' 
    });
  } catch (error) {
    console.error('❌ Erreur updateUser:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== CHANGER LE RÔLE D'UN UTILISATEUR (ADMIN SEULEMENT) ==========
exports.changeRole = async (req, res) => {
  try {
    const { role } = req.body;
    
    // Vérifier que le rôle est valide
    if (!['admin', 'manager', 'user', 'commercial'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Rôle invalide' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur non trouvé' });
    }

    // Vérifier que l'utilisateur appartient à la même entreprise
    if (user.companyId !== req.user.companyId) {
      return res.status(403).json({ success: false, message: 'Accès non autorisé' });
    }

    await User.changeRole(req.params.id, role);
    
    // Mettre à jour le rôle dans user_companies
    await db.query(
      'UPDATE user_companies SET role = ? WHERE userId = ? AND companyId = ?',
      [role, req.params.id, req.user.companyId]
    );
    
    res.json({ 
      success: true, 
      message: 'Rôle modifié avec succès' 
    });
  } catch (error) {
    console.error('❌ Erreur changeRole:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== SUPPRIMER UN UTILISATEUR (ADMIN SEULEMENT) ==========
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur non trouvé' });
    }

    // Vérifier que l'utilisateur appartient à la même entreprise
    if (user.companyId !== req.user.companyId) {
      return res.status(403).json({ success: false, message: 'Accès non autorisé' });
    }

    // Empêcher la suppression de soi-même
    if (req.user.id === user.id) {
      return res.status(400).json({ 
        success: false, 
        message: 'Vous ne pouvez pas supprimer votre propre compte' 
      });
    }

    await User.delete(req.params.id);
    
    res.json({ 
      success: true, 
      message: 'Utilisateur supprimé avec succès' 
    });
  } catch (error) {
    console.error('❌ Erreur deleteUser:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== RÉCUPÉRER LES ENTREPRISES LIÉES À L'UTILISATEUR ==========
exports.getUserCompanies = async (req, res) => {
  try {
    const companies = await User.getUserCompanies(req.user.id);
    console.log('✅ Entreprises de l\'utilisateur:', companies);
    res.json({ success: true, data: companies });
  } catch (error) {
    console.error('❌ Erreur getUserCompanies:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== RÉCUPÉRER LE PROFIL DE L'UTILISATEUR CONNECTÉ ==========
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur non trouvé' });
    }
    
    // Récupérer les entreprises de l'utilisateur
    const companies = await User.getUserCompanies(req.user.id);
    
    // Ne pas renvoyer le mot de passe
    const { password, ...userWithoutPassword } = user;
    
    res.json({ 
      success: true, 
      data: {
        ...userWithoutPassword,
        companies
      }
    });
  } catch (error) {
    console.error('❌ Erreur getProfile:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========== METTRE À JOUR LE PROFIL UTILISATEUR ==========
exports.updateProfile = async (req, res) => {
  try {
    const { name, email, phone, bio } = req.body;
    
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur non trouvé' });
    }

    // Vérifier si l'email est déjà utilisé par un autre utilisateur
    if (email && email !== user.email) {
      const emailExists = await User.emailExists(email, req.user.id);
      if (emailExists) {
        return res.status(400).json({ success: false, message: 'Cet email est déjà utilisé' });
      }
    }

    await User.update(req.user.id, { name, email, phone, bio });
    
    // Récupérer l'utilisateur mis à jour
    const updatedUser = await User.findById(req.user.id);
    const { password, ...userWithoutPassword } = updatedUser;
    
    res.json({ 
      success: true, 
      data: userWithoutPassword,
      message: 'Profil mis à jour avec succès' 
    });
  } catch (error) {
    console.error('❌ Erreur updateProfile:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};



exports.updatePasswordByEmail = (email, hashedPassword, callback) => {
  const sql = 'UPDATE user SET password = ? WHERE email = ?';
  db.query(sql, [hashedPassword, email], callback);
};

// ========== CHANGER LE MOT DE PASSE ==========
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Utilisateur non trouvé' });
    }

    // Vérifier l'ancien mot de passe
    const isValid = await bcrypt.compare(currentPassword, user.password);
    if (!isValid) {
      return res.status(400).json({ 
        success: false, 
        message: 'Mot de passe actuel incorrect' 
      });
    }

    // Hasher le nouveau mot de passe
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    
    await User.updatePassword(req.user.id, hashedPassword);
    
    res.json({ 
      success: true, 
      message: 'Mot de passe changé avec succès' 
    });
  } catch (error) {
    console.error('❌ Erreur changePassword:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};