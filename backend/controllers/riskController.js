const Invoice = require('../models/invoiceModel');
const {
  recalculateOverdueRiskScores,
  getRiskActionForLevel
} = require('../services/riskScoreService');

const ALLOWED_LEVELS = new Set(['low', 'medium', 'high', 'critical']);

// GET /api/risk/overdue
exports.getOverdueRiskInvoices = async (req, res) => {
  try {
    if (!req.user?.companyId) {
      return res.status(400).json({
        success: false,
        message: 'Entreprise non identifiee'
      });
    }

    const level = req.query.level ? String(req.query.level).toLowerCase() : null;
    if (level && level !== 'all' && !ALLOWED_LEVELS.has(level)) {
      return res.status(400).json({
        success: false,
        message: 'Niveau invalide (all|low|medium|high|critical)'
      });
    }

    const normalizedLevel = level && level !== 'all' ? level : null;
    console.log(`[RISK API] GET /overdue | company=${req.user.companyId} | level=${normalizedLevel || 'all'}`);

    const rows = await Invoice.getOverdueWithRisk(req.user.companyId, normalizedLevel);
    const data = rows.map((item) => ({
      ...item,
      recommended_action: getRiskActionForLevel(item.risk_level)
    }));

    return res.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('❌ [RISK API] getOverdueRiskInvoices:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// GET /api/risk/stats
exports.getRiskStats = async (req, res) => {
  try {
    if (!req.user?.companyId) {
      return res.status(400).json({
        success: false,
        message: 'Entreprise non identifiee'
      });
    }

    console.log(`[RISK API] GET /stats | company=${req.user.companyId}`);
    const data = await Invoice.getRiskStats(req.user.companyId);

    return res.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('❌ [RISK API] getRiskStats:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// POST /api/risk/recalculate
exports.recalculateRiskScores = async (req, res) => {
  try {
    if (!req.user?.companyId) {
      return res.status(400).json({
        success: false,
        message: 'Entreprise non identifiee'
      });
    }

    const io = req.app.get('io') || null;
    console.log(`[RISK API] POST /recalculate | company=${req.user.companyId} | by=${req.user.id}`);

    const result = await recalculateOverdueRiskScores({
      companyId: req.user.companyId,
      io,
      triggeredBy: req.user.id
    });

    return res.json({
      success: true,
      message: 'Recalcul termine',
      data: result
    });
  } catch (error) {
    console.error('❌ [RISK API] recalculateRiskScores:', error.message);
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
