// backend/routes/invoiceRoutes.js
const express = require('express');
const router = express.Router();
const invoiceController = require('../controllers/invoiceController');
const { protect } = require('../middleware/authMiddleware');

// Toutes les routes nécessitent une authentification
router.use(protect);

// Routes accessibles à tous les utilisateurs connectés
router.get('/', invoiceController.getInvoices);
router.get('/stats', invoiceController.getInvoiceStats);
router.get('/overdue', invoiceController.getOverdueInvoices);
router.get('/:id', invoiceController.getInvoice);

// Routes avec vérification des droits dans le contrôleur
router.post('/', invoiceController.createInvoice);
router.put('/:id/status', invoiceController.updateInvoiceStatus);
router.post('/:id/send-email', invoiceController.sendInvoiceByEmail); // ← Vérifiez cette ligne
router.delete('/:id', invoiceController.deleteInvoice);
router.put('/:id/mark-paid', protect, invoiceController.markAsPaid);

module.exports = router;