const db = require('../config/db');

const DEFAULT_LOW_STOCK_THRESHOLD = 5;

class NotificationService {
  constructor(io) {
    this.io = io;
  }

  static parseMetadata(metadata) {
    if (!metadata) {
      return {};
    }

    if (typeof metadata === 'object') {
      return metadata;
    }

    try {
      return JSON.parse(metadata);
    } catch (error) {
      return {};
    }
  }

  static normalizeNotification(row) {
    return {
      id: row.id,
      user_id: row.user_id,
      type: row.type,
      title: row.title,
      message: row.message,
      metadata: NotificationService.parseMetadata(row.metadata),
      is_read: Boolean(row.is_read),
      created_at: row.created_at
    };
  }

  async emitUnreadCount(userId) {
    if (!this.io || !userId) {
      return;
    }

    const unreadCount = await this.countUnread(userId);
    this.io.to(`user_${userId}`).emit('notification:unread-count', { count: unreadCount });
  }

  async createNotification({ userId, type, title, message, metadata = {} }) {
    const [result] = await db.query(
      `INSERT INTO notifications (user_id, type, title, message, metadata, is_read, created_at)
       VALUES (?, ?, ?, ?, ?, 0, NOW())`,
      [userId, type, title, message, JSON.stringify(metadata)]
    );

    const notification = {
      id: result.insertId,
      user_id: userId,
      type,
      title,
      message,
      metadata,
      is_read: false,
      created_at: new Date()
    };

    if (this.io) {
      this.io.to(`user_${userId}`).emit('notification:new', notification);
    }
    await this.emitUnreadCount(userId);

    return notification;
  }

  async sendNotification(userId, type, title, message, metadata = {}) {
    return this.createNotification({ userId, type, title, message, metadata });
  }

  async sendNotificationToUsers(userIds, type, title, message, metadata = {}) {
    const uniqueUserIds = [...new Set((userIds || []).map((id) => Number(id)).filter(Boolean))];
    if (uniqueUserIds.length === 0) {
      return [];
    }

    const notifications = [];
    for (const userId of uniqueUserIds) {
      const notification = await this.createNotification({
        userId,
        type,
        title,
        message,
        metadata
      });
      notifications.push(notification);
    }

    return notifications;
  }

  async getCompanyUserIdsByRoles(companyId, roles = []) {
    if (!companyId || roles.length === 0) {
      return [];
    }

    const placeholders = roles.map(() => '?').join(', ');
    const [rows] = await db.query(
      `SELECT id FROM users WHERE companyId = ? AND role IN (${placeholders})`,
      [companyId, ...roles]
    );

    return rows.map((row) => row.id);
  }

  async notifyInvoiceCreated({
    companyId,
    creatorId,
    creatorName,
    invoiceId,
    invoiceNumber,
    amount,
    clientName
  }) {
    const adminIds = await this.getCompanyUserIdsByRoles(companyId, ['admin']);
    const targetUserIds = [...new Set([creatorId, ...adminIds])];
    const formattedAmount = Number(amount || 0).toFixed(2);

    return this.sendNotificationToUsers(
      targetUserIds,
      'invoice',
      'Nouvelle facture créée',
      `${creatorName} a créé la facture ${invoiceNumber} (${formattedAmount} €) pour ${clientName}.`,
      { invoiceId, invoiceNumber, amount: Number(amount || 0), clientName, createdBy: creatorId, link: '/invoices' }
    );
  }

  async notifyInvoicePaid({
    companyId,
    actorId,
    actorName,
    invoiceId,
    invoiceNumber,
    amount,
    clientUserId,
    clientName
  }) {
    const privilegedIds = await this.getCompanyUserIdsByRoles(companyId, ['admin', 'manager']);
    const targetUserIds = [...new Set([actorId, ...privilegedIds, clientUserId].filter(Boolean))];
    const formattedAmount = Number(amount || 0).toFixed(2);
    const safeClientName = clientName || 'Client';
    const safeActorName = actorName || 'Paiement en ligne';

    return this.sendNotificationToUsers(
      targetUserIds,
      'payment',
      'Facture payée',
      `La facture ${invoiceNumber} de ${safeClientName} est payée (${formattedAmount} €) via ${safeActorName}.`,
      {
        invoiceId,
        invoiceNumber,
        amount: Number(amount || 0),
        paidBy: actorId,
        clientName: safeClientName,
        actorName: safeActorName,
        link: '/invoices'
      }
    );
  }

  async notifyLowStock({
    companyId,
    productId,
    productName,
    currentStock,
    threshold = DEFAULT_LOW_STOCK_THRESHOLD,
    triggeredBy
  }) {
    const targetUserIds = await this.getCompanyUserIdsByRoles(companyId, ['admin', 'manager']);
    if (targetUserIds.length === 0) {
      return [];
    }

    return this.sendNotificationToUsers(
      targetUserIds,
      'stock',
      'Alerte stock faible',
      `Le produit ${productName} est passé à ${currentStock} unité(s) en stock (seuil: ${threshold}).`,
      { productId, productName, stock: Number(currentStock || 0), threshold, triggeredBy, link: '/products' }
    );
  }

  async notifyRecurringInvoiceGenerated(companyId, clientId, invoiceNumber, amount) {
    const targetUserIds = await this.getCompanyUserIdsByRoles(companyId, ['admin', 'manager']);
    if (targetUserIds.length === 0) {
      return [];
    }

    return this.sendNotificationToUsers(
      targetUserIds,
      'subscription',
      'Facture récurrente générée',
      `Une facture récurrente ${invoiceNumber} a été générée pour ${amount.toFixed(2)} €.`,
      { invoiceNumber, amount: Number(amount || 0), clientId, link: '/invoices' }
    );
  }

  async getUserNotifications(userId, options = {}) {
    const limit = Math.min(Math.max(Number(options.limit || 50), 1), 200);
    const offset = Math.max(Number(options.offset || 0), 0);
    const filters = ['user_id = ?'];
    const params = [userId];

    if (options.type) {
      filters.push('type = ?');
      params.push(options.type);
    }

    if (options.isRead === true || options.isRead === false) {
      filters.push('is_read = ?');
      params.push(options.isRead ? 1 : 0);
    }

    params.push(limit, offset);

    const [rows] = await db.query(
      `SELECT id, user_id, type, title, message, metadata, is_read, created_at
       FROM notifications
       WHERE ${filters.join(' AND ')}
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      params
    );

    return rows.map(NotificationService.normalizeNotification);
  }

  async countUnread(userId) {
    const [rows] = await db.query(
      'SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0',
      [userId]
    );

    return Number(rows[0]?.count || 0);
  }

  async markAsRead(notificationId, userId) {
    const [result] = await db.query(
      'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
      [notificationId, userId]
    );

    await this.emitUnreadCount(userId);
    return result.affectedRows > 0;
  }

  async markAllAsRead(userId) {
    await db.query(
      'UPDATE notifications SET is_read = 1 WHERE user_id = ?',
      [userId]
    );

    await this.emitUnreadCount(userId);
    return true;
  }

  async deleteNotification(notificationId, userId) {
    const [result] = await db.query(
      'DELETE FROM notifications WHERE id = ? AND user_id = ?',
      [notificationId, userId]
    );

    await this.emitUnreadCount(userId);
    return result.affectedRows > 0;
  }

  async deleteAllNotifications(userId) {
    await db.query(
      'DELETE FROM notifications WHERE user_id = ?',
      [userId]
    );

    await this.emitUnreadCount(userId);
    return true;
  }
}

module.exports = NotificationService;
