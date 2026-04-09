import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { useSocket } from './SocketContext';
import { notificationService, normalizeNotification } from '../services/notificationService';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const loadNotifications = useCallback(async () => {
    if (!user?.id) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    setLoading(true);
    try {
      const [list, unread] = await Promise.all([
        notificationService.getAll({ limit: 100 }),
        notificationService.getUnreadCount()
      ]);
      setNotifications(list);
      setUnreadCount(unread);
    } catch (error) {
      console.error('Erreur loadNotifications:', error);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  const markAsRead = useCallback(async (notificationId) => {
    setNotifications((prev) => prev.map((notification) => (
      Number(notification.id) === Number(notificationId)
        ? { ...notification, is_read: true }
        : notification
    )));

    try {
      await notificationService.markAsRead(notificationId);
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Erreur markAsRead:', error);
      await loadNotifications();
    }
  }, [loadNotifications]);

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((notification) => ({ ...notification, is_read: true })));
    setUnreadCount(0);
    try {
      await notificationService.markAllAsRead();
    } catch (error) {
      console.error('Erreur markAllAsRead:', error);
      await loadNotifications();
    }
  }, [loadNotifications]);

  const removeNotification = useCallback(async (notificationId) => {
    const previous = notifications;
    setNotifications((prev) => prev.filter((notification) => Number(notification.id) !== Number(notificationId)));
    try {
      await notificationService.remove(notificationId);
      const removed = previous.find((notification) => Number(notification.id) === Number(notificationId));
      if (removed && !removed.is_read) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Erreur removeNotification:', error);
      await loadNotifications();
    }
  }, [notifications, loadNotifications]);

  const clearAllNotifications = useCallback(async () => {
    setNotifications([]);
    setUnreadCount(0);
    try {
      await notificationService.clearAll();
    } catch (error) {
      console.error('Erreur clearAllNotifications:', error);
      await loadNotifications();
    }
  }, [loadNotifications]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!socket) {
      return undefined;
    }

    const handleNewNotification = (incoming) => {
      const notification = normalizeNotification(incoming);
      setNotifications((prev) => {
        const exists = prev.some((item) => Number(item.id) === Number(notification.id));
        if (exists) {
          return prev;
        }
        return [notification, ...prev];
      });
      if (!notification.is_read) {
        setUnreadCount((prev) => prev + 1);
      }
    };

    const handleUnreadCount = (payload) => {
      setUnreadCount(Number(payload?.count || 0));
    };

    socket.on('notification:new', handleNewNotification);
    socket.on('notification:unread-count', handleUnreadCount);

    return () => {
      socket.off('notification:new', handleNewNotification);
      socket.off('notification:unread-count', handleUnreadCount);
    };
  }, [socket]);

  const value = useMemo(() => ({
    notifications,
    unreadCount,
    loading,
    reload: loadNotifications,
    markAsRead,
    markAllAsRead,
    removeNotification,
    clearAllNotifications
  }), [
    notifications,
    unreadCount,
    loading,
    loadNotifications,
    markAsRead,
    markAllAsRead,
    removeNotification,
    clearAllNotifications
  ]);

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
