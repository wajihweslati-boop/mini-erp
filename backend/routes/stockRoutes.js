const express = require('express');
const router = express.Router();
const stockController = require('../controllers/stockController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/movements/:productId', stockController.getMovements);
router.post('/entry', stockController.addEntry);
router.post('/exit', stockController.addExit);
router.get('/low-stock', stockController.getLowStockAlerts);

module.exports = router;