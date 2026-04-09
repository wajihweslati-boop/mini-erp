// frontend/src/pages/companySelect/CompanySelect.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import LanguageSwitcher from '../../components/common/LanguageSwitcher';
import { useTranslation } from 'react-i18next';
import './CompanySelect.css';

const API_URL = 'http://localhost:5000/api';

const CompanySelect = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [companies, setCompanies] = useState([]);
  const [companyStats, setCompanyStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [newCompany, setNewCompany] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    ville: '',
    codePostal: '',
    pays: 'Tunisie'
  });
  const [errors, setErrors] = useState({});

  const showMessage = useCallback((type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  }, []);

  const loadStatsForCompanies = useCallback(async (companiesData) => {
    const stats = {};
    for (const company of companiesData) {
      try {
        const token = localStorage.getItem('token');
        const [clients, products, invoices] = await Promise.all([
          axios.get(`${API_URL}/clients?companyId=${company.id}`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get(`${API_URL}/products?companyId=${company.id}`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get(`${API_URL}/invoices?companyId=${company.id}`, {
            headers: { Authorization: `Bearer ${token}` }
          })
        ]);
        
        const paidInvoices = invoices.data.data.filter(inv => inv.status === 'paid');
        const totalRevenue = paidInvoices.reduce((sum, inv) => sum + inv.amount, 0);
        
        stats[company.id] = {
          clients: clients.data.data.length,
          products: products.data.data.length,
          invoices: invoices.data.data.length,
          revenue: totalRevenue
        };
      } catch (error) {
        console.error(`Erreur stats pour ${company.name}:`, error);
        stats[company.id] = { clients: 0, products: 0, invoices: 0, revenue: 0 };
      }
    }
    setCompanyStats(stats);
  }, []);

  const loadUserCompanies = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      // Vérifier que le token existe
      if (!token) {
        console.error('Token manquant');
        navigate('/login');
        return;
      }
      
      const response = await axios.get(`${API_URL}/users/companies`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const companiesData = response.data.data || [];
      setCompanies(companiesData);
      
      await loadStatsForCompanies(companiesData);
      
    } catch (error) {
      console.error('Erreur chargement entreprises:', error);
      if (error.response?.status === 401) {
        navigate('/login');
      }
      showMessage('error', t('error_loading', 'Erreur de chargement des entreprises'));
    } finally {
      setLoading(false);
    }
  }, [loadStatsForCompanies, navigate, showMessage, t]);

  useEffect(() => {
    loadUserCompanies();
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      setDarkMode(true);
      document.body.classList.add('dark-theme');
    }
  }, [loadUserCompanies]);

  const handleSelectCompany = (companyId) => {
    localStorage.setItem('currentCompany', companyId);
    showMessage('success', t('company_selected', 'Entreprise sélectionnée, redirection...'));
    setTimeout(() => navigate('/dashboard'), 1000);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setNewCompany(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!newCompany.name.trim()) newErrors.name = t('company_name_required', "Nom d'entreprise requis");
    if (!newCompany.email.trim()) {
      newErrors.email = t('email_required', 'Email requis');
    } else if (!/^\S+@\S+\.\S+$/.test(newCompany.email)) {
      newErrors.email = t('email_invalid', 'Email invalide');
    }
    if (!newCompany.phone.trim()) newErrors.phone = t('phone_required', 'Téléphone requis');
    if (!newCompany.ville.trim()) newErrors.ville = t('city_required', 'Ville requise');
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreateCompany = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      // Vérifier que le token existe
      if (!token) {
        showMessage('error', 'Vous devez être connecté');
        navigate('/login');
        return;
      }
      
      console.log('Token envoyé:', token); // Debug
      
      const response = await axios.post(
        `${API_URL}/companies`,
        newCompany,
        { 
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          } 
        }
      );
      
      console.log('Réponse création:', response.data); // Debug
      
      await loadUserCompanies();
      setShowCreateForm(false);
      setNewCompany({
        name: '', email: '', phone: '', address: '', 
        ville: '', codePostal: '', pays: 'Tunisie'
      });
      
      showMessage('success', t('company_created', 'Entreprise créée avec succès'));
    } catch (error) {
      console.error('Erreur création entreprise:', error);
      console.error('Détails erreur:', error.response?.data);
      
      if (error.response?.status === 401) {
        showMessage('error', 'Session expirée, veuillez vous reconnecter');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        showMessage('error', error.response?.data?.message || t('error_creating', 'Erreur de création'));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('currentCompany');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    if (!darkMode) {
      document.body.classList.add('dark-theme');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark-theme');
      localStorage.setItem('theme', 'light');
    }
  };

  const formatRevenue = (amount) => {
    return new Intl.NumberFormat('fr-FR', { 
      style: 'currency', 
      currency: 'EUR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  if (loading && companies.length === 0) {
    return <Spinner size="large" text={t('loading', 'Chargement...')} />;
  }

  return (
    <div className="company-select-container">
      <div className="company-select-box">
        {/* En-tête avec mode sombre */}
        <div className="select-header">
          <div className="header-top">
            <LanguageSwitcher />
            <button className="btn-dark-mode" onClick={toggleDarkMode}>
              {darkMode ? '☀️' : '🌙'}
            </button>
            <button className="logout-btn" onClick={handleLogout}>
              <span>🚪</span> {t('logout', 'Déconnexion')}
            </button>
          </div>
          
          <div className="logo-container">
            <span className="logo-icon">⚡</span>
          </div>
          <h1 className="select-title">{t('welcome', 'Bienvenue sur Mini ERP')}</h1>
          <p className="select-subtitle">
            {t('select_company_subtitle', 'Choisissez l\'entreprise avec laquelle vous voulez travailler')}
          </p>
        </div>

        {/* Messages */}
        {message.text && (
          <Message
            type={message.type}
            message={message.text}
            onClose={() => setMessage({ type: '', text: '' })}
          />
        )}

        {/* Liste des entreprises */}
        {companies.length > 0 ? (
          <div className="companies-list">
            <h2>{t('your_companies', 'Vos entreprises')}</h2>
            <div className="companies-grid">
              {companies.map(company => {
                const stats = companyStats[company.id] || { clients: 0, products: 0, invoices: 0, revenue: 0 };
                return (
                  <div
                    key={company.id}
                    className="company-card"
                    onClick={() => handleSelectCompany(company.id)}
                  >
                    <div className="company-header">
                      <div className="company-avatar">
                        {company.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="company-badge">
                        {stats.invoices > 0 ? 'Actif' : 'Nouveau'}
                      </div>
                    </div>
                    
                    <div className="company-body">
                      <h3>{company.name}</h3>
                      <p className="company-email">{company.email}</p>
                      <p className="company-phone">📞 {company.phone}</p>
                      <p className="company-location">
                        📍 {company.ville || 'Ville non spécifiée'}, {company.pays || 'Tunisie'}
                      </p>
                    </div>
                    
                    <div className="company-stats">
                      <div className="stat-item">
                        <span className="stat-icon">👥</span>
                        <div className="stat-info">
                          <span className="stat-value">{stats.clients}</span>
                          <span className="stat-label">{t('clients', 'Clients')}</span>
                        </div>
                      </div>
                      <div className="stat-item">
                        <span className="stat-icon">📦</span>
                        <div className="stat-info">
                          <span className="stat-value">{stats.products}</span>
                          <span className="stat-label">{t('products', 'Produits')}</span>
                        </div>
                      </div>
                      <div className="stat-item">
                        <span className="stat-icon">📄</span>
                        <div className="stat-info">
                          <span className="stat-value">{stats.invoices}</span>
                          <span className="stat-label">{t('invoices', 'Factures')}</span>
                        </div>
                      </div>
                      <div className="stat-item revenue">
                        <span className="stat-icon">💰</span>
                        <div className="stat-info">
                          <span className="stat-value">{formatRevenue(stats.revenue)}</span>
                          <span className="stat-label">{t('total_revenue', 'CA total')}</span>
                        </div>
                      </div>
                    </div>
                    
                    <button className="select-company-btn">
                      {t('select', 'Accéder')} <span>→</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="no-companies">
            <div className="no-companies-icon">🏢</div>
            <h3>{t('no_company', 'Aucune entreprise')}</h3>
            <p>{t('create_first_company', 'Créez votre première entreprise pour commencer !')}</p>
          </div>
        )}

        {/* Bouton création entreprise */}
        {!showCreateForm && (
          <button
            className="create-company-btn"
            onClick={() => setShowCreateForm(true)}
          >
            <span>➕</span> {t('create_company', 'Créer une nouvelle entreprise')}
          </button>
        )}

        {/* Formulaire de création */}
        {showCreateForm && (
          <div className="create-company-form">
            <div className="form-header">
              <h3>{t('create_company_title', 'Créer votre entreprise')}</h3>
              <button className="form-close" onClick={() => setShowCreateForm(false)}>×</button>
            </div>
            <form onSubmit={handleCreateCompany}>
              <div className="form-group">
                <label>{t('company_name', 'Nom de l\'entreprise')} *</label>
                <input
                  type="text"
                  name="name"
                  value={newCompany.name}
                  onChange={handleChange}
                  placeholder={t('company_name_placeholder', 'Ex: Tech Solutions')}
                  className={errors.name ? 'error' : ''}
                />
                {errors.name && <span className="error-text">{errors.name}</span>}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>{t('email', 'Email')} *</label>
                  <input
                    type="email"
                    name="email"
                    value={newCompany.email}
                    onChange={handleChange}
                    placeholder="contact@entreprise.com"
                    className={errors.email ? 'error' : ''}
                  />
                  {errors.email && <span className="error-text">{errors.email}</span>}
                </div>

                <div className="form-group">
                  <label>{t('phone', 'Téléphone')} *</label>
                  <input
                    type="tel"
                    name="phone"
                    value={newCompany.phone}
                    onChange={handleChange}
                    placeholder={t('phone_placeholder', '01 23 45 67 89')}
                    className={errors.phone ? 'error' : ''}
                  />
                  {errors.phone && <span className="error-text">{errors.phone}</span>}
                </div>
              </div>

              <div className="form-group">
                <label>{t('address', 'Adresse')}</label>
                <input
                  type="text"
                  name="address"
                  value={newCompany.address}
                  onChange={handleChange}
                  placeholder={t('address_placeholder', '123 Rue de Paris')}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>{t('city', 'Ville')} *</label>
                  <input
                    type="text"
                    name="ville"
                    value={newCompany.ville}
                    onChange={handleChange}
                    placeholder={t('city_placeholder', 'Paris')}
                    className={errors.ville ? 'error' : ''}
                  />
                  {errors.ville && <span className="error-text">{errors.ville}</span>}
                </div>

                <div className="form-group">
                  <label>{t('postal_code', 'Code Postal')}</label>
                  <input
                    type="text"
                    name="codePostal"
                    value={newCompany.codePostal}
                    onChange={handleChange}
                    placeholder="75001"
                  />
                </div>

                <div className="form-group">
                  <label>{t('country', 'Pays')}</label>
                  <input
                    type="text"
                    name="pays"
                    value={newCompany.pays}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="btn-cancel"
                  onClick={() => setShowCreateForm(false)}
                >
                  {t('cancel', 'Annuler')}
                </button>
                <button
                  type="submit"
                  className="btn-submit"
                  disabled={loading}
                >
                  {loading ? <Spinner size="small" text="" /> : t('create', 'Créer mon entreprise')}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default CompanySelect;