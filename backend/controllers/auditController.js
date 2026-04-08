const db = require('../config/db');
const Audit = require('../models/auditModel');

// Récupérer les logs d'audit
exports.getLogs = async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Accès refusé' });
  }
  try {
    const { userId, entity, action, dateFrom, dateTo, limit = 100, page = 1 } = req.query;
    const filters = { userId, entity, action, dateFrom, dateTo };
    const offset = (page - 1) * limit;
    const logs = await Audit.getLogs(req.user.companyId, filters, parseInt(limit), offset);
    res.json({ success: true, data: logs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Récupérer les statistiques d'audit
exports.getStats = async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Accès refusé' });
  }
  try {
    const stats = await Audit.getStats(req.user.companyId);
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};