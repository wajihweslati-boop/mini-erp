// ============================================
// backend/jobs/paymentReminders.js
// ============================================
// Job cron: Envoyer rappels automatiques pour factures impayées

const db = require('../config/db');
const { sendEmail } = require('../services/emailService');
const emailTemplates = require('../services/emailTemplates');
const stripeCheckoutService = require('../services/stripeCheckoutService');
const { publishSystemEvent } = require('../events/publishers');
const { DOMAIN_EVENTS } = require('../events/eventTypes');

const getFrontendUrl = () => process.env.FRONTEND_URL || process.env.APP_URL || 'http://localhost:3000';

const isStripeSessionActive = (session) => {
  if (!session || !session.url) return false;
  if (session.status !== 'open') return false;
  if (session.expires_at && session.expires_at <= Math.floor(Date.now() / 1000)) return false;
  return true;
};

async function resolveReminderCheckoutUrl(invoice) {
  if (invoice.stripe_session_id) {
    try {
      const session = await stripeCheckoutService.getSessionDetails(invoice.stripe_session_id);
      if (isStripeSessionActive(session)) {
        return {
          checkoutUrl: session.url,
          stripeSessionId: session.id
        };
      }
      console.warn(`  ⚠️ Session Stripe expirée pour ${invoice.invoice_number}, création d'une nouvelle session`);
    } catch (stripeError) {
      console.warn(`  ⚠️ Session Stripe introuvable: ${stripeError.message}`);
    }
  }

  if (!invoice.payment_link_token) {
    if (invoice.payment_link) {
      return { checkoutUrl: invoice.payment_link, stripeSessionId: invoice.stripe_session_id };
    }
    throw new Error(`Aucun token de paiement pour la facture ${invoice.invoice_number}`);
  }

  const newSession = await stripeCheckoutService.createCheckoutSession(
    {
      id: invoice.id,
      invoice_number: invoice.invoice_number,
      amount: Number(invoice.amount)
    },
    {
      id: invoice.client_id,
      nom: invoice.nom || '',
      prenom: invoice.prenom || '',
      email: invoice.client_email
    },
    {
      id: invoice.companyId,
      name: invoice.company_name,
      email: invoice.company_email
    },
    invoice.payment_link_token
  );

  const fallbackPaymentPageUrl = `${getFrontendUrl()}/pay/${invoice.payment_link_token}`;
  try {
    await db.query(
      `UPDATE invoices
       SET stripe_session_id = ?, payment_link = ?
       WHERE id = ?`,
      [newSession.sessionId, fallbackPaymentPageUrl, invoice.id]
    );
  } catch (saveError) {
    console.warn(`  ⚠️ Impossible de sauvegarder la nouvelle session Stripe: ${saveError.message}`);
  }

  return {
    checkoutUrl: newSession.sessionUrl,
    stripeSessionId: newSession.sessionId
  };
}

/**
 * Envoie les rappels automatiques pour factures overdue
 * Exécuté: Chaque jour à 9h (UTC)
 * 
 * Logique:
 * - Chercher factures: status='pending' AND due_date < NOW()-7j AND reminder_count < 3
 * - Pour chaque facture:
 *   - reminder_count++
 *   - last_reminder_at = NOW()
 *   - Envoyer email rappel
 *   - Si reminder_count >= 3 AND overdue > 21j: notifier admin
 */
async function sendPaymentReminders(io = null) {
  const startTime = new Date();
  console.log('🚀 Démarrage job sendPaymentReminders');
  console.log(`⏰ Heure: ${startTime.toLocaleString('fr-FR')}`);

  let remindersSent = 0;
  let adminNotifications = 0;
  let errors = 0;

  try {
    // ======== ÉTAPE 1: RÉCUPÉRER FACTURES OVERDUE ========
    console.log('📊 Étape 1: Recherche factures overdue...');

    const [overdueInvoices] = await db.query(
      `SELECT 
         i.id,
         i.invoice_number,
         i.amount,
         i.client_id,
         i.due_date,
         i.reminder_count,
         i.last_reminder_at,
         i.payment_link,
         i.payment_link_token,
         i.stripe_session_id,
         i.companyId,
         c.email as client_email,
         c.nom,
         c.prenom,
         co.name as company_name,
         co.email as company_email,
         DATEDIFF(NOW(), i.due_date) as days_overdue
       FROM invoices i
       LEFT JOIN clients c ON i.client_id = c.id
       LEFT JOIN companies co ON i.companyId = co.id
       WHERE i.status = 'pending'
         AND i.due_date < NOW() - INTERVAL 7 DAY
         AND i.reminder_count < 3
         AND c.email IS NOT NULL
         AND c.email != ''
       ORDER BY i.due_date ASC`,
      []
    );

    console.log(`📋 ${overdueInvoices.length} factures trouvées`);

    if (overdueInvoices.length === 0) {
      console.log('✅ Aucune facture à relancer');
      return logJobCompletion(startTime, remindersSent, adminNotifications, errors);
    }

    // ======== ÉTAPE 2: TRAITER CHAQUE FACTURE ========
    for (const invoice of overdueInvoices) {
      try {
        console.log(`\n📧 Traitement facture ${invoice.invoice_number} (ID: ${invoice.id})`);

        await publishSystemEvent(
          DOMAIN_EVENTS.FACTURE_EN_RETARD,
          {
            companyId: invoice.companyId,
            invoiceId: invoice.id,
            invoiceNumber: invoice.invoice_number,
            amount: Number(invoice.amount || 0),
            clientId: invoice.client_id || null,
            clientName: `${invoice.nom || ''} ${invoice.prenom || ''}`.trim() || 'Client',
            daysOverdue: Number(invoice.days_overdue || 7)
          },
          {
            companyId: invoice.companyId,
            source: 'cron',
            ip: 'system-cron',
            io
          }
        );

        // Préparer session Stripe active + URL de paiement sur le domaine applicatif
        const { checkoutUrl, stripeSessionId } = await resolveReminderCheckoutUrl(invoice);
        const paymentPageUrl = invoice.payment_link_token
          ? `${getFrontendUrl()}/pay/${invoice.payment_link_token}`
          : checkoutUrl;

        // Générer QR code
        const QRCode = require('qrcode');
        const qrCodeBase64 = await QRCode.toDataURL(paymentPageUrl, {
          errorCorrectionLevel: 'H',
          type: 'image/png',
          width: 300
        });

        // Créer template email
        const qrAttachmentBase64 = qrCodeBase64 && qrCodeBase64.startsWith('data:image/')
          ? qrCodeBase64.split(',')[1]
          : null;

        const emailTemplate = emailTemplates.getReminderEmailTemplate(
          invoice,
          { 
            nom: invoice.nom, 
            prenom: invoice.prenom, 
            email: invoice.client_email 
          },
          { 
            name: invoice.company_name, 
            email: invoice.company_email 
          },
          paymentPageUrl,
          qrAttachmentBase64 ? 'cid:reminder-payment-qr' : qrCodeBase64,
          invoice.days_overdue
        );

        // Envoyer email
        await sendEmail({
          to: invoice.client_email,
          subject: emailTemplate.subject,
          html: emailTemplate.html,
          attachments: qrAttachmentBase64
            ? [{
                filename: `qr-rappel-${invoice.invoice_number}.png`,
                content: qrAttachmentBase64,
                encoding: 'base64',
                cid: 'reminder-payment-qr'
              }]
            : []
        });

        console.log(`  ✅ Email envoyé à ${invoice.client_email}`);

        // Mettre à jour compteur
        const newReminderCount = invoice.reminder_count + 1;
        await db.query(
          `UPDATE invoices 
           SET reminder_count = ?, 
               last_reminder_at = NOW(),
               stripe_session_id = ?
           WHERE id = ?`,
          [newReminderCount, stripeSessionId || invoice.stripe_session_id, invoice.id]
        );

        console.log(`  📊 Compteur rappels: ${newReminderCount}/3`);
        remindersSent++;

        // ======== ÉTAPE 3: VÉRIFIER SI NOTIFICATION ADMIN REQUISE ========
        if (newReminderCount >= 3 && invoice.days_overdue > 21) {
          console.log(`  ⚠️ Facture en retard > 21 jours - Notification admin requise`);
          
          try {
            await sendAdminNotification(invoice, invoice.days_overdue);
            adminNotifications++;
            console.log(`  ✅ Admin notifié`);
          } catch (adminError) {
            console.error(`  ❌ Erreur notification admin: ${adminError.message}`);
            errors++;
          }
        }

      } catch (invoiceError) {
        console.error(`  ❌ Erreur traitement facture ${invoice.invoice_number}:`, invoiceError.message);
        errors++;
        continue; // Continuer avec la prochaine facture
      }
    }

    // ======== ÉTAPE 4: LOG FINAL ========
    return logJobCompletion(startTime, remindersSent, adminNotifications, errors);

  } catch (error) {
    console.error('❌ Erreur CRITIQUE job:', error);
    console.error(error.stack);
    return {
      success: false,
      error: error.message,
      remindersSent: 0,
      adminNotifications: 0,
      duration: new Date() - startTime
    };
  }
}

/**
 * Envoie une notification admin pour facture très en retard
 */
async function sendAdminNotification(invoice, daysOverdue) {
  try {
    // Récupérer tous les admins de l'entreprise
    const [admins] = await db.query(
      `SELECT u.email, u.name 
       FROM users u
       WHERE u.companyId = ? AND u.role IN ('admin', 'manager')`,
      [invoice.companyId]
    );

    if (admins.length === 0) {
      console.warn('⚠️ Aucun admin trouvé pour notification');
      return;
    }

    // Template email admin
    const htmlContent = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; background: #f5f5f5; }
    .container { max-width: 600px; margin: 0 auto; background: white; padding: 20px; }
    .alert { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin-bottom: 20px; }
    .details { background: #f9f9f9; padding: 15px; border-radius: 6px; }
    .details p { margin: 8px 0; }
  </style>
</head>
<body>
  <div class="container">
    <h2>⚠️ Notification: Facture Très En Retard</h2>
    <div class="alert">
      <strong>Action requise!</strong> Une facture est impayée depuis plus de ${daysOverdue} jours.
    </div>
    <div class="details">
      <p><strong>Facture:</strong> ${invoice.invoice_number}</p>
      <p><strong>Client:</strong> ${invoice.nom} ${invoice.prenom}</p>
      <p><strong>Montant:</strong> ${invoice.amount}€</p>
      <p><strong>En retard depuis:</strong> ${daysOverdue} jours</p>
      <p><strong>Nombre de relances envoyées:</strong> 3</p>
      <p><strong>Date d'échéance:</strong> ${new Date(invoice.due_date).toLocaleDateString('fr-FR')}</p>
    </div>
    <p style="margin-top: 20px; color: #666;">
      Veuillez prendre les mesures nécessaires pour recouvrer cette facture.
    </p>
  </div>
</body>
</html>
    `;

    for (const admin of admins) {
      await require('../services/emailService').sendEmail({
        to: admin.email,
        subject: `⚠️ URGENT: Facture ${invoice.invoice_number} impayée depuis ${daysOverdue} jours`,
        html: htmlContent
      });
    }

    console.log(`✅ ${admins.length} admin(s) notifié(s)`);
  } catch (error) {
    console.error('❌ Erreur sendAdminNotification:', error);
    throw error;
  }
}

/**
 * Log de completion du job
 */
function logJobCompletion(startTime, remindersSent, adminNotifications, errors) {
  const duration = new Date() - startTime;
  const durationSeconds = (duration / 1000).toFixed(2);

  const result = {
    success: true,
    message: `✅ Job complété: ${remindersSent} rappels, ${adminNotifications} notifications admin`,
    remindersSent,
    adminNotifications,
    errors,
    duration: `${durationSeconds}s`,
    timestamp: new Date().toLocaleString('fr-FR')
  };

  console.log('\n' + '='.repeat(60));
  console.log('📊 RÉSUMÉ JOB');
  console.log('='.repeat(60));
  console.log(`✅ Rappels envoyés: ${remindersSent}`);
  console.log(`📧 Notifications admin: ${adminNotifications}`);
  console.log(`❌ Erreurs: ${errors}`);
  console.log(`⏱️  Durée: ${durationSeconds}s`);
  console.log('='.repeat(60) + '\n');

  return result;
}

module.exports = {
  sendPaymentReminders
};
