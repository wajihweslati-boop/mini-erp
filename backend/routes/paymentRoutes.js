const express = require('express');
const router = express.Router();
const { createPaymentIntent, confirmPayment } = require('../services/paymentService');
const { protect } = require('../middleware/authMiddleware');

router.post('/create-payment-intent', protect, async (req, res) => {
  try {
    const { amount, invoiceId } = req.body;
    const { clientSecret } = await createPaymentIntent(amount, 'eur', { invoiceId, userId: req.user.id });
    res.json({ clientSecret });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/confirm-payment', protect, async (req, res) => {
  try {
    const { paymentIntentId } = req.body;
    const payment = await confirmPayment(paymentIntentId);
    res.json(payment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;