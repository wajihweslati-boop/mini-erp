const db = require('../config/db');
const Invoice = require('../models/invoiceModel');
const Audit = require('../models/auditModel');
const NotificationService = require('./notificationService');
const { sendEmail } = require('./emailService');
const riskConfig = require('../config/riskConfig');

const HIGH_RISK_LEVELS = new Set(['high', 'critical']);
const LEVEL_SEVERITY = { low: 1, medium: 2, high: 3, critical: 4 };

const safeNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const clampRiskScore = (score) => Math.max(0, Math.min(100, Math.round(score)));

const normalizeRiskLevel = (level) => {
  if (!level) return 'low';
  const normalized = String(level).toLowerCase();
  return ['low', 'medium', 'high', 'critical'].includes(normalized) ? normalized : 'low';
};

const daysBetween = (olderDate, newerDate = new Date()) => {
  if (!olderDate) return 0;
  const start = new Date(olderDate);
  const end = new Date(newerDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const diff = end.getTime() - start.getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
};

const getRiskLevelFromScore = (score) => {
  const normalizedScore = clampRiskScore(score);
  const { lowMax, mediumMax, highMax } = riskConfig.riskThresholds;

  if (normalizedScore <= lowMax) return 'low';
  if (normalizedScore <= mediumMax) return 'medium';
  if (normalizedScore <= highMax) return 'high';
  return 'critical';
};

const getRiskActionForLevel = (riskLevel) => {
  switch (normalizeRiskLevel(riskLevel)) {
    case 'medium':
      return 'Email + notification manager';
    case 'high':
      return 'Email + suggérer appel téléphonique';
    case 'critical':
      return 'Bloquer nouveaux devis';
    case 'low':
    default:
      return 'Email simple';
  }
};

const computeRiskScore = ({
  amount,
  daysOverdue,
  unpaidCount,
  clientSeniorityYears,
  totalPaidAmount
}) => {
  const factors = [];
  let score = 0;

  const overdueRules = riskConfig.overdueRules;
  if (daysOverdue > overdueRules.highDaysThreshold) {
    score += overdueRules.highPoints;
    factors.push({ factor: 'retard_paiement', points: overdueRules.highPoints, detail: `>${overdueRules.highDaysThreshold} jours` });
  } else if (daysOverdue >= overdueRules.mediumDaysMin) {
    score += overdueRules.mediumPoints;
    factors.push({ factor: 'retard_paiement', points: overdueRules.mediumPoints, detail: `${overdueRules.mediumDaysMin}-${overdueRules.highDaysThreshold} jours` });
  } else if (daysOverdue >= overdueRules.lowDaysMin) {
    score += overdueRules.lowPoints;
    factors.push({ factor: 'retard_paiement', points: overdueRules.lowPoints, detail: `${overdueRules.lowDaysMin}-${overdueRules.mediumDaysMin - 1} jours` });
  }

  const unpaidRules = riskConfig.unpaidRules;
  if (unpaidCount > unpaidRules.highCountThreshold) {
    score += unpaidRules.highPoints;
    factors.push({ factor: 'historique_impayes', points: unpaidRules.highPoints, detail: `>${unpaidRules.highCountThreshold} impayés` });
  } else if (unpaidCount >= unpaidRules.mediumCountMin) {
    score += unpaidRules.mediumPoints;
    factors.push({ factor: 'historique_impayes', points: unpaidRules.mediumPoints, detail: `${unpaidRules.mediumCountMin}-${unpaidRules.highCountThreshold} impayés` });
  }

  const amountRules = riskConfig.amountRules;
  if (amount > amountRules.highAmountThreshold) {
    score += amountRules.highPoints;
    factors.push({ factor: 'montant_facture', points: amountRules.highPoints, detail: `>${amountRules.highAmountThreshold}€` });
  } else if (amount >= amountRules.mediumAmountMin) {
    score += amountRules.mediumPoints;
    factors.push({ factor: 'montant_facture', points: amountRules.mediumPoints, detail: `${amountRules.mediumAmountMin}-${amountRules.highAmountThreshold}€` });
  }

  const bonusRules = riskConfig.bonusRules;
  if (clientSeniorityYears > bonusRules.clientSeniorityYearsThreshold) {
    score += bonusRules.clientSeniorityPoints;
    factors.push({ factor: 'anciennete_client_bonus', points: bonusRules.clientSeniorityPoints, detail: `>${bonusRules.clientSeniorityYearsThreshold} ans` });
  }

  if (totalPaidAmount > bonusRules.totalPaidThreshold) {
    score += bonusRules.totalPaidPoints;
    factors.push({ factor: 'historique_paiement_bonus', points: bonusRules.totalPaidPoints, detail: `>${bonusRules.totalPaidThreshold}€` });
  }

  const normalizedScore = clampRiskScore(score);
  const riskLevel = getRiskLevelFromScore(normalizedScore);

  return {
    score: normalizedScore,
    riskLevel,
    factors
  };
};

const getClientRiskContext = async (clientId, companyId) => {
  const [rows] = await db.query(
    `SELECT
        c.id,
        c.nom,
        c.prenom,
        c.createdAt AS client_created_at,
        c.quote_blocked,
        c.quote_block_reason,
        COUNT(CASE WHEN i.status = 'pending' AND i.due_date < NOW() THEN 1 END) AS unpaid_count,
        COALESCE(SUM(CASE WHEN i.status = 'pending' AND i.due_date < NOW() THEN i.amount END), 0) AS total_overdue_amount,
        COALESCE(MAX(CASE WHEN i.status = 'pending' AND i.due_date < NOW() THEN DATEDIFF(CURDATE(), i.due_date) END), 0) AS max_days_overdue,
        MAX(CASE WHEN i.status = 'pending' AND i.due_date < NOW() THEN DATE(i.due_date) END) AS last_overdue_date,
        COALESCE(SUM(CASE WHEN i.status = 'paid' THEN i.amount END), 0) AS total_paid_amount
     FROM clients c
     LEFT JOIN invoices i ON i.client_id = c.id AND i.companyId = c.companyId
     WHERE c.id = ? AND c.companyId = ?
     GROUP BY c.id, c.nom, c.prenom, c.createdAt, c.quote_blocked, c.quote_block_reason`,
    [clientId, companyId]
  );

  return rows[0] || null;
};

const upsertClientRiskHistory = async (clientId, context) => {
  await db.query(
    `INSERT INTO client_risk_history
      (client_id, unpaid_count, total_overdue_amount, max_days_overdue, last_overdue_date)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
      unpaid_count = VALUES(unpaid_count),
      total_overdue_amount = VALUES(total_overdue_amount),
      max_days_overdue = VALUES(max_days_overdue),
      last_overdue_date = VALUES(last_overdue_date),
      updated_at = CURRENT_TIMESTAMP`,
    [
      clientId,
      safeNumber(context.unpaid_count),
      safeNumber(context.total_overdue_amount),
      safeNumber(context.max_days_overdue),
      context.last_overdue_date || null
    ]
  );
};

const ensureClientQuoteBlockedForCriticalRisk = async ({
  invoice,
  clientContext,
  riskResult,
  triggeredBy
}) => {
  if (Boolean(clientContext.quote_blocked)) {
    return false;
  }

  const reason = `Blocage automatique suite à un risque critique (facture ${invoice.invoice_number})`;

  await db.query(
    `UPDATE clients
     SET quote_blocked = 1,
         quote_block_reason = ?,
         quote_blocked_at = NOW()
     WHERE id = ? AND companyId = ?`,
    [reason, invoice.client_id, invoice.companyId]
  );

  clientContext.quote_blocked = 1;
  clientContext.quote_block_reason = reason;

  await Audit.log({
    userId: triggeredBy || null,
    companyId: invoice.companyId,
    action: 'UPDATE',
    entity: 'client',
    entityId: invoice.client_id,
    details: {
      type: 'auto_quote_block',
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoice_number,
      riskLevel: riskResult.riskLevel,
      riskScore: riskResult.score,
      reason
    },
    ipAddress: 'system:cron'
  });

  return true;
};

const shouldNotifyEscalation = (previousLevel, newLevel) => {
  const previous = normalizeRiskLevel(previousLevel);
  const current = normalizeRiskLevel(newLevel);

  if (!HIGH_RISK_LEVELS.has(current)) {
    return false;
  }

  return LEVEL_SEVERITY[current] > LEVEL_SEVERITY[previous];
};

const sendManagerRiskEmail = async ({ recipients, invoice, riskResult, daysOverdue, clientName }) => {
  if (!recipients.length) {
    return;
  }

  const frontendUrl = process.env.FRONTEND_URL || process.env.APP_URL || 'http://localhost:3000';
  const riskUrl = `${frontendUrl}/risk`;
  const subject = `Alerte risque ${riskResult.riskLevel.toUpperCase()} - Facture ${invoice.invoice_number}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 700px; margin: 0 auto; padding: 24px;">
      <h2 style="margin: 0 0 12px; color: #0f172a;">Alerte de risque facture</h2>
      <p style="margin: 0 0 16px; color: #334155;">
        La facture <strong>${invoice.invoice_number}</strong> est passée au niveau de risque
        <strong>${riskResult.riskLevel.toUpperCase()}</strong>.
      </p>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
        <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Client</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">${clientName}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Montant</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">${safeNumber(invoice.amount).toFixed(2)} €</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Jours de retard</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">${daysOverdue}</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Score</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">${riskResult.score}/100</td></tr>
        <tr><td style="padding: 8px; border: 1px solid #e2e8f0;"><strong>Action recommandée</strong></td><td style="padding: 8px; border: 1px solid #e2e8f0;">${getRiskActionForLevel(riskResult.riskLevel)}</td></tr>
      </table>
      <a href="${riskUrl}" style="display: inline-block; background: #b91c1c; color: #fff; text-decoration: none; padding: 10px 16px; border-radius: 6px;">
        Ouvrir le dashboard risque
      </a>
    </div>
  `;

  for (const recipient of recipients) {
    if (!recipient.email) {
      continue;
    }

    await sendEmail({
      to: recipient.email,
      subject,
      html
    });
  }
};

const notifyManagersForEscalation = async ({
  io,
  invoice,
  previousLevel,
  riskResult,
  clientContext,
  daysOverdue,
  triggeredBy
}) => {
  const [managers] = await db.query(
    `SELECT id, name, email, role
     FROM users
     WHERE companyId = ?
       AND role IN ('manager', 'admin')`,
    [invoice.companyId]
  );

  const managerIds = managers.map((manager) => Number(manager.id)).filter(Boolean);
  const clientName = `${clientContext.nom || ''} ${clientContext.prenom || ''}`.trim() || `Client #${invoice.client_id}`;
  const notificationTitle = `Risque ${riskResult.riskLevel.toUpperCase()} - ${invoice.invoice_number}`;
  const notificationMessage = `Facture ${invoice.invoice_number} (${safeNumber(invoice.amount).toFixed(2)} €) pour ${clientName}: score ${riskResult.score}/100, ${daysOverdue} jours de retard.`;

  if (managerIds.length > 0) {
    const notificationService = new NotificationService(io);
    await notificationService.sendNotificationToUsers(
      managerIds,
      'risk',
      notificationTitle,
      notificationMessage,
      {
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoice_number,
        clientId: invoice.client_id,
        previousLevel: normalizeRiskLevel(previousLevel),
        riskLevel: riskResult.riskLevel,
        riskScore: riskResult.score,
        action: getRiskActionForLevel(riskResult.riskLevel),
        link: '/risk'
      }
    );
  }

  await sendManagerRiskEmail({
    recipients: managers,
    invoice,
    riskResult,
    daysOverdue,
    clientName
  });

  await Audit.log({
    userId: triggeredBy || null,
    companyId: invoice.companyId,
    action: 'UPDATE',
    entity: 'invoice',
    entityId: invoice.id,
    details: {
      type: 'risk_escalation',
      previousLevel: normalizeRiskLevel(previousLevel),
      newLevel: riskResult.riskLevel,
      riskScore: riskResult.score,
      daysOverdue,
      recommendation: getRiskActionForLevel(riskResult.riskLevel)
    },
    ipAddress: 'system:cron'
  });
};

const recalculateOverdueRiskScores = async ({ companyId = null, io = null, triggeredBy = null } = {}) => {
  const startedAt = Date.now();
  const summary = {
    success: true,
    processed: 0,
    escalations: 0,
    errors: 0,
    durationMs: 0
  };

  const invoices = await Invoice.getOverdueForRiskCalculation(companyId);
  console.log(`[RISK] ${invoices.length} facture(s) impayée(s) en retard à traiter.`);

  const clientContextCache = new Map();

  for (const invoice of invoices) {
    try {
      const cacheKey = `${invoice.companyId}:${invoice.client_id}`;
      if (!clientContextCache.has(cacheKey)) {
        const clientContext = await getClientRiskContext(invoice.client_id, invoice.companyId);
        if (!clientContext) {
          throw new Error(`Client ${invoice.client_id} introuvable pour la facture ${invoice.invoice_number}`);
        }
        clientContextCache.set(cacheKey, clientContext);
      }

      const clientContext = clientContextCache.get(cacheKey);
      const daysOverdue = daysBetween(invoice.due_date);
      const clientSeniorityYears = daysBetween(clientContext.client_created_at) / 365;

      const riskResult = computeRiskScore({
        amount: safeNumber(invoice.amount),
        daysOverdue,
        unpaidCount: safeNumber(clientContext.unpaid_count),
        clientSeniorityYears,
        totalPaidAmount: safeNumber(clientContext.total_paid_amount)
      });

      await Invoice.updateRiskFields(invoice.id, invoice.companyId, riskResult.score, riskResult.riskLevel);
      await upsertClientRiskHistory(invoice.client_id, clientContext);

      if (riskResult.riskLevel === 'critical') {
        await ensureClientQuoteBlockedForCriticalRisk({
          invoice,
          clientContext,
          riskResult,
          triggeredBy
        });
      }

      console.log(
        `[RISK] Facture ${invoice.invoice_number} | score=${riskResult.score} | niveau=${riskResult.riskLevel} | jours_retard=${daysOverdue} | facteurs=${JSON.stringify(riskResult.factors)}`
      );

      if (shouldNotifyEscalation(invoice.risk_level, riskResult.riskLevel)) {
        await notifyManagersForEscalation({
          io,
          invoice,
          previousLevel: invoice.risk_level,
          riskResult,
          clientContext,
          daysOverdue,
          triggeredBy
        });
        summary.escalations += 1;
      }

      summary.processed += 1;
    } catch (error) {
      summary.errors += 1;
      summary.success = false;
      console.error(`[RISK] Erreur facture ${invoice.invoice_number}: ${error.message}`);
    }
  }

  summary.durationMs = Date.now() - startedAt;
  return summary;
};

module.exports = {
  computeRiskScore,
  getRiskLevelFromScore,
  getRiskActionForLevel,
  recalculateOverdueRiskScores
};
