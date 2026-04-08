const Company = require('../models/companyModel');
const db = require('../config/db');

exports.getCompanies = async (req, res) => {
  try {
    const companies = await Company.getAll();
    res.json({ success: true, data: companies });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getCompany = async (req, res) => {
  try {
    const company = await Company.getById(req.params.id);
    if (!company) {
      return res.status(404).json({ success: false, message: 'Entreprise non trouvée' });
    }
    res.json({ success: true, data: company });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createCompany = async (req, res) => {
  try {
    const { email } = req.body;
    
    if (await Company.checkEmail(email)) {
      return res.status(400).json({ success: false, message: 'Cet email existe déjà' });
    }

    // 1) Créer l'entreprise
    const company = await Company.create(req.body);

    // 2) Lier l'entreprise à l'utilisateur courant comme admin
    if (req.user && req.user.id) {
      // Lier dans la table de liaison
      await db.query(
        'INSERT INTO user_companies (userId, companyId, role) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE role = VALUES(role)',
        [req.user.id, company.id, 'admin']
      );

      // Définir cette entreprise comme entreprise courante de l'utilisateur
      await db.query(
        'UPDATE users SET companyId = ? WHERE id = ?',
        [company.id, req.user.id]
      );
    }

    res.status(201).json({ success: true, data: company, message: 'Entreprise créée avec succès' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateCompany = async (req, res) => {
  try {
    const company = await Company.getById(req.params.id);
    if (!company) {
      return res.status(404).json({ success: false, message: 'Entreprise non trouvée' });
    }

    const { email } = req.body;
    if (email && email !== company.email) {
      if (await Company.checkEmail(email, req.params.id)) {
        return res.status(400).json({ success: false, message: 'Cet email existe déjà' });
      }
    }

    await Company.update(req.params.id, req.body);
    res.json({ success: true, message: 'Entreprise modifiée avec succès' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteCompany = async (req, res) => {
  try {
    const company = await Company.getById(req.params.id);
    if (!company) {
      return res.status(404).json({ success: false, message: 'Entreprise non trouvée' });
    }

    await Company.delete(req.params.id);
    res.json({ success: true, message: 'Entreprise supprimée avec succès' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};