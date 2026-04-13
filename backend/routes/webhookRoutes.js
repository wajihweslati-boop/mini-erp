// ============================================
// backend/routes/webhookRoutes.js
// ============================================
// Gestion des webhooks Stripe

const express = require('express');
const router = express.Router();
const Stripe = require('stripe');
const db = require('../config/db');
const { sendEmail } = require('../services/emailService');
const emailTemplates = require('../services/emailTemplates');
const { publishSystemEvent } = require('../events/publishers');
const { DOMAIN_EVENTS } = require('../events/eventTypes');

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

/**
 * Middleware pour récupérer le raw body (obligatoire pour Stripe signature)
 */
function getRawBody(req, res, next) {
  let data = '';
  req.on('data', chunk => {
    data += chunk;
  });
  req.on('end', () => {
    req.rawBody = data;
    next();
  });
}

router.use(getRawBody);

/**
 * POST /api/webhooks/stripe
 * Webhook pour recevoir les événements Stripe
 * 
 * Events gérés:
 * - checkout.session.completed → Paiement réussi
 * - payment_intent.succeeded → Confirmation paiement
 */
router.post('/stripe', async (req, res) => {
  const signature = req.headers['stripe-signature'];

  console.log('🔔 Webhook Stripe reçu');

  // ======== VÉRIFIER SIGNATURE ========
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.rawBody,
      signature,
      WEBHOOK_SECRET
    );
    console.log(`✅ Signature valide | Event: ${event.type}`);
  } catch (err) {
    console.error('❌ Erreur signature:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // ======== TRAITER L'ÉVÉNEMENT ========
  try {
    switch (event.type) {
      // **EVENT 1: Session Checkout Complétée**
      case 'checkout.session.completed': {
        const session = event.data.object;
        console.log(`💳 Session complétée: ${session.id}`);
        
        await handleCheckoutSessionCompleted(session, req.app.get('io'));
        break;
      }

      // **EVENT 2: Payment Intent Réussi**
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object;
        console.log(`✅ Payment Intent réussi: ${paymentIntent.id}`);
        break; // Déjà traité dans checkout.session.completed
      }

      // **EVENT 3: Charge Failed**
      case 'charge.failed': {
        const charge = event.data.object;
        console.error(`❌ Charge échouée: ${charge.id}`);
        // Optionnel: notifier client
        break;
      }

      default:
        console.log(`⏭️ Event type non géré: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('❌ Erreur traitement webhook:', error);
    res.status(500).json({ error: 'Webhook handler error' });
  }
});

/**
 * Traite la completion d'une session checkout
 * @param {object} session - Objet session Stripe
 */
async function handleCheckoutSessionCompleted(session, io = null) {
  try {
    const { metadata } = session;

    if (!metadata || !metadata.invoiceId) {
      throw new Error('Métadonnées manquantes ou invoiceId absent');
    }

    const invoiceId = parseInt(metadata.invoiceId);
    const paymentIntentId = session.payment_intent;
    const sessionId = session.id;

    console.log(`📝 Mise à jour facture ${invoiceId}...`);

    // ======== RÉCUPÉRER FACTURE + CLIENT + COMPANY ========
    const [invoices] = await db.query(
      `SELECT i.*, c.email as client_email, c.nom, c.prenom, c.user_id as client_user_id, co.name as company_name, co.email as company_email
       FROM invoices i
       LEFT JOIN clients c ON i.client_id = c.id
       LEFT JOIN companies co ON i.companyId = co.id
       WHERE i.id = ?`,
      [invoiceId]
    );

    if (invoices.length === 0) {
      throw new Error(`Facture ${invoiceId} non trouvée`);
    }

    const invoice = invoices[0];

    // ======== VÉRIFIER QUE FACTURE N'EST PAS DÉJÀ PAYÉE ========
    if (invoice.status === 'paid') {
      console.warn(`⚠️ Facture ${invoiceId} déjà payée`);
      return;
    }

    // ======== METTRE À JOUR FACTURE ========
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

    const clientName = `${invoice.nom || ''} ${invoice.prenom || ''}`.trim() || 'Client';
    await publishSystemEvent(
      DOMAIN_EVENTS.PAIEMENT_RECU,
      {
        companyId: invoice.companyId,
        invoiceId,
        invoiceNumber: invoice.invoice_number,
        amount: Number(invoice.amount || 0),
        clientId: invoice.client_id || null,
        clientName,
        paymentSource: 'stripe'
      },
      {
        companyId: invoice.companyId,
        source: 'webhook',
        ip: 'webhook',
        io
      }
    );

    // ======== ENVOYER EMAIL CONFIRMATION ========
    if (invoice.client_email) {
      try {
        const confirmationTemplate = emailTemplates.getPaymentConfirmationTemplate(
          invoice,
          { nom: invoice.nom, prenom: invoice.prenom, email: invoice.client_email },
          { name: invoice.company_name, email: invoice.company_email }
        );

        await sendEmail({
          to: invoice.client_email,
          subject: confirmationTemplate.subject,
          html: confirmationTemplate.html
        });

        console.log(`📧 Email confirmation envoyé à ${invoice.client_email}`);
      } catch (emailError) {
        console.error('❌ Erreur envoi email confirmation:', emailError);
        // Ne pas throw - le paiement est déjà traité
      }
    }

    console.log(`🎉 Paiement traité complètement pour facture ${invoiceId}`);

  } catch (error) {
    console.error('❌ Erreur handleCheckoutSessionCompleted:', error);
    throw error;
  }
}

module.exports = router;
