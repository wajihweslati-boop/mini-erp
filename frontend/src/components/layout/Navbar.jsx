// frontend/src/components/layout/Navbar.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import LanguageSwitcher from '../common/LanguageSwitcher';
import { 
  Menu, 
  Search, 
  X, 
  Sun, 
  Moon, 
  Bell, 
  User, 
  Settings, 
  LogOut,
  ChevronDown,
  FileText,
  DollarSign,
  AlertTriangle,
  Package
} from 'lucide-react';
import './Layout.css';

const Navbar = ({ toggleSidebar }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { darkMode, toggleDarkMode } = useTheme();
  
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [allData, setAllData] = useState({ clients: [], products: [], invoices: [] });

  const [notifications, setNotifications] = useState([
    { 
      id: 1, 
      type: 'invoice', 
      title: 'Nouvelle facture créée', 
      message: 'Facture FACT-2026-001 créée avec succès',
      time: '5 min', 
      read: false, 
      icon: FileText,
      link: '/invoices'
    },
    { 
      id: 2, 
      type: 'payment', 
      title: 'Paiement reçu', 
      message: 'Paiement de 1 250 € reçu de Tech Solutions',
      time: '1 heure', 
      read: false, 
      icon: DollarSign,
      link: '/invoices'
    },
    { 
      id: 3, 
      type: 'stock', 
      title: 'Stock faible', 
      message: 'Souris Sans Fil : 5 unités restantes',
      time: '2 heures', 
      read: true, 
      icon: AlertTriangle,
      link: '/products'
    },
    { 
      id: 4, 
      type: 'client', 
      title: 'Nouveau client', 
      message: 'Dupont Jean vient de s\'inscrire',
      time: '3 heures', 
      read: true, 
      icon: User,
      link: '/clients'
    }
  ]);

  const unreadCount = notifications.filter(n => !n.read).length;

  // Charger les données pour la recherche
  useEffect(() => {
    const loadData = async () => {
      try {
        // Simuler le chargement des données (à remplacer par vos appels API)
        const mockData = {
          clients: [
            { id: 1, name: 'Jean Dupont', email: 'jean@email.com', type: 'client', path: '/clients' },
            { id: 2, name: 'Sophie Martin', email: 'sophie@email.com', type: 'client', path: '/clients' },
            { id: 3, name: 'Pierre Bernard', email: 'pierre@email.com', type: 'client', path: '/clients' }
          ],
          products: [
            { id: 1, name: 'Ordinateur Portable', reference: 'PC-001', price: '899€', type: 'product', path: '/products' },
            { id: 2, name: 'Souris Sans Fil', reference: 'MOU-001', price: '29€', type: 'product', path: '/products' },
            { id: 3, name: 'Clavier Mécanique', reference: 'KEY-001', price: '79€', type: 'product', path: '/products' }
          ],
          invoices: [
            { id: 1, number: 'FACT-2026-001', amount: '1250€', client: 'Tech Solutions', type: 'invoice', path: '/invoices' },
            { id: 2, number: 'FACT-2026-002', amount: '3450€', client: 'Green Energy', type: 'invoice', path: '/invoices' },
            { id: 3, number: 'FACT-2026-003', amount: '890€', client: 'Digital Agency', type: 'invoice', path: '/invoices' }
          ]
        };
        setAllData(mockData);
      } catch (error) {
        console.error('Erreur chargement données:', error);
      }
    };
    loadData();
  }, []);

  // Recherche en temps réel
  useEffect(() => {
    if (searchQuery.length < 2) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    const query = searchQuery.toLowerCase();
    const results = [];

    // Recherche dans les clients
    allData.clients.forEach(client => {
      if (client.name.toLowerCase().includes(query) || client.email.toLowerCase().includes(query)) {
        results.push({
          id: client.id,
          title: client.name,
          subtitle: client.email,
          type: 'client',
          icon: User,
          path: '/clients',
          highlight: query
        });
      }
    });

    // Recherche dans les produits
    allData.products.forEach(product => {
      if (product.name.toLowerCase().includes(query) || product.reference.toLowerCase().includes(query)) {
        results.push({
          id: product.id,
          title: product.name,
          subtitle: `${product.reference} - ${product.price}`,
          type: 'product',
          icon: Package,
          path: '/products',
          highlight: query
        });
      }
    });

    // Recherche dans les factures
    allData.invoices.forEach(invoice => {
      if (invoice.number.toLowerCase().includes(query) || invoice.client.toLowerCase().includes(query)) {
        results.push({
          id: invoice.id,
          title: invoice.number,
          subtitle: `${invoice.client} - ${invoice.amount}`,
          type: 'invoice',
          icon: FileText,
          path: '/invoices',
          highlight: query
        });
      }
    });

    setSearchResults(results.slice(0, 8));
    setShowSearchResults(results.length > 0);
  }, [searchQuery, allData]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleResultClick = (result) => {
    setSearchQuery('');
    setShowSearchResults(false);
    navigate(result.path);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
      setSearchQuery('');
      setShowSearchResults(false);
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDate = (date) => {
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const markAllAsRead = () => {
    setNotifications(prev =>
      prev.map(notif => ({ ...notif, read: true }))
    );
  };

  const markAsRead = (id) => {
    setNotifications(prev =>
      prev.map(notif =>
        notif.id === id ? { ...notif, read: true } : notif
      )
    );
  };

  const handleNotificationClick = (notification) => {
    markAsRead(notification.id);
    setShowNotifications(false);
    navigate(notification.link);
  };

  const goToNotificationsPage = () => {
    setShowNotifications(false);
    navigate('/notifications');
  };

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <button className="menu-toggle" onClick={toggleSidebar} aria-label="Toggle menu">
          <Menu size={20} />
        </button>
        <div className="page-title">
          <span className="welcome-text">{t('welcome', 'Bon retour,')}</span>
          <span className="user-name">{user?.name?.split(' ')[0] || t('user', 'Utilisateur')}</span>
        </div>
      </div>

      <div className="navbar-right">
        {/* Date et heure */}
        <div className="datetime">
          <span className="date">{formatDate(currentTime)}</span>
          <span className="time">{formatTime(currentTime)}</span>
        </div>

        {/* Recherche simple */}
        <div className="navbar-search-container">
          <form onSubmit={handleSearchSubmit} className="navbar-search-form">
            <div className="navbar-search-wrapper">
              <span className="navbar-search-icon">
                <Search size={16} />
              </span>
              <input
                type="text"
                placeholder="Rechercher clients, produits, factures..."
                value={searchQuery}
                onChange={handleSearchChange}
                onFocus={() => searchQuery.length >= 2 && setShowSearchResults(true)}
                className="navbar-search-input"
              />
              {searchQuery && (
                <button 
                  type="button" 
                  className="navbar-search-clear" 
                  onClick={() => {
                    setSearchQuery('');
                    setShowSearchResults(false);
                  }}
                  aria-label="Clear search"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </form>
          
          {/* Résultats de recherche */}
          {showSearchResults && searchResults.length > 0 && (
            <div className="navbar-search-results-dropdown">
              <div className="navbar-search-results-header">
                <span>Résultats trouvés ({searchResults.length})</span>
              </div>
              {searchResults.map((result, index) => {
                const IconComponent = result.icon;
                return (
                  <div
                    key={`${result.type}-${result.id}`}
                    className="navbar-search-result-item"
                    onClick={() => handleResultClick(result)}
                  >
                    <div className="navbar-search-result-icon">
                      <IconComponent size={18} />
                    </div>
                    <div className="navbar-search-result-content">
                      <div className="navbar-search-result-title">{result.title}</div>
                      <div className="navbar-search-result-subtitle">{result.subtitle}</div>
                    </div>
                    <div className="navbar-search-result-type">{result.type === 'client' ? 'Client' : result.type === 'product' ? 'Produit' : 'Facture'}</div>
                  </div>
                );
              })}
              <div className="navbar-search-results-footer">
                <button onClick={() => navigate(`/search?q=${encodeURIComponent(searchQuery)}`)}>
                  Voir tous les résultats →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Language Switcher */}
        <LanguageSwitcher />

        {/* Bouton Mode Sombre/Clair */}
        <button className="theme-toggle" onClick={toggleDarkMode} title={darkMode ? t('light_mode', 'Mode clair') : t('dark_mode', 'Mode sombre')}>
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Notifications */}
        <div className="notifications-dropdown">
          <button 
            className="notification-btn"
            onClick={() => setShowNotifications(!showNotifications)}
            title={t('notifications', 'Notifications')}
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="notification-badge">{unreadCount}</span>
            )}
          </button>
          
          {showNotifications && (
            <div className="notification-menu">
              <div className="notification-header">
                <h4>{t('notifications', 'Notifications')}</h4>
                {unreadCount > 0 && (
                  <button className="mark-read" onClick={markAllAsRead}>
                    {t('mark_all_read', 'Tout marquer lu')}
                  </button>
                )}
              </div>
              
              <div className="notification-list">
                {notifications.length === 0 ? (
                  <div className="notification-empty">
                    <Bell size={24} />
                    <p>{t('no_notifications', 'Aucune notification')}</p>
                  </div>
                ) : (
                  notifications.map(notif => {
                    const NotifIcon = notif.icon;
                    return (
                      <div 
                        key={notif.id} 
                        className={`notification-item ${!notif.read ? 'unread' : ''}`}
                        onClick={() => handleNotificationClick(notif)}
                      >
                        <div className="notification-icon">
                          <NotifIcon size={18} />
                        </div>
                        <div className="notification-content">
                          <p className="notification-title">{notif.title}</p>
                          <p className="notification-text">{notif.message}</p>
                          <span className="notification-time">{t('time_ago', 'Il y a')} {notif.time}</span>
                        </div>
                        {!notif.read && <div className="notification-dot"></div>}
                      </div>
                    );
                  })
                )}
              </div>
              
              <div className="notification-footer">
                <button className="view-all-btn" onClick={goToNotificationsPage}>
                  {t('view_all', 'Voir toutes les notifications')}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Menu utilisateur */}
        <div className="user-dropdown">
          <button 
            className="user-btn"
            onClick={() => setShowUserMenu(!showUserMenu)}
          >
            <div className="user-avatar-small">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <span className="user-name-small">{user?.name?.split(' ')[0] || t('user', 'User')}</span>
            <ChevronDown size={14} className="dropdown-arrow" />
          </button>

          {showUserMenu && (
            <div className="user-menu">
              <Link to="/profile" className="user-menu-item">
                <User size={16} /> {t('profile', 'Mon profil')}
              </Link>
              <Link to="/settings" className="user-menu-item">
                <Settings size={16} /> {t('settings', 'Paramètres')}
              </Link>
              <Link to="/notifications" className="user-menu-item">
                <Bell size={16} /> {t('notifications', 'Notifications')}
                {unreadCount > 0 && <span className="menu-badge">{unreadCount}</span>}
              </Link>
              <hr className="menu-divider" />
              <button className="user-menu-item logout">
                <LogOut size={16} /> {t('logout', 'Déconnexion')}
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;