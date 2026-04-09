import api from './api';

const normalizeNotification = (notification) => ({
  id: notification.id,
  user_id: notification.user_id,
  type: notification.type || 'system',
  title: notification.title || '',
  message: notification.message || '',
  metadata: notification.metadata || {},
  is_read: Boolean(notification.is_read),
  created_at: notification.created_at || new Date().toISOString()
});

export const notificationService = {
  async getAll(params = {}) {
    const response = await api.get('/notifications', { params });
    const payload = Array.isArray(response.data?.data) ? response.data.data : [];
    return payload.map(normalizeNotification);
  },

  async getUnreadCount() {
    const response = await api.get('/notifications/unread/count');
    return Number(response.data?.data?.count || 0);
  },

  async markAsRead(notificationId) {
    await api.patch(`/notifications/${notificationId}/read`);
  },

  async markAllAsRead() {
    await api.patch('/notifications/read-all');
  },

  async remove(notificationId) {
    await api.delete(`/notifications/${notificationId}`);
  },

  async clearAll() {
    await api.delete('/notifications');
  }
};

export { normalizeNotification };
