const express = require('express');
const router = express.Router();
const stockController = require('../controllers/stockController');
const { protect } = require('../middleware/authMiddleware');
const { checkRBAC } = require('../middleware/rbacMiddleware');

router.use(protect);

router.get('/movements/:productId', checkRBAC('read', 'project'), stockController.getMovements);
router.post('/entry', checkRBAC('update', 'project'), stockController.addEntry);
router.post('/exit', checkRBAC('update', 'project'), stockController.addExit);
router.get('/low-stock', checkRBAC('read', 'project'), stockController.getLowStockAlerts);

module.exports = router;