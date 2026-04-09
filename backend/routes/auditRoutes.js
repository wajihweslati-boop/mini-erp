const express = require('express');
const router = express.Router();
const auditController = require('../controllers/auditController');
const { protect } = require('../middleware/authMiddleware');
const { isAdmin } = require('../middleware/roleMiddleware');

router.use(protect);
router.use(isAdmin);

router.get('/logs', auditController.getLogs);
router.get('/stats', auditController.getStats);
router.post('/logs', auditController.createLog);

module.exports = router;