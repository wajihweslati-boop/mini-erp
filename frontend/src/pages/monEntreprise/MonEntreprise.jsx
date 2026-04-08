// frontend/src/pages/monEntreprise/MonEntreprise.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { companyService } from '../../services/companyService';
import { clientService } from '../../services/clientService';
import { productService } from '../../services/productService';
import { invoiceService } from '../../services/invoiceService';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Filler,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

import './MonEntreprise.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Filler,
  Title,
  Tooltip,
  Legend
);

const MonEntreprise = () => {
  const navigate = useNavigate();
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [stats, setStats] = useState({
    clients: 0,
    products: 0,
    invoices: 0,
    totalRevenue: 0,
    pendingInvoices: 0
  });
  const [recentActivities, setRecentActivities] = useState([]);

  useEffect(() => {
    loadMyCompany();
    loadCompanyStats();
    loadRecentActivities();
  }, []);

  const loadMyCompany = async () => {
    try {
      setLoading(true);
      const companyId = localStorage.getItem('currentCompany');
      const response = await companyService.getById(companyId);
      setCompany(response.data);
      setFormData(response.data);
    } catch (error) {
      showMessage('error', 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  const loadCompanyStats = async () => {
    try {
      const [clients, products, invoices] = await Promise.all([
        clientService.getAll(),
        productService.getAll(),
        invoiceService.getAll()
      ]);
      
      const paidInvoices = invoices.data.filter(inv => inv.status === 'paid');
      const totalRevenue = paidInvoices.reduce((sum, inv) => sum + inv.amount, 0);
      const pendingInvoices = invoices.data.filter(inv => inv.status === 'pending').length;
      
      setStats({
        clients: clients.data.length,
        products: products.data.length,
        invoices: invoices.data.length,
        totalRevenue,
        pendingInvoices
      });
    } catch (error) {
      console.error('Erreur chargement stats:', error);
    }
  };

  const loadRecentActivities = async () => {
    try {
      const [clients, invoices] = await Promise.all([
        clientService.getAll(),
        invoiceService.getAll()
      ]);
      
      const activities = [];
      
      clients.data.slice(0, 3).forEach(client => {
        activities.push({
          id: `client-${client.id}`,
          type: 'client',
          text: `Nouveau client : ${client.nom} ${client.prenom}`,
          time: new Date(client.createdAt).toLocaleDateString('fr-FR'),
          icon: '👤',
          link: '/clients'
        });
      });
      
      invoices.data.slice(0, 3).forEach(inv => {
        activities.push({
          id: `invoice-${inv.id}`,
          type: 'invoice',
          text: `Facture ${inv.invoice_number} créée`,
          time: new Date(inv.createdAt).toLocaleDateString('fr-FR'),
          icon: inv.status === 'paid' ? '✅' : '📄',
          link: '/invoices'
        });
      });
      
      activities.sort((a, b) => new Date(b.time) - new Date(a.time));
      setRecentActivities(activities.slice(0, 5));
    } catch (error) {
      console.error('Erreur chargement activités:', error);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const companyId = localStorage.getItem('currentCompany');
      await companyService.update(companyId, formData);
      setCompany(formData);
      setEditing(false);
      showMessage('success', 'Entreprise mise à jour avec succès');
    } catch (error) {
      showMessage('error', 'Erreur de mise à jour');
    } finally {
      setLoading(false);
    }
  };

  // Graphique d'activité
  const activityChartData = {
    labels: ['Clients', 'Produits', 'Factures'],
    datasets: [
      {
        label: 'Nombre',
        data: [stats.clients, stats.products, stats.invoices],
        backgroundColor: ['#4f46e5', '#10b981', '#f59e0b'],
        borderRadius: 8,
      }
    ]
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { font: { size: 11 } } },
      tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${ctx.raw}` } }
    },
    cutout: '65%'
  };

  if (loading) return <Spinner size="large" text="Chargement de votre entreprise..." />;

  return (
    <div className="mon-entreprise-container">
      {message.text && (
        <Message
          type={message.type}
          message={message.text}
          onClose={() => setMessage({ type: '', text: '' })}
        />
      )}

      {/* En-tête avec bannière */}
      <div className="company-banner">
        <div className="banner-overlay">
          <div className="company-logo-large">
            {company?.name?.charAt(0)?.toUpperCase()}
          </div>
          <div className="company-info-banner">
            <h1>{company?.name}</h1>
            <p className="company-meta">
              <span className="meta-badge">SIRET: {company?.siret || 'Non renseigné'}</span>
              <span className="meta-badge">Créé le {new Date(company?.createdAt).toLocaleDateString('fr-FR')}</span>
            </p>
          </div>
          {!editing && (
            <button className="btn-edit-banner" onClick={() => setEditing(true)}>
              <span className="btn-icon">✏️</span> Modifier
            </button>
          )}
        </div>
      </div>

      {/* Section des statistiques avec liens cliquables */}
      <div className="company-stats-grid">
        <Link to="/clients" className="stat-card stat-link">
          <div className="stat-icon clients">👥</div>
          <div className="stat-details">
            <span className="stat-value">{stats.clients}</span>
            <span className="stat-label">Clients</span>
            <span className="stat-action">Voir tous →</span>
          </div>
        </Link>
        
        <Link to="/products" className="stat-card stat-link">
          <div className="stat-icon products">📦</div>
          <div className="stat-details">
            <span className="stat-value">{stats.products}</span>
            <span className="stat-label">Produits</span>
            <span className="stat-action">Voir tous →</span>
          </div>
        </Link>
        
        <Link to="/invoices" className="stat-card stat-link">
          <div className="stat-icon invoices">📄</div>
          <div className="stat-details">
            <span className="stat-value">{stats.invoices}</span>
            <span className="stat-label">Factures</span>
            <span className="stat-action">Voir toutes →</span>
          </div>
        </Link>
        
        <Link to="/dashboard" className="stat-card stat-link">
          <div className="stat-icon revenue">💰</div>
          <div className="stat-details">
            <span className="stat-value">{stats.totalRevenue.toLocaleString()} €</span>
            <span className="stat-label">Chiffre d'affaires</span>
            <span className="stat-action">Voir détails →</span>
          </div>
        </Link>
      </div>

      {/* Section principale avec formulaire ou informations */}
      <div className="company-main-card">
        {!editing ? (
          <div className="company-info-display">
            <div className="info-section">
              <h3>
                <span className="section-icon">🏢</span>
                Informations générales
              </h3>
              <div className="info-grid">
                <div className="info-item">
                  <label>Nom de l'entreprise</label>
                  <p>{company?.name}</p>
                </div>
                <div className="info-item">
                  <label>Email</label>
                  <p>{company?.email}</p>
                </div>
                <div className="info-item">
                  <label>Téléphone</label>
                  <p>{company?.phone}</p>
                </div>
                <div className="info-item">
                  <label>SIRET</label>
                  <p>{company?.siret || '-'}</p>
                </div>
                <div className="info-item full-width">
                  <label>Adresse</label>
                  <p>{company?.address || '-'}</p>
                </div>
                <div className="info-item">
                  <label>Ville</label>
                  <p>{company?.ville || '-'}</p>
                </div>
                <div className="info-item">
                  <label>Code Postal</label>
                  <p>{company?.codePostal || '-'}</p>
                </div>
                <div className="info-item">
                  <label>Pays</label>
                  <p>{company?.pays || 'France'}</p>
                </div>
                <div className="info-item">
                  <label>Activité</label>
                  <p>{company?.activite || '-'}</p>
                </div>
              </div>
            </div>

            {/* Graphique d'activité */}
            <div className="stats-section">
              <h3>
                <span className="section-icon">📊</span>
                Répartition
              </h3>
              <div className="activity-chart">
                <Doughnut data={activityChartData} options={doughnutOptions} />
              </div>
              <div className="chart-links">
                <Link to="/clients" className="chart-link clients">
                  <span className="link-dot" style={{ background: '#4f46e5' }}></span>
                  Clients ({stats.clients})
                </Link>
                <Link to="/products" className="chart-link products">
                  <span className="link-dot" style={{ background: '#10b981' }}></span>
                  Produits ({stats.products})
                </Link>
                <Link to="/invoices" className="chart-link invoices">
                  <span className="link-dot" style={{ background: '#f59e0b' }}></span>
                  Factures ({stats.invoices})
                </Link>
              </div>
            </div>

            {/* Activités récentes */}
            <div className="activities-section">
              <h3>
                <span className="section-icon">🔄</span>
                Activités récentes
              </h3>
              <div className="activities-list">
                {recentActivities.length === 0 ? (
                  <p className="no-activities">Aucune activité récente</p>
                ) : (
                  recentActivities.map(activity => (
                    <Link 
                      key={activity.id} 
                      to={activity.link} 
                      className="activity-item"
                    >
                      <div className="activity-icon">{activity.icon}</div>
                      <div className="activity-content">
                        <p className="activity-text">{activity.text}</p>
                        <span className="activity-time">{activity.time}</span>
                      </div>
                      <div className="activity-arrow">→</div>
                    </Link>
                  ))
                )}
              </div>
              <div className="view-all-activities">
                <Link to="/dashboard" className="view-all-link">
                  Voir toutes les activités →
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="company-edit-form">
            <h3>
              <span className="section-icon">✏️</span>
              Modifier les informations
            </h3>
            
            <div className="form-grid">
              <div className="form-group">
                <label>Nom de l'entreprise *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name || ''}
                  onChange={handleChange}
                  required
                  placeholder="Nom de l'entreprise"
                />
              </div>
              <div className="form-group">
                <label>Email *</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email || ''}
                  onChange={handleChange}
                  required
                  placeholder="contact@entreprise.com"
                />
              </div>
              <div className="form-group">
                <label>Téléphone *</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone || ''}
                  onChange={handleChange}
                  required
                  placeholder="01 23 45 67 89"
                />
              </div>
              <div className="form-group">
                <label>SIRET</label>
                <input
                  type="text"
                  name="siret"
                  value={formData.siret || ''}
                  onChange={handleChange}
                  placeholder="123 456 789 01234"
                />
              </div>
              <div className="form-group full-width">
                <label>Adresse</label>
                <input
                  type="text"
                  name="address"
                  value={formData.address || ''}
                  onChange={handleChange}
                  placeholder="123 Rue de Paris"
                />
              </div>
              <div className="form-group">
                <label>Ville</label>
                <input
                  type="text"
                  name="ville"
                  value={formData.ville || ''}
                  onChange={handleChange}
                  placeholder="Paris"
                />
              </div>
              <div className="form-group">
                <label>Code Postal</label>
                <input
                  type="text"
                  name="codePostal"
                  value={formData.codePostal || ''}
                  onChange={handleChange}
                  placeholder="75001"
                />
              </div>
              <div className="form-group">
                <label>Pays</label>
                <input
                  type="text"
                  name="pays"
                  value={formData.pays || 'France'}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label>Activité</label>
                <input
                  type="text"
                  name="activite"
                  value={formData.activite || ''}
                  onChange={handleChange}
                  placeholder="Secteur d'activité"
                />
              </div>
            </div>

            <div className="form-actions">
              <button type="button" className="btn-cancel" onClick={() => setEditing(false)}>
                Annuler
              </button>
              <button type="submit" className="btn-submit">
                Enregistrer les modifications
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default MonEntreprise;