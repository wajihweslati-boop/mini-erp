// ============================================
// backend/config/cron.js
// ============================================
// Initialisation de tous les cron jobs

const cron = require('node-cron');
const { sendPaymentReminders } = require('../jobs/paymentReminders');
const { calculateRiskScores } = require('../jobs/calculateRiskScores');
const riskConfig = require('./riskConfig');

/**
 * Initialise tous les cron jobs
 * À appeler au démarrage du serveur
 */
function initializeCronJobs(io = null) {
  console.log('📅 Initialisation des cron jobs...');

  // ======== JOB 0: RISK SCORING ========
  // S'exécute tous les jours à 01:00
  const riskScoresJob = cron.schedule(riskConfig.cronExpression, async () => {
    try {
      await calculateRiskScores(io);
    } catch (error) {
      console.error('❌ [CRON] Erreur job risk scoring:', error);
    }
  });

  console.log(`✅ Job "Risk Scores" planifié: ${riskConfig.cronExpression}`);

  // ======== JOB 1: PAYMENT REMINDERS ========
  // S'exécute tous les jours à 9h00 (UTC)
  // Cron format: "minute hour * * * = 0 9 * * *"
  const paymentRemindersJob = cron.schedule('0 9 * * *', async () => {
    console.log('\n🚀 [CRON] Démarrage job: Payment Reminders');
    try {
      const result = await sendPaymentReminders(io);
      if (!result.success) {
        console.error('❌ [CRON] Erreur:', result.error);
      }
    } catch (error) {
      console.error('❌ [CRON] Erreur non attendue:', error);
    }
  });

  console.log('✅ Job "Payment Reminders" planifié: 0 9 * * * (9h chaque jour)');

  // ======== JOB 2: CLEAN OLD SESSIONS (OPTIONNEL) ========
  // S'exécute à minuit chaque jour
  const cleanSessionsJob = cron.schedule('0 0 * * *', async () => {
    console.log('\n🧹 [CRON] Démarrage job: Clean Old Stripe Sessions');
    try {
      const db = require('../config/db');
      
      // Supprimer sessions Stripe > 30 jours
      const [result] = await db.query(
        `DELETE FROM invoices 
         WHERE stripe_session_id IS NOT NULL 
         AND status = 'pending'
         AND createdAt < DATE_SUB(NOW(), INTERVAL 30 DAY)`
      );

      console.log(`✅ [CRON] ${result.affectedRows} anciennes sessions nettoyées`);
    } catch (error) {
      console.error('❌ [CRON] Erreur nettoyage sessions:', error);
    }
  });

  console.log('✅ Job "Clean Sessions" planifié: 0 0 * * * (minuit)');

  // ======== JOB 3: STATS PAIEMENTS (OPTIONNEL) ========
  // S'exécute chaque semaine le lundi à 8h
  const statsJob = cron.schedule('0 8 * * 1', async () => {
    console.log('\n📊 [CRON] Démarrage job: Weekly Payment Stats');
    try {
      const db = require('../config/db');
      
      // Récupérer stats
      const [stats] = await db.query(
        `SELECT 
           COUNT(*) as total_invoices,
           SUM(CASE WHEN status='paid' THEN 1 ELSE 0 END) as paid,
           SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) as pending,
           SUM(amount) as total_amount,
           SUM(CASE WHEN status='paid' THEN amount ELSE 0 END) as paid_amount
         FROM invoices
         WHERE createdAt >= DATE_SUB(NOW(), INTERVAL 7 DAY)`
      );

      console.log('📈 Stats semainaires:');
      console.log(`   - Total: ${stats[0].total_invoices} factures`);
      console.log(`   - Payées: ${stats[0].paid} (${stats[0].paid_amount}€)`);
      console.log(`   - Impayées: ${stats[0].pending} (${stats[0].total_amount - (stats[0].paid_amount || 0)}€)`);
    } catch (error) {
      console.error('❌ [CRON] Erreur stats:', error);
    }
  });

  console.log('✅ Job "Stats" planifié: 0 8 * * 1 (lundi à 8h)');

  console.log('\n✅ Tous les cron jobs initialisés avec succès');

  return {
    riskScoresJob,
    paymentRemindersJob,
    cleanSessionsJob,
    statsJob
  };
}

/**
 * Arrête tous les cron jobs
 */
function stopCronJobs(jobs) {
  if (jobs) {
    Object.values(jobs).forEach(job => {
      if (job && typeof job.stop === 'function') {
        job.stop();
      }
    });
    console.log('⏹️  Tous les cron jobs arrêtés');
  }
}

module.exports = {
  initializeCronJobs,
  stopCronJobs
};
