const { eventBus } = require('../eventBus');
const { DOMAIN_EVENT_LIST } = require('../eventTypes');
const { withTransaction } = require('../../utils/withTransaction');

const ACTION_MAP = {
  client_cree: 'CREATE',
  client_modifie: 'UPDATE',
  client_supprime: 'DELETE',
  produit_cree: 'CREATE',
  produit_modifie: 'UPDATE',
  produit_supprime: 'DELETE',
  facture_creee: 'CREATE',
  facture_supprimee: 'DELETE',
  avoir_cree: 'CREATE',
  avoir_approuve: 'UPDATE',
  avoir_rembourse: 'UPDATE',
  avoir_deduit: 'UPDATE',
  avoir_annule: 'UPDATE',
  ajustement_stock: 'UPDATE',
  paiement_recu: 'UPDATE',
  retour_produit: 'UPDATE',
  stock_faible: 'UPDATE',
  facture_en_retard: 'UPDATE'
};

const ENTITY_MAP = {
  client_cree: 'client',
  client_modifie: 'client',
  client_supprime: 'client',
  produit_cree: 'product',
  produit_modifie: 'product',
  produit_supprime: 'product',
  facture_creee: 'invoice',
  facture_supprimee: 'invoice',
  avoir_cree: 'avoir',
  avoir_approuve: 'avoir',
  avoir_rembourse: 'avoir',
  avoir_deduit: 'avoir',
  avoir_annule: 'avoir',
  ajustement_stock: 'stock_movement',
  paiement_recu: 'invoice',
  retour_produit: 'stock_movement',
  stock_faible: 'product',
  facture_en_retard: 'invoice'
};

function resolveEntityId(payload) {
  return (
    payload.entityId ||
    payload.invoiceId ||
    payload.productId ||
    payload.clientId ||
    payload.itemId ||
    null
  );
}

function sanitizePayloadForAudit(payload) {
  const context = payload.context
    ? {
        userId: payload.context.userId || null,
        companyId: payload.context.companyId || null,
        ip: payload.context.ip || null,
        source: payload.context.source || null
      }
    : null;

  return {
    ...payload,
    context
  };
}

function registerAuditEventListener() {
  DOMAIN_EVENT_LIST.forEach((eventName) => {
    eventBus.on(eventName, async (payload) => {
      try {
        const action = ACTION_MAP[eventName] || 'UPDATE';
        const entity = payload.entityType || ENTITY_MAP[eventName] || 'system';
        const entityId = resolveEntityId(payload);
        const context = payload.context || {};

        await withTransaction(async (connection) => {
          const safePayload = sanitizePayloadForAudit(payload);

          await connection.query(
            `INSERT INTO audit_logs
             (user_id, company_id, action, entity, entity_id, details, ip_address)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
              context.userId || null,
              context.companyId || payload.companyId || null,
              action,
              entity,
              entityId,
              JSON.stringify({
                event: eventName,
                eventId: payload.eventId,
                occurredAt: payload.occurredAt,
                payload: safePayload
              }),
              context.ip || 'system'
            ]
          );
        });
      } catch (error) {
        console.error(`[EVENT][AUDIT] ${eventName} failed:`, error.message);
      }
    });
  });
}

module.exports = {
  registerAuditEventListener
};
