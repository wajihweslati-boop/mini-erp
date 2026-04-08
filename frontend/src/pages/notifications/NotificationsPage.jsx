// frontend/src/pages/notifications/NotificationsPage.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Message from '../../components/common/Message';
import './NotificationsPage.css';

const NotificationsPage = () => {
  const navigate = useNavigate();
  const [message, setMessage] = useState({ type: '', text: '' });
  const [notifications, setNotifications] = useState([
    { 
      id: 1, 
      type: 'invoice', 
      title: 'Nouvelle facture créée', 
      message: 'Facture FACT-2026-001 créée avec succès',
      date: new Date().toISOString(),
      read: false, 
      icon: '📄',
      link: '/invoices'
    },
    { 
      id: 2, 
      type: 'payment', 
      title: 'Paiement reçu', 
      message: 'Paiement de 1 250 € reçu',
      date: new Date(Date.now() - 86400000).toISOString(),
      read: false, 
      icon: '💰',
      link: '/invoices'
    },
    { 
      id: 3, 
      type: 'stock', 
      title: 'Stock faible', 
      message: 'Produit XYZ : 5 unités restantes',
      date: new Date(Date.now() - 172800000).toISOString(),
      read: true, 
      icon: '⚠️',
      link: '/products'
    }
  ]);

  const [filter, setFilter] = useState('all');
  const [selectedType, setSelectedType] = useState('all');

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  const markAsRead = (id) => {
    setNotifications(prev =>
      prev.map(notif =>
        notif.id === id ? { ...notif, read: true } : notif
      )
    );
  };

  const markAllAsRead = () => {
    setNotifications(prev =>
      prev.map(notif => ({ ...notif, read: true }))
    );
    showMessage('success', 'Toutes les notifications ont été marquées comme lues');
  };

  const deleteNotification = (id) => {
    setNotifications(prev => prev.filter(notif => notif.id !== id));
    showMessage('success', 'Notification supprimée');
  };

  const deleteAllNotifications = () => {
    setNotifications([]);
    showMessage('success', 'Toutes les notifications ont été supprimées');
  };

  const handleNotificationClick = (notification) => {
    if (!notification.read) {
      markAsRead(notification.id);
    }
    if (notification.link) {
      navigate(notification.link);
    }
  };

  const getFilteredNotifications = () => {
    let filtered = [...notifications];
    
    if (filter === 'unread') {
      filtered = filtered.filter(n => !n.read);
    } else if (filter === 'read') {
      filtered = filtered.filter(n => n.read);
    }
    
    if (selectedType !== 'all') {
      filtered = filtered.filter(n => n.type === selectedType);
    }
    
    return filtered.sort((a, b) => new Date(b.date) - new Date(a.date));
  };

  const getTypeLabel = (type) => {
    switch(type) {
      case 'invoice': return 'Facture';
      case 'payment': return 'Paiement';
      case 'stock': return 'Stock';
      case 'client': return 'Client';
      default: return 'Autre';
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
      return `Aujourd'hui à ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
    } else if (date.toDateString() === yesterday.toDateString()) {
      return `Hier à ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
    } else {
      return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    }
  };

  const filteredNotifications = getFilteredNotifications();
  const unreadCount = notifications.filter(n => !n.read).length;
  const typeCounts = {
    all: notifications.length,
    unread: unreadCount,
    read: notifications.filter(n => n.read).length,
    invoice: notifications.filter(n => n.type === 'invoice').length,
    payment: notifications.filter(n => n.type === 'payment').length,
    stock: notifications.filter(n => n.type === 'stock').length,
    client: notifications.filter(n => n.type === 'client').length
  };

  return (
    <div className="notifications-page">
      {message.text && (
        <Message type={message.type} message={message.text} onClose={() => setMessage({ type: '', text: '' })} />
      )}

      <div className="notifications-header">
        <div>
          <h1 className="notifications-title">Notifications</h1>
          <p className="notifications-subtitle">Gérez toutes vos notifications</p>
        </div>
        <div className="notifications-actions">
          {unreadCount > 0 && (
            <button className="btn-mark-all" onClick={markAllAsRead}>
              ✓ Tout marquer lu
            </button>
          )}
          {notifications.length > 0 && (
            <button className="btn-delete-all" onClick={deleteAllNotifications}>
              🗑️ Supprimer tout
            </button>
          )}
        </div>
      </div>

      <div className="notifications-layout">
        {/* Sidebar filtres */}
        <div className="notifications-sidebar">
          <div className="filter-section">
            <h3>Filtres</h3>
            <button 
              className={`filter-btn ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              Toutes <span className="count">{typeCounts.all}</span>
            </button>
            <button 
              className={`filter-btn ${filter === 'unread' ? 'active' : ''}`}
              onClick={() => setFilter('unread')}
            >
              Non lues <span className="count unread">{typeCounts.unread}</span>
            </button>
            <button 
              className={`filter-btn ${filter === 'read' ? 'active' : ''}`}
              onClick={() => setFilter('read')}
            >
              Lues <span className="count">{typeCounts.read}</span>
            </button>
          </div>

          <div className="filter-section">
            <h3>Catégories</h3>
            <button 
              className={`filter-btn ${selectedType === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedType('all')}
            >
              📌 Toutes <span className="count">{typeCounts.all}</span>
            </button>
            <button 
              className={`filter-btn ${selectedType === 'invoice' ? 'active' : ''}`}
              onClick={() => setSelectedType('invoice')}
            >
              📄 Factures <span className="count">{typeCounts.invoice}</span>
            </button>
            <button 
              className={`filter-btn ${selectedType === 'payment' ? 'active' : ''}`}
              onClick={() => setSelectedType('payment')}
            >
              💰 Paiements <span className="count">{typeCounts.payment}</span>
            </button>
            <button 
              className={`filter-btn ${selectedType === 'stock' ? 'active' : ''}`}
              onClick={() => setSelectedType('stock')}
            >
              📦 Stock <span className="count">{typeCounts.stock}</span>
            </button>
          </div>
        </div>

        {/* Liste des notifications */}
        <div className="notifications-list">
          {filteredNotifications.length === 0 ? (
            <div className="empty-notifications">
              <div className="empty-icon">🔔</div>
              <h3>Aucune notification</h3>
              <p>Vous n'avez aucune notification pour le moment</p>
            </div>
          ) : (
            filteredNotifications.map(notification => (
              <div 
                key={notification.id} 
                className={`notification-card ${!notification.read ? 'unread' : ''}`}
                onClick={() => handleNotificationClick(notification)}
              >
                <div className="notification-icon">{notification.icon}</div>
                <div className="notification-content">
                  <div className="notification-header">
                    <span className="notification-type">{getTypeLabel(notification.type)}</span>
                    <span className="notification-date">{formatDate(notification.date)}</span>
                  </div>
                  <h4 className="notification-title">{notification.title}</h4>
                  <p className="notification-message">{notification.message}</p>
                </div>
                <div className="notification-actions">
                  {!notification.read && <span className="unread-dot"></span>}
                  <button 
                    className="delete-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteNotification(notification.id);
                    }}
                    title="Supprimer"
                  >
                    ×
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default NotificationsPage;