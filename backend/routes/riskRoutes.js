const express = require('express');
const router = express.Router();

const riskController = require('../controllers/riskController');
const { protect } = require('../middleware/authMiddleware');
const { checkRBAC } = require('../middleware/rbacMiddleware');

router.use(protect);

router.get('/overdue', checkRBAC('read', 'document'), riskController.getOverdueRiskInvoices);
router.get('/stats', checkRBAC('read', 'document'), riskController.getRiskStats);
router.post('/recalculate', checkRBAC('update', 'document'), riskController.recalculateRiskScores);

module.exports = router;
