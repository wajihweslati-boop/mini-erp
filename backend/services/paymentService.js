// backend/services/paymentService.js
const Stripe = require('stripe');

let stripe = null;

// Initialisation conditionnelle de Stripe
if (process.env.STRIPE_SECRET_KEY) {
  stripe = Stripe(process.env.STRIPE_SECRET_KEY);
  console.log('✅ Stripe initialisé (mode test)');
} else {
  console.warn('⚠️ STRIPE_SECRET_KEY manquante. Les paiements Stripe ne fonctionneront pas.');
}

/**
 * Crée un PaymentIntent Stripe
 * @param {number} amount - Montant en euros
 * @param {string} currency - Devise (par défaut 'eur')
 * @param {object} metadata - Métadonnées (invoiceId, userId...)
 * @returns {Promise<{clientSecret: string, paymentIntentId: string}>}
 */
const createPaymentIntent = async (amount, currency = 'eur', metadata = {}) => {
  if (!stripe) {
    throw new Error('Stripe non configuré. Veuillez définir STRIPE_SECRET_KEY dans .env');
  }

  // Validate amount
  const numAmount = parseFloat(amount);
  if (isNaN(numAmount) || numAmount <= 0) {
    throw new Error(`Montant invalide: ${amount}. Le montant doit être un nombre positif.`);
  }

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(numAmount * 100), // Stripe utilise les centimes
      currency,
      metadata,
      payment_method_types: ['card']
    });
    return {
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id
    };
  } catch (error) {
    console.error('❌ Erreur création PaymentIntent:', error);
    throw error;
  }
};

/**
 * Confirme un paiement (récupère le statut)
 * @param {string} paymentIntentId - ID du PaymentIntent Stripe
 * @returns {Promise<{status: string, amount: number}>}
 */
const confirmPayment = async (paymentIntentId) => {
  if (!stripe) {
    throw new Error('Stripe non configuré. Veuillez définir STRIPE_SECRET_KEY dans .env');
  }

  try {
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    return {
      status: paymentIntent.status,
      amount: paymentIntent.amount / 100
    };
  } catch (error) {
    console.error('❌ Erreur confirmation paiement:', error);
    throw error;
  }
};

module.exports = { createPaymentIntent, confirmPayment };