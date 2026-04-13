// backend/routes/invoiceRoutes.js
const express = require('express');
const router = express.Router();
const invoiceController = require('../controllers/invoiceController');
const { protect } = require('../middleware/authMiddleware');
const { checkRBAC } = require('../middleware/rbacMiddleware');
const { checkABAC, resolveInvoiceAttributes } = require('../middleware/abacMiddleware');

// Public route: Get invoice by payment token (NO AUTH REQUIRED)
router.get('/payment/:token/redirect', invoiceController.redirectToStripeCheckoutByPaymentToken);
router.get('/payment/:token', invoiceController.getInvoiceByPaymentToken);

// Toutes les routes suivantes nécessitent une authentification
router.use(protect);

// ========== TEST EMAIL ==========
router.post('/test/send-email', async (req, res) => {
  try {
    const { sendTestEmail } = require('../services/emailService');
    const success = await sendTestEmail(req.body.email);
    res.json({ success, message: success ? 'Email de test envoyé!' : 'Erreur lors de l\'envoi' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Routes accessibles à tous les utilisateurs connectés
router.get('/', checkRBAC('read', 'document'), invoiceController.getInvoices);
router.get('/stats', checkRBAC('read', 'document'), invoiceController.getInvoiceStats);
router.get('/overdue', checkRBAC('read', 'document'), invoiceController.getOverdueInvoices);
router.get('/overdue-with-risk', checkRBAC('read', 'document'), invoiceController.getOverdueInvoicesWithRisk);
router.get('/risk-stats', checkRBAC('read', 'document'), invoiceController.getRiskStats);
router.get('/:id', checkRBAC('read', 'document'), invoiceController.getInvoice);

// Routes protégées par RBAC + ABAC
router.post('/', checkRBAC('create', 'document'), checkABAC('create', 'document'), invoiceController.createInvoice);
router.put('/:id/status', checkRBAC('update', 'document'), checkABAC('update', 'document', { resolveResource: resolveInvoiceAttributes }), invoiceController.updateInvoiceStatus);
router.post('/:id/send-email', checkRBAC('update', 'document'), checkABAC('update', 'document', { resolveResource: resolveInvoiceAttributes }), invoiceController.sendInvoiceByEmail);
router.post('/:id/send-reminder', checkRBAC('update', 'document'), checkABAC('update', 'document', { resolveResource: resolveInvoiceAttributes }), invoiceController.sendReminder);
router.post('/:id/block-quote', checkRBAC('update', 'document'), checkABAC('update', 'document', { resolveResource: resolveInvoiceAttributes }), invoiceController.blockQuoteForCriticalRisk);
router.delete('/:id', checkRBAC('delete', 'document'), checkABAC('delete', 'document', { resolveResource: resolveInvoiceAttributes }), invoiceController.deleteInvoice);
router.put('/:id/mark-paid', checkRBAC('update', 'document'), checkABAC('update', 'document', { resolveResource: resolveInvoiceAttributes }), invoiceController.markAsPaid);

module.exports = router;
