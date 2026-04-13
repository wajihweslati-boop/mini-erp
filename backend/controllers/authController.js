// backend/controllers/authController.js
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/userModel');
const Company = require('../models/companyModel');
const db = require('../config/db');
const PasswordReset = require('../models/passwordResetModel');
const { sendResetEmail, sendOtpEmail } = require('../services/emailService');
const { sendResetSMS, sendOtpSms } = require('../services/smsService');
const OtpModel = require('../models/otpModel');

const JWT_SECRET = process.env.JWT_SECRET || 'votre_secret_jwt';
const DEFAULT_USER_ROLE = process.env.DEFAULT_USER_ROLE || 'user';

// ========== INSCRIPTION ==========
exports.register = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();

    console.log('📝 Tentative d\'inscription:', normalizedEmail);

    if (!name || !normalizedEmail || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Tous les champs sont requis' 
      });
    }

    const existingUser = await User.findByEmail(normalizedEmail);
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cet email est déjà utilisé' 
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: normalizedEmail,
      phone: phone || null,
      password: hashedPassword,
      role: DEFAULT_USER_ROLE,
      companyId: null
    });

    console.log('✅ Utilisateur créé:', user.id);

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.status(201).json({
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        token
      },
      message: 'Inscription réussie'
    });

  } catch (error) {
    console.error('❌ Erreur inscription:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

// ========== CONNEXION ==========
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();

    console.log('🔑 Tentative de connexion:', normalizedEmail);

    if (!normalizedEmail || !password) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email et mot de passe requis' 
      });
    }

    const user = await User.findByEmail(normalizedEmail);
    
    if (!user) {
      console.log('❌ Utilisateur non trouvé:', normalizedEmail);
      return res.status(401).json({ 
        success: false, 
        message: 'Email ou mot de passe incorrect' 
      });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      console.log('❌ Mot de passe incorrect pour:', normalizedEmail);
      return res.status(401).json({ 
        success: false, 
        message: 'Email ou mot de passe incorrect' 
      });
    }

    let companies = [];
    if (user.companyId) {
      const [userCompanies] = await db.query(
        'SELECT * FROM companies WHERE id = ?',
        [user.companyId]
      );
      companies = userCompanies;
    }

    const token = jwt.sign(
      { 
        id: user.id, 
        email: user.email, 
        role: user.role,
        companyId: user.companyId 
      },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    console.log('✅ Connexion réussie pour:', normalizedEmail);

    res.json({
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        companies,
        token
      }
    });

  } catch (error) {
    console.error('❌ Erreur connexion:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

// ========== DEMANDE DE RÉINITIALISATION PAR EMAIL/SMS (LIEN LONG) ==========
exports.forgotPassword = async (req, res) => {
  try {
    const { email, phone } = req.body;
    console.log('📩 forgotPassword appelé avec:', { email, phone });
    if (!email && !phone) {
      return res.status(400).json({ message: 'Email ou téléphone requis' });
    }

    let user = null;
    if (email) {
      user = await User.findByEmail(email);
    } else if (phone) {
      user = await User.findByPhone(phone);
    }

    if (!user) {
      console.log('Utilisateur non trouvé');
      return res.status(200).json({ message: 'Si cet email/téléphone existe, vous recevrez un lien de réinitialisation.' });
    }

    console.log('Utilisateur trouvé:', user.email);

    const userEmail = user.email;
    PasswordReset.deleteByEmail(userEmail, (err) => {
      if (err) {
        console.error('Erreur deleteByEmail:', err);
        return res.status(500).json({ message: 'Erreur serveur' });
      }
      console.log('Anciens tokens supprimés pour', userEmail);

      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + 3600000);
      console.log('Nouveau token généré:', token);

      PasswordReset.create(userEmail, token, expiresAt, (err) => {
        if (err) {
          console.error('Erreur create:', err);
          return res.status(500).json({ message: 'Erreur serveur' });
        }
        console.log('Token enregistré en base');

        if (phone) {
          console.log('Tentative envoi SMS à', phone);
          sendResetSMS(phone, token)
            .then(() => {
              console.log('SMS envoyé');
              res.status(200).json({ message: 'SMS de réinitialisation envoyé.' });
            })
            .catch((smsErr) => {
              console.error('Erreur envoi SMS:', smsErr);
              res.status(500).json({ message: 'Erreur lors de l\'envoi du SMS.' });
            });
        } else {
          console.log('Tentative envoi email à', userEmail);
          sendResetEmail(userEmail, token)
            .then(() => {
              console.log('Email envoyé');
              res.status(200).json({ message: 'Email de réinitialisation envoyé.' });
            })
            .catch((emailErr) => {
              console.error('Erreur envoi email:', emailErr);
              res.status(500).json({ message: 'Erreur lors de l\'envoi de l\'email.' });
            });
        }
      });
    });
  } catch (error) {
    console.error('❌ Erreur forgotPassword:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// ========== DEMANDE PAR IDENTIFIANT (EMAIL OU TÉLÉPHONE) AVEC OTP ==========
exports.requestPasswordReset = async (req, res) => {
  try {
    const { identifier, send = true } = req.body;
    if (!identifier) return res.status(400).json({ message: 'Identifiant requis' });
    console.log("\n" + "=".repeat(60));
    console.log("REQUEST: /request-password-reset", { identifier, send });
    console.log("=".repeat(60));

    const isEmail = identifier.includes('@');
    let user = null;
    if (isEmail) {
      user = await User.findByEmail(identifier);
    } else {
      user = await User.findByPhone(identifier);
    }

    if (!user) {
      console.warn(`⚠️ Compte non trouvé pour: ${identifier}`);
      return res.status(200).json({ message: 'Si ce compte existe, vous recevrez un code.' });
    }

    const maskedEmail = user.email ? maskEmail(user.email) : null;
    const maskedPhone = user.phone ? maskPhone(user.phone) : null;

    if (!send) {
      // Lookup only: return masked account info
      console.log('🔍 Lookup only - compte trouvé:', user.name);
      return res.status(200).json({ 
        success: true,
        account: { name: user.name, email: maskedEmail, phone: maskedPhone },
        message: `Compte trouvé pour ${user.name}`
      });
    }

    // ========== PHASE 2: Créer et envoyer OTP ==========
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    console.log(`📨 Création OTP pour ${identifier}:`, otpCode);

    // Supprimer anciens OTP
    await OtpModel.deleteByIdentifier(identifier);

    // Créer nouvel OTP
    await OtpModel.create(identifier, otpCode, expiresAt);
    console.log('✅ OTP créé en base de données');

    // Envoyer OTP par email ou SMS (non bloquant)
    if (isEmail) {
      console.log('📧 Envoi OTP par email à:', user.email);
      sendOtpEmail(user.email, otpCode).catch(err => console.error('Erreur envoi email:', err));
    } else {
      console.log('📱 Envoi OTP par SMS à:', user.phone);
      sendOtpSms(user.phone, otpCode).catch(err => console.error('Erreur envoi SMS:', err));
    }

    // Répondre immédiatement (l'OTP est déjà en base)
    res.status(200).json({
      success: true,
      message: isEmail ? 'Code envoyé par email.' : 'Code envoyé par SMS.',
      account: { name: user.name, email: maskedEmail, phone: maskedPhone }
    });

  } catch (error) {
    console.error('❌ Erreur requestPasswordReset:', error);
    res.status(500).json({ success: false, message: 'Erreur serveur: ' + error.message });
  }
};

// ========== VÉRIFIER L'OTP ==========
exports.verifyOtp = async (req, res) => {
  try {
    const { identifier, otpCode } = req.body;
    if (!identifier || !otpCode) return res.status(400).json({ message: 'Identifiant et code requis' });

    const rows = await OtpModel.findByOtp(identifier, otpCode);
    if (!rows || rows.length === 0) {
      return res.status(400).json({ message: 'Code invalide ou expiré' });
    }

    await OtpModel.deleteByIdentifier(identifier);
    const tempToken = jwt.sign({ identifier }, JWT_SECRET, { expiresIn: '15m' });
    res.json({ message: 'Code vérifié', tempToken });
  } catch (error) {
    console.error('Erreur verifyOtp:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// ========== RÉINITIALISATION AVEC TOKEN TEMPORAIRE ==========
exports.resetPasswordWithToken = async (req, res) => {
  try {
    const { tempToken, newPassword } = req.body;
    if (!tempToken || !newPassword) return res.status(400).json({ message: 'Token et mot de passe requis' });
    if (newPassword.length < 6) return res.status(400).json({ message: 'Mot de passe trop court' });

    let payload;
    try {
      payload = jwt.verify(tempToken, JWT_SECRET);
    } catch (err) {
      return res.status(400).json({ message: 'Token invalide ou expiré' });
    }

    const { identifier } = payload;
    const isEmail = identifier.includes('@');
    let user = null;
    if (isEmail) user = await User.findByEmail(identifier);
    else user = await User.findByPhone(identifier);

    if (!user) return res.status(404).json({ message: 'Utilisateur non trouvé' });

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await User.updatePassword(user.id, hashedPassword);
    res.json({ message: 'Mot de passe réinitialisé avec succès' });
  } catch (error) {
    console.error('Erreur resetPasswordWithToken:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// ========== RÉINITIALISATION DU MOT DE PASSE (via token lien long) ==========
exports.resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) return res.status(400).json({ message: 'Token et nouveau mot de passe requis' });
    if (newPassword.length < 6) return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 6 caractères' });

    PasswordReset.findByToken(token, async (err, resetEntry) => {
      if (err || !resetEntry || resetEntry.length === 0) {
        return res.status(400).json({ message: 'Lien invalide ou expiré.' });
      }

      const { email } = resetEntry[0];
      try {
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await User.updatePasswordByEmail(email, hashedPassword);
        PasswordReset.deleteByToken(token, (delErr) => {
          if (delErr) console.warn('Erreur suppression token:', delErr);
          return res.status(200).json({ message: 'Mot de passe réinitialisé avec succès.' });
        });
      } catch (e) {
        console.error('Erreur mise à jour mot de passe:', e);
        return res.status(500).json({ message: 'Erreur lors de la mise à jour' });
      }
    });
  } catch (error) {
    console.error('Erreur resetPassword:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// ========== GESTION ENTREPRISE (inchangé) ==========
exports.createCompany = async (req, res) => {
  try {
    const { name, email, phone, address, ville, codePostal, pays, siret, activite } = req.body;
    
    console.log('🏢 Création entreprise:', name);
    console.log('👤 Créé par utilisateur:', req.user.id);

    const company = await Company.create({
      name,
      email,
      phone,
      address,
      ville,
      codePostal,
      pays,
      siret,
      activite
    });

    console.log('✅ Entreprise créée:', company.id);

    await db.query(
      'INSERT INTO user_companies (userId, companyId, role) VALUES (?, ?, ?)',
      [req.user.id, company.id, 'admin']
    );

    await db.query(
      'UPDATE users SET companyId = ? WHERE id = ?',
      [company.id, req.user.id]
    );

    res.status(201).json({
      success: true,
      data: company,
      message: 'Entreprise créée avec succès'
    });

  } catch (error) {
    console.error('❌ Erreur création entreprise:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

exports.joinCompany = async (req, res) => {
  try {
    const { companyId } = req.body;

    console.log('🤝 Rejoindre entreprise:', companyId);
    console.log('👤 Utilisateur:', req.user.id);

    const company = await Company.getById(companyId);
    if (!company) {
      return res.status(404).json({ 
        success: false, 
        message: 'Entreprise non trouvée' 
      });
    }

    const [existing] = await db.query(
      'SELECT * FROM user_companies WHERE userId = ? AND companyId = ?',
      [req.user.id, companyId]
    );

    if (existing.length > 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Vous êtes déjà membre de cette entreprise' 
      });
    }

    await db.query(
      'INSERT INTO user_companies (userId, companyId, role) VALUES (?, ?, ?)',
      [req.user.id, companyId, 'member']
    );

    res.json({
      success: true,
      message: 'Vous avez rejoint l\'entreprise avec succès'
    });

  } catch (error) {
    console.error('❌ Erreur pour rejoindre entreprise:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

exports.switchCompany = async (req, res) => {
  try {
    const { companyId } = req.body;

    console.log('🔄 Changement d\'entreprise:', companyId);
    console.log('👤 Utilisateur:', req.user.id);

    const [access] = await db.query(
      'SELECT * FROM user_companies WHERE userId = ? AND companyId = ?',
      [req.user.id, companyId]
    );

    if (access.length === 0) {
      return res.status(403).json({ 
        success: false, 
        message: 'Accès non autorisé à cette entreprise' 
      });
    }

    await db.query(
      'UPDATE users SET companyId = ? WHERE id = ?',
      [companyId, req.user.id]
    );

    const token = jwt.sign(
      { 
        id: req.user.id, 
        email: req.user.email, 
        role: req.user.role,
        companyId: companyId 
      },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      success: true,
      data: { token },
      message: 'Entreprise changée avec succès'
    });

  } catch (error) {
    console.error('❌ Erreur changement entreprise:', error);
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'Utilisateur non trouvé' 
      });
    }

    const companies = await User.getUserCompanies(req.user.id);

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
    res.status(500).json({ 
      success: false, 
      message: error.message 
    });
  }
};

// ========== HELPERS ==========
function maskEmail(email) {
  try {
    const [local, domain] = email.split('@');
    const visible = local.slice(0, 1);
    return `${visible}***@${domain}`;
  } catch (e) {
    return email;
  }
}

function maskPhone(phone) {
  try {
    const clean = phone.replace(/\D/g, '');
    if (clean.length <= 4) return '***';
    const last = clean.slice(-3);
    return `***${last}`;
  } catch (e) {
    return phone;
  }
}