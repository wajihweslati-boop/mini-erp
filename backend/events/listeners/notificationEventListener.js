const { eventBus } = require('../eventBus');
const { DOMAIN_EVENTS } = require('../eventTypes');
const { withTransaction } = require('../../utils/withTransaction');

const ROLE_MAP = {
  commercial: ['manager'],
  comptable: ['admin'],
  stock: ['manager']
};

async function getUserIdsByRoles(connection, companyId, roles) {
  if (!companyId || !roles || roles.length === 0) {
    return [];
  }

  const placeholders = roles.map(() => '?').join(', ');
  const [rows] = await connection.query(
    `SELECT id FROM users WHERE companyId = ? AND role IN (${placeholders})`,
    [companyId, ...roles]
  );

  return rows.map((row) => Number(row.id)).filter(Boolean);
}

async function insertNotifications(connection, userIds, notification) {
  const inserted = [];

  for (const userId of userIds) {
    const [result] = await connection.query(
      `INSERT INTO notifications (user_id, type, title, message, metadata, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, 0, NOW())`,
      [userId, notification.type, notification.title, notification.message, JSON.stringify(notification.metadata || {})]
    );

    inserted.push({
      id: result.insertId,
      user_id: userId,
      type: notification.type,
      title: notification.title,
      message: notification.message,
      metadata: notification.metadata || {},
      is_read: false,
      created_at: new Date()
    });
  }

  return inserted;
}

function emitRealtime(io, notifications) {
  if (!io || !notifications.length) return;

  for (const item of notifications) {
    io.to(`user_${item.user_id}`).emit('notification:new', item);
  }
}

function registerNotificationEventListener() {
  eventBus.on(DOMAIN_EVENTS.FACTURE_CREEE, async (payload) => {
    try {
      const companyId = payload.context?.companyId || payload.companyId;
      const io = payload.context?.io || null;
      const managerIds = await withTransaction(async (connection) => {
        const userIds = await getUserIdsByRoles(connection, companyId, ROLE_MAP.commercial);
        return insertNotifications(connection, userIds, {
          type: 'invoice',
          title: 'Facture créée',
          message: `La facture ${payload.invoiceNumber} pour ${payload.clientName || 'client'} a été créée.`,
          metadata: {
            invoiceId: payload.invoiceId,
            invoiceNumber: payload.invoiceNumber,
            amount: Number(payload.amount || 0),
            link: '/invoices'
          }
        });
      });

      emitRealtime(io, managerIds);
    } catch (error) {
      console.error('[EVENT][NOTIF] facture_creee failed:', error.message);
    }
  });

  eventBus.on(DOMAIN_EVENTS.PAIEMENT_RECU, async (payload) => {
    try {
      const companyId = payload.context?.companyId || payload.companyId;
      const io = payload.context?.io || null;
      const notifications = await withTransaction(async (connection) => {
        const userIds = await getUserIdsByRoles(connection, companyId, ROLE_MAP.comptable);
        return insertNotifications(connection, userIds, {
          type: 'payment',
          title: 'Paiement reçu',
          message: `La facture ${payload.invoiceNumber} de ${payload.clientName || 'client'} est payée.`,
          metadata: {
            invoiceId: payload.invoiceId,
            invoiceNumber: payload.invoiceNumber,
            amount: Number(payload.amount || 0),
            paymentSource: payload.paymentSource || 'stripe',
            link: '/invoices'
          }
        });
      });

      emitRealtime(io, notifications);
    } catch (error) {
      console.error('[EVENT][NOTIF] paiement_recu failed:', error.message);
    }
  });

  eventBus.on(DOMAIN_EVENTS.RETOUR_PRODUIT, async (payload) => {
    try {
      const companyId = payload.context?.companyId || payload.companyId;
      const io = payload.context?.io || null;
      const notifications = await withTransaction(async (connection) => {
        const userIds = await getUserIdsByRoles(connection, companyId, ROLE_MAP.stock);
        return insertNotifications(connection, userIds, {
          type: 'stock',
          title: 'Retour produit',
          message: `Retour produit enregistré: ${payload.productName || 'produit'} (x${Math.abs(Number(payload.quantity || 0))}).`,
          metadata: {
            productId: payload.productId,
            productName: payload.productName,
            quantity: Number(payload.quantity || 0),
            reason: payload.reason || null,
            link: '/stock'
          }
        });
      });

      emitRealtime(io, notifications);
    } catch (error) {
      console.error('[EVENT][NOTIF] retour_produit failed:', error.message);
    }
  });

  eventBus.on(DOMAIN_EVENTS.STOCK_FAIBLE, async (payload) => {
    try {
      const companyId = payload.context?.companyId || payload.companyId;
      const io = payload.context?.io || null;
      const notifications = await withTransaction(async (connection) => {
        const userIds = await getUserIdsByRoles(connection, companyId, ['admin', 'manager']);
        return insertNotifications(connection, userIds, {
          type: 'stock',
          title: 'Alerte stock faible',
          message: `Stock faible: ${payload.productName || 'produit'} à ${Number(payload.currentStock || 0)} unité(s).`,
          metadata: {
            productId: payload.productId,
            productName: payload.productName,
            currentStock: Number(payload.currentStock || 0),
            threshold: Number(payload.threshold || 5),
            link: '/products'
          }
        });
      });

      emitRealtime(io, notifications);
    } catch (error) {
      console.error('[EVENT][NOTIF] stock_faible failed:', error.message);
    }
  });

  eventBus.on(DOMAIN_EVENTS.FACTURE_EN_RETARD, async (payload) => {
    try {
      const companyId = payload.context?.companyId || payload.companyId;
      const io = payload.context?.io || null;
      const notifications = await withTransaction(async (connection) => {
        const userIds = await getUserIdsByRoles(connection, companyId, ['admin', 'manager']);
        return insertNotifications(connection, userIds, {
          type: 'invoice',
          title: 'Facture impayée J+7',
          message: `Facture ${payload.invoiceNumber} impayée depuis ${Number(payload.daysOverdue || 7)} jours.`,
          metadata: {
            invoiceId: payload.invoiceId,
            invoiceNumber: payload.invoiceNumber,
            amount: Number(payload.amount || 0),
            daysOverdue: Number(payload.daysOverdue || 7),
            link: '/invoices'
          }
        });
      });

      emitRealtime(io, notifications);
    } catch (error) {
      console.error('[EVENT][NOTIF] facture_en_retard failed:', error.message);
    }
  });

  eventBus.on(DOMAIN_EVENTS.AVOIR_CREE, async (payload) => {
    try {
      const companyId = payload.context?.companyId || payload.companyId;
      const io = payload.context?.io || null;
      const notifications = await withTransaction(async (connection) => {
        const userIds = await getUserIdsByRoles(connection, companyId, ['admin', 'manager']);
        return insertNotifications(connection, userIds, {
          type: 'credit_note',
          title: 'Avoir cree',
          message: `Un avoir #${payload.avoirId} a ete cree pour la facture ${payload.invoiceNumber || payload.invoiceId}.`,
          metadata: {
            avoirId: payload.avoirId,
            invoiceId: payload.invoiceId,
            invoiceNumber: payload.invoiceNumber,
            amount: Number(payload.amount || 0),
            status: payload.status || null,
            link: '/avoirs'
          }
        });
      });

      emitRealtime(io, notifications);
    } catch (error) {
      console.error('[EVENT][NOTIF] avoir_cree failed:', error.message);
    }
  });

  eventBus.on(DOMAIN_EVENTS.AVOIR_APPROUVE, async (payload) => {
    try {
      const companyId = payload.context?.companyId || payload.companyId;
      const io = payload.context?.io || null;
      const notifications = await withTransaction(async (connection) => {
        const userIds = await getUserIdsByRoles(connection, companyId, ['admin', 'manager']);
        return insertNotifications(connection, userIds, {
          type: 'credit_note',
          title: 'Avoir approuve',
          message: `L'avoir #${payload.avoirId} est approuve et pret pour ${payload.modeReglement || 'traitement'}.`,
          metadata: {
            avoirId: payload.avoirId,
            invoiceId: payload.invoiceId,
            invoiceNumber: payload.invoiceNumber,
            amount: Number(payload.amount || 0),
            motif: payload.motif || null,
            link: '/avoirs'
          }
        });
      });

      emitRealtime(io, notifications);
    } catch (error) {
      console.error('[EVENT][NOTIF] avoir_approuve failed:', error.message);
    }
  });

  eventBus.on(DOMAIN_EVENTS.AVOIR_REMBOURSE, async (payload) => {
    try {
      const companyId = payload.context?.companyId || payload.companyId;
      const io = payload.context?.io || null;
      const notifications = await withTransaction(async (connection) => {
        const userIds = await getUserIdsByRoles(connection, companyId, ['admin', 'manager']);
        return insertNotifications(connection, userIds, {
          type: 'payment',
          title: 'Avoir rembourse',
          message: `Remboursement enregistre pour l'avoir #${payload.avoirId}.`,
          metadata: {
            avoirId: payload.avoirId,
            invoiceId: payload.invoiceId,
            invoiceNumber: payload.invoiceNumber,
            amount: Number(payload.amount || 0),
            link: '/avoirs'
          }
        });
      });

      emitRealtime(io, notifications);
    } catch (error) {
      console.error('[EVENT][NOTIF] avoir_rembourse failed:', error.message);
    }
  });

  eventBus.on(DOMAIN_EVENTS.AVOIR_DEDUIT, async (payload) => {
    try {
      const companyId = payload.context?.companyId || payload.companyId;
      const io = payload.context?.io || null;
      const notifications = await withTransaction(async (connection) => {
        const userIds = await getUserIdsByRoles(connection, companyId, ['admin', 'manager']);
        return insertNotifications(connection, userIds, {
          type: 'credit_note',
          title: 'Avoir deduit',
          message: `L'avoir #${payload.avoirId} a ete deduit d'une prochaine facture.`,
          metadata: {
            avoirId: payload.avoirId,
            invoiceId: payload.invoiceId,
            invoiceNumber: payload.invoiceNumber,
            amount: Number(payload.amount || 0),
            link: '/avoirs'
          }
        });
      });

      emitRealtime(io, notifications);
    } catch (error) {
      console.error('[EVENT][NOTIF] avoir_deduit failed:', error.message);
    }
  });
}

module.exports = {
  registerNotificationEventListener
};
