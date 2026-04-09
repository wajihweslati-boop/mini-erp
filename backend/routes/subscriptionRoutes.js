    // backend/routes/subscriptionRoutes.js
const express = require('express');
const router = express.Router();
const subscriptionController = require('../controllers/subscriptionController');
const { protect } = require('../middleware/authMiddleware');

// Toutes les routes nécessitent une authentification
router.use(protect);

// Routes principales
router.get('/', subscriptionController.getSubscriptions);
router.get('/:id', subscriptionController.getSubscription);
router.post('/', subscriptionController.createSubscription);
router.put('/:id', subscriptionController.updateSubscription);

// Actions sur les abonnements
router.patch('/:id/pause', subscriptionController.pauseSubscription);
router.patch('/:id/resume', subscriptionController.resumeSubscription);
router.delete('/:id', subscriptionController.cancelSubscription);

// Historique des factures
router.get('/:id/invoices', subscriptionController.getSubscriptionInvoices);

module.exports = router;