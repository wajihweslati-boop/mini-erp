import React, { useMemo, useRef, useState } from 'react';
import { Bell, Check, CircleAlert, CreditCard, FileText, Package, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../../context/NotificationContext';
import './NotificationBell.css';

const typeIconMap = {
  invoice: FileText,
  payment: CreditCard,
  stock: Package
};

const getNotificationLink = (notification) => {
  if (notification.metadata?.link) {
    return notification.metadata.link;
  }
  if (notification.type === 'stock') {
    return '/products';
  }
  if (notification.type === 'invoice' || notification.type === 'payment') {
    return '/invoices';
  }
  return '/notifications';
};

const formatRelativeDate = (dateValue) => {
  const date = new Date(dateValue);
  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 1) {
    return 'à l’instant';
  }
  if (diffMinutes < 60) {
    return `il y a ${diffMinutes} min`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `il y a ${diffHours} h`;
  }
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
};

const NotificationBell = () => {
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllAsRead, removeNotification } = useNotifications();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  React.useEffect(() => {
    const onDocumentClick = (event) => {
      if (!containerRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocumentClick);
    return () => document.removeEventListener('mousedown', onDocumentClick);
  }, []);

  const latestNotifications = useMemo(
    () => notifications.slice(0, 6),
    [notifications]
  );

  const handleOpenAll = () => {
    setOpen(false);
    navigate('/notifications');
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.is_read) {
      await markAsRead(notification.id);
    }
    setOpen(false);
    navigate(getNotificationLink(notification));
  };

  return (
    <div className="notification-bell" ref={containerRef}>
      <button
        type="button"
        className="notification-bell__trigger"
        onClick={() => setOpen((prev) => !prev)}
        title="Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && <span className="notification-bell__badge">{unreadCount > 99 ? '99+' : unreadCount}</span>}
      </button>

      {open && (
        <div className="notification-bell__menu">
          <div className="notification-bell__header">
            <h4>Notifications</h4>
            {unreadCount > 0 && (
              <button type="button" className="notification-bell__mark-all" onClick={markAllAsRead}>
                <Check size={14} /> Tout lire
              </button>
            )}
          </div>

          <div className="notification-bell__list">
            {latestNotifications.length === 0 ? (
              <div className="notification-bell__empty">
                <CircleAlert size={18} />
                <span>Aucune notification</span>
              </div>
            ) : (
              latestNotifications.map((notification) => {
                const Icon = typeIconMap[notification.type] || Bell;
                return (
                  <div
                    key={notification.id}
                    className={`notification-bell__item ${notification.is_read ? '' : 'is-unread'}`}
                  >
                    <button
                      type="button"
                      className="notification-bell__item-main"
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <span className="notification-bell__icon"><Icon size={15} /></span>
                      <span className="notification-bell__content">
                        <strong>{notification.title}</strong>
                        <span>{notification.message}</span>
                        <small>{formatRelativeDate(notification.created_at)}</small>
                      </span>
                    </button>
                    <button
                      type="button"
                      className="notification-bell__delete"
                      onClick={() => removeNotification(notification.id)}
                      title="Supprimer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <div className="notification-bell__footer">
            <button type="button" onClick={handleOpenAll}>
              Voir toutes les notifications
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
