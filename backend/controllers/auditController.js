const db = require('../config/db');
const Audit = require('../models/auditModel');

// Créer un log d'audit manuel
exports.createLog = async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Accès refusé' });
  }
  try {
    const { action, entity, entityId, details } = req.body;
    
    if (!action || !entity) {
      return res.status(400).json({ success: false, message: 'action et entity sont requis' });
    }
    
    const result = await Audit.log({
      userId: req.user.id,
      companyId: req.user.companyId,
      action,
      entity,
      entityId: entityId || null,
      details: details || {},
      ipAddress: req.ip
    });
    
    res.json({ success: true, data: result, message: 'Log d\'audit créé' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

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