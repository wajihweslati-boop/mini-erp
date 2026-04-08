// backend/services/notificationService.js
const db = require('../config/db');

class NotificationService {
  constructor(io) {
    this.io = io;
  }

  // Créer et envoyer une notification en temps réel
  async sendNotification(userId, type, title, message, metadata = {}) {
    try {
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
        is_read: 0,
        created_at: new Date()
      };

      // Émettre en temps réel si Socket.io est disponible
      if (this.io) {
        this.io.to(`user_${userId}`).emit('new-notification', notification);
        console.log(`📨 Notification temps réel envoyée à l'utilisateur ${userId}`);
      }

      return notification;
    } catch (error) {
      console.error('Erreur sendNotification:', error);
      return null;
    }
  }

  // Récupérer les notifications d'un utilisateur
  async getUserNotifications(userId, limit = 50) {
    try {
      const [notifications] = await db.query(
        `SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`,
        [userId, limit]
      );
      return notifications;
    } catch (error) {
      console.error('Erreur getUserNotifications:', error);
      return [];
    }
  }

  // Compter les notifications non lues
  async countUnread(userId) {
    try {
      const [result] = await db.query(
        `SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0`,
        [userId]
      );
      return result[0].count;
    } catch (error) {
      console.error('Erreur countUnread:', error);
      return 0;
    }
  }

  // Marquer comme lue
  async markAsRead(notificationId, userId) {
    try {
      await db.query(
        `UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`,
        [notificationId, userId]
      );
      return true;
    } catch (error) {
      console.error('Erreur markAsRead:', error);
      return false;
    }
  }

  // Marquer toutes comme lues
  async markAllAsRead(userId) {
    try {
      await db.query(
        `UPDATE notifications SET is_read = 1 WHERE user_id = ?`,
        [userId]
      );
      return true;
    } catch (error) {
      console.error('Erreur markAllAsRead:', error);
      return false;
    }
  }
}

module.exports = NotificationService;