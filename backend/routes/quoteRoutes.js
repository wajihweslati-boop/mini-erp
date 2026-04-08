const express = require('express');
const router = express.Router();
const quoteController = require('../controllers/quoteController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', quoteController.getQuotes);
router.get('/:id', quoteController.getQuote);
router.post('/', quoteController.createQuote);
router.put('/:id/status', quoteController.updateQuoteStatus);
router.post('/:id/convert', quoteController.convertToInvoice);
router.delete('/:id', quoteController.deleteQuote);

module.exports = router;