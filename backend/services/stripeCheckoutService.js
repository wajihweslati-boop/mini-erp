// ============================================
// backend/services/stripeCheckoutService.js
// ============================================
// Service pour créer les sessions Stripe Checkout

const Stripe = require('stripe');
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

/**
 * Crée une session Stripe Checkout
 * @param {object} invoice - Objet facture
 * @param {object} client - Objet client
 * @param {object} company - Objet entreprise
 * @param {string} paymentToken - Token de paiement unique
 * @returns {Promise<{sessionId, sessionUrl}>}
 */
async function createCheckoutSession(invoice, client, company, paymentToken) {
  try {
    if (!stripe) {
      throw new Error('Stripe non configuré. Vérifiez STRIPE_SECRET_KEY');
    }

    const appUrl = process.env.FRONTEND_URL || process.env.APP_URL || 'http://localhost:3000';
    
    // Créer la session
    const session = await stripe.checkout.sessions.create({
      // Montant en centimes (Stripe = cents)
      line_items: [
        {
          price_data: {
            currency: 'eur',
            product_data: {
              name: `Facture ${invoice.invoice_number}`,
              description: `Montant: ${invoice.amount}€ • Client: ${client.nom} ${client.prenom}`,
              images: [] // Optionnel: ajouter logo
            },
            unit_amount: Math.round(invoice.amount * 100) // Convertir en cents
          },
          quantity: 1
        }
      ],
      mode: 'payment',
      // Email du client pré-rempli
      customer_email: client.email,
      // URLs de redirection
      success_url: `${appUrl}/invoices?payment=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/pay/${paymentToken}?cancelled=true`,
      // Métadonnées pour webhook
      metadata: {
        invoiceId: invoice.id,
        companyId: company.id,
        clientId: client.id,
        invoiceNumber: invoice.invoice_number,
        paymentToken: paymentToken
      },
      // Options
      locale: 'fr',
      billing_address_collection: 'auto',
      phone_number_collection: {
        enabled: false
      }
    });

    console.log(`✅ Session Stripe créée: ${session.id} pour facture ${invoice.invoice_number}`);
    
    return {
      sessionId: session.id,
      sessionUrl: session.url,
      publishableKey: process.env.STRIPE_PUBLIC_KEY
    };
  } catch (error) {
    console.error('❌ Erreur création session Stripe:', error);
    throw error;
  }
}

/**
 * Récupère les détails d'une session Stripe
 * @param {string} sessionId - ID de la session
 * @returns {Promise<object>} Détails de la session
 */
async function getSessionDetails(sessionId) {
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    console.log(`✅ Session Stripe récupérée: ${sessionId}`);
    return session;
  } catch (error) {
    console.error('❌ Erreur récupération session:', error);
    throw error;
  }
}

/**
 * Traite un paiement réussi (appelé par webhook)
 * @param {string} sessionId - ID de la session Stripe
 * @returns {Promise<object>} Détails du paiement
 */
async function handlePaymentSuccess(sessionId) {
  try {
    const db = require('../config/db');
    
    // Récupérer session
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    
    if (!session.metadata || !session.metadata.invoiceId) {
      throw new Error('Métadonnées manquantes dans session');
    }

    const invoiceId = session.metadata.invoiceId;
    const paymentIntentId = session.payment_intent;

    // Mettre à jour facture
    await db.query(
      `UPDATE invoices 
       SET status = 'paid', 
           paid_at = NOW(), 
           stripe_payment_intent_id = ?,
           stripe_session_id = ?
       WHERE id = ?`,
      [paymentIntentId, sessionId, invoiceId]
    );

    console.log(`✅ Facture ${invoiceId} marquée comme payée`);
    
    return {
      invoiceId,
      sessionId,
      paymentIntentId,
      amount: session.amount_total / 100,
      timestamp: new Date()
    };
  } catch (error) {
    console.error('❌ Erreur traitement paiement:', error);
    throw error;
  }
}

module.exports = {
  createCheckoutSession,
  getSessionDetails,
  handlePaymentSuccess
};
