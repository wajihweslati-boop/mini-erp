const express = require('express');
const router = express.Router();
const quoteController = require('../controllers/quoteController');
const { protect } = require('../middleware/authMiddleware');
const { checkRBAC } = require('../middleware/rbacMiddleware');
const { checkABAC, resolveQuoteAttributes } = require('../middleware/abacMiddleware');

router.use(protect);

router.get('/', checkRBAC('read', 'document'), quoteController.getQuotes);
router.get('/:id', checkRBAC('read', 'document'), quoteController.getQuote);
router.post('/', checkRBAC('create', 'document'), checkABAC('create', 'document'), quoteController.createQuote);
router.put('/:id/status', checkRBAC('update', 'document'), checkABAC('update', 'document', { resolveResource: resolveQuoteAttributes }), quoteController.updateQuoteStatus);
router.post('/:id/convert', checkRBAC('update', 'document'), checkABAC('update', 'document', { resolveResource: resolveQuoteAttributes }), quoteController.convertToInvoice);
router.delete('/:id', checkRBAC('delete', 'document'), checkABAC('delete', 'document', { resolveResource: resolveQuoteAttributes }), quoteController.deleteQuote);

module.exports = router;