const db = require('../config/db');

const Audit = {
  // Enregistrer une action
  log: async (data) => {
    const { userId, companyId, action, entity, entityId, details, ipAddress } = data;
    const [result] = await db.query(
      `INSERT INTO audit_logs (user_id, company_id, action, entity, entity_id, details, ip_address) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, companyId, action, entity, entityId, JSON.stringify(details), ipAddress]
    );
    return { id: result.insertId };
  },

  // Récupérer les logs
  getLogs: async (companyId, filters = {}, limit = 100, offset = 0) => {
    let query = 'SELECT * FROM audit_logs WHERE company_id = ?';
    const params = [companyId];
    
    if (filters.userId) {
      query += ' AND user_id = ?';
      params.push(filters.userId);
    }
    if (filters.entity) {
      query += ' AND entity = ?';
      params.push(filters.entity);
    }
    if (filters.action) {
      query += ' AND action = ?';
      params.push(filters.action);
    }
    if (filters.dateFrom) {
      query += ' AND created_at >= ?';
      params.push(filters.dateFrom);
    }
    if (filters.dateTo) {
      query += ' AND created_at <= ?';
      params.push(filters.dateTo);
    }
    
    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    
    const [rows] = await db.query(query, params);
    return rows;
  },

  // Récupérer les statistiques d'audit
  getStats: async (companyId) => {
    const [stats] = await db.query(
      `SELECT 
        COUNT(*) as total,
        COUNT(DISTINCT user_id) as users,
        COUNT(CASE WHEN action = 'CREATE' THEN 1 END) as creates,
        COUNT(CASE WHEN action = 'UPDATE' THEN 1 END) as updates,
        COUNT(CASE WHEN action = 'DELETE' THEN 1 END) as deletes
       FROM audit_logs 
       WHERE company_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)`,
      [companyId]
    );
    return stats[0];
  }
};

module.exports = Audit;

// Middleware pour enregistrer automatiquement les actions
const auditMiddleware = (entity) => {
  return async (req, res, next) => {
    const oldSend = res.send;
    res.send = function(data) {
      try {
        const response = JSON.parse(data);
        if (response.success) {
          const action = req.method === 'POST' ? 'CREATE' : req.method === 'PUT' ? 'UPDATE' : 'DELETE';
          Audit.log({
            userId: req.user?.id,
            companyId: req.user?.companyId,
            action,
            entity,
            entityId: req.params.id || response.data?.id,
            details: { body: req.body, params: req.params },
            ipAddress: req.ip
          });
        }
      } catch (e) {}
      oldSend.apply(res, arguments);
    };
    next();
  };
};

module.exports.auditMiddleware = auditMiddleware;