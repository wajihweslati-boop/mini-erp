const express = require('express');
const router = express.Router();
const avoirController = require('../controllers/avoirController');
const { protect } = require('../middleware/authMiddleware');
const { checkRBAC } = require('../middleware/rbacMiddleware');
const { checkABAC, resolveAvoirAttributes } = require('../middleware/abacMiddleware');

router.use(protect);

router.get('/', checkRBAC('read', 'document'), avoirController.getAvoirs);
router.get('/eligible-invoices', checkRBAC('read', 'document'), avoirController.getEligibleInvoices);
router.get('/invoice/:invoiceId/items', checkRBAC('read', 'document'), avoirController.getInvoiceItems);
router.get('/:id', checkRBAC('read', 'document'), avoirController.getAvoir);
router.get('/:id/pdf', checkRBAC('read', 'document'), avoirController.downloadAvoirPdf);

router.post('/', checkRBAC('create', 'document'), checkABAC('create', 'document'), avoirController.createAvoir);
router.patch(
  '/:id/status',
  checkRBAC('update', 'document'),
  checkABAC('update', 'document', { resolveResource: resolveAvoirAttributes }),
  avoirController.updateAvoirStatus
);

module.exports = router;
