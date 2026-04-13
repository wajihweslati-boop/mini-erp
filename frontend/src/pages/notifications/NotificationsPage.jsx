import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CreditCard, FileText, Package, Trash2, ShieldAlert } from 'lucide-react';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import { useNotifications } from '../../context/NotificationContext';
import './NotificationsPage.css';

const typeLabels = {
  invoice: 'Facture',
  payment: 'Paiement',
  stock: 'Stock',
  risk: 'Risque',
  system: 'Système'
};

const typeIcons = {
  invoice: FileText,
  payment: CreditCard,
  stock: Package,
  risk: ShieldAlert,
  system: Bell
};

const getNotificationLink = (notification) => {
  if (notification.metadata?.link) {
    return notification.metadata.link;
  }
  if (notification.type === 'stock') {
    return '/products';
  }
  if (notification.type === 'risk') {
    return '/risk';
  }
  if (notification.type === 'invoice' || notification.type === 'payment') {
    return '/invoices';
  }
  return '/dashboard';
};

const formatDate = (dateValue) => {
  const date = new Date(dateValue);
  const now = new Date();
  const isSameDay = date.toDateString() === now.toDateString();
  if (isSameDay) {
    return `Aujourd'hui, ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
  }
  return date.toLocaleString('fr-FR', { day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' });
};

const NotificationsPage = () => {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    removeNotification,
    clearAllNotifications
  } = useNotifications();

  const [message, setMessage] = useState({ type: '', text: '' });
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 2500);
  };

  const filteredNotifications = useMemo(() => {
    return notifications.filter((notification) => {
      if (statusFilter === 'read' && !notification.is_read) {
        return false;
      }
      if (statusFilter === 'unread' && notification.is_read) {
        return false;
      }
      if (typeFilter !== 'all' && notification.type !== typeFilter) {
        return false;
      }
      return true;
    });
  }, [notifications, statusFilter, typeFilter]);

  const counts = useMemo(() => ({
    all: notifications.length,
    unread: unreadCount,
    read: notifications.length - unreadCount,
    invoice: notifications.filter((item) => item.type === 'invoice').length,
    payment: notifications.filter((item) => item.type === 'payment').length,
    stock: notifications.filter((item) => item.type === 'stock').length
  }), [notifications, unreadCount]);

  const handleNotificationClick = async (notification) => {
    if (!notification.is_read) {
      await markAsRead(notification.id);
    }
    navigate(getNotificationLink(notification));
  };

  const handleMarkAllRead = async () => {
    await markAllAsRead();
    showMessage('success', 'Toutes les notifications ont été marquées comme lues');
  };

  const handleClearAll = async () => {
    await clearAllNotifications();
    showMessage('success', 'Toutes les notifications ont été supprimées');
  };

  const handleDeleteOne = async (id) => {
    await removeNotification(id);
    showMessage('success', 'Notification supprimée');
  };

  return (
    <div className="notifications-page notifications-page-orbit">
      {message.text && (
        <Message
          type={message.type}
          message={message.text}
          onClose={() => setMessage({ type: '', text: '' })}
        />
      )}

      <div className="notifications-header">
        <div>
          <h1 className="notifications-title">Notifications</h1>
          <p className="notifications-subtitle">Suivi en temps réel des activités de votre ERP</p>
        </div>
        <div className="notifications-actions">
          {unreadCount > 0 && (
            <button type="button" className="btn-mark-all" onClick={handleMarkAllRead}>
              Tout marquer lu
            </button>
          )}
          {notifications.length > 0 && (
            <button type="button" className="btn-delete-all" onClick={handleClearAll}>
              Supprimer tout
            </button>
          )}
        </div>
      </div>

      <div className="notifications-layout">
        <aside className="notifications-sidebar">
          <div className="filter-section">
            <h3>État</h3>
            <button type="button" className={`filter-btn ${statusFilter === 'all' ? 'active' : ''}`} onClick={() => setStatusFilter('all')}>
              Toutes <span className="count">{counts.all}</span>
            </button>
            <button type="button" className={`filter-btn ${statusFilter === 'unread' ? 'active' : ''}`} onClick={() => setStatusFilter('unread')}>
              Non lues <span className="count unread">{counts.unread}</span>
            </button>
            <button type="button" className={`filter-btn ${statusFilter === 'read' ? 'active' : ''}`} onClick={() => setStatusFilter('read')}>
              Lues <span className="count">{counts.read}</span>
            </button>
          </div>

          <div className="filter-section">
            <h3>Type</h3>
            <button type="button" className={`filter-btn ${typeFilter === 'all' ? 'active' : ''}`} onClick={() => setTypeFilter('all')}>
              Toutes <span className="count">{counts.all}</span>
            </button>
            <button type="button" className={`filter-btn ${typeFilter === 'invoice' ? 'active' : ''}`} onClick={() => setTypeFilter('invoice')}>
              Factures <span className="count">{counts.invoice}</span>
            </button>
            <button type="button" className={`filter-btn ${typeFilter === 'payment' ? 'active' : ''}`} onClick={() => setTypeFilter('payment')}>
              Paiements <span className="count">{counts.payment}</span>
            </button>
            <button type="button" className={`filter-btn ${typeFilter === 'stock' ? 'active' : ''}`} onClick={() => setTypeFilter('stock')}>
              Stock <span className="count">{counts.stock}</span>
            </button>
          </div>
        </aside>

        <section className="notifications-list">
          {loading ? (
            <div className="loading-wrap">
              <Spinner size="medium" />
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="empty-notifications">
              <div className="empty-icon">🔔</div>
              <h3>Aucune notification</h3>
              <p>Aucune notification ne correspond aux filtres sélectionnés</p>
            </div>
          ) : (
            filteredNotifications.map((notification) => {
              const Icon = typeIcons[notification.type] || Bell;
              return (
                <article
                  key={notification.id}
                  className={`notification-card ${notification.is_read ? '' : 'unread'}`}
                  onClick={() => handleNotificationClick(notification)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      handleNotificationClick(notification);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                >
                  <div className="notification-icon"><Icon size={18} /></div>
                  <div className="notification-content">
                    <div className="notification-header">
                      <span className="notification-type">{typeLabels[notification.type] || 'Système'}</span>
                      <span className="notification-date">{formatDate(notification.created_at)}</span>
                    </div>
                    <h4 className="notification-title">{notification.title}</h4>
                    <p className="notification-message">{notification.message}</p>
                  </div>
                  <div className="notification-actions">
                    {!notification.is_read && <span className="unread-dot" />}
                    <button
                      type="button"
                      className="delete-btn"
                      onClick={(event) => {
                        event.stopPropagation();
                        handleDeleteOne(notification.id);
                      }}
                      title="Supprimer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </div>
    </div>
  );
};

export default NotificationsPage;
