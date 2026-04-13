import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import {
  AlertTriangle,
  ShieldAlert,
  RefreshCw,
  Ban,
  FileClock,
  CircleOff
} from 'lucide-react';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import Spinner from '../../components/common/Spinner';
import Message from '../../components/common/Message';
import { riskService } from '../../services/riskService';
import './RiskDashboard.css';

ChartJS.register(ArcElement, Tooltip, Legend);

const RISK_LEVELS = ['low', 'medium', 'high', 'critical'];
const RISK_LABELS = {
  low: 'Faible',
  medium: 'Moyen',
  high: 'Élevé',
  critical: 'Critique'
};
const RISK_BADGES = {
  low: 'success',
  medium: 'warning',
  high: 'danger',
  critical: 'danger'
};

const formatCurrency = (value) => {
  const amount = Number(value || 0);
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2
  }).format(amount);
};

const formatDate = (value) => {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('fr-FR');
};

const RiskDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [blockingId, setBlockingId] = useState(null);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [levelFilter, setLevelFilter] = useState('all');
  const [overdueInvoices, setOverdueInvoices] = useState([]);
  const [riskStats, setRiskStats] = useState({
    total_overdue: 0,
    low: 0,
    medium: 0,
    high: 0,
    critical: 0
  });

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3500);
  };

  const loadRiskData = async ({ silent = false } = {}) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const [statsResponse, invoicesResponse] = await Promise.all([
        riskService.getRiskStats(),
        riskService.getOverdueWithRisk()
      ]);

      setRiskStats(statsResponse.data || {});
      setOverdueInvoices(invoicesResponse.data || []);
    } catch (error) {
      console.error('Erreur chargement risques:', error);
      showMessage('error', 'Impossible de charger le dashboard des risques');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadRiskData();
  }, []);

  const filteredInvoices = useMemo(() => {
    if (levelFilter === 'all') return overdueInvoices;
    return overdueInvoices.filter((invoice) => (invoice.risk_level || 'low') === levelFilter);
  }, [overdueInvoices, levelFilter]);

  const chartData = useMemo(() => ({
    labels: ['Faible', 'Moyen', 'Élevé', 'Critique'],
    datasets: [{
      data: [
        Number(riskStats.low || 0),
        Number(riskStats.medium || 0),
        Number(riskStats.high || 0),
        Number(riskStats.critical || 0)
      ],
      backgroundColor: ['#10b981', '#f59e0b', '#ef4444', '#7f1d1d'],
      borderWidth: 0
    }]
  }), [riskStats]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: '#475569' }
      }
    },
    cutout: '62%'
  };

  const handleBlockQuote = async (invoice) => {
    if (!window.confirm(`Bloquer les devis pour ${invoice.nom} ${invoice.prenom} ?`)) {
      return;
    }

    try {
      setBlockingId(invoice.id);
      const response = await riskService.blockQuote(invoice.id);
      showMessage('success', response.message || 'Client bloqué pour les nouveaux devis');
      await loadRiskData({ silent: true });
    } catch (error) {
      const apiMessage = error.response?.data?.message;
      showMessage('error', apiMessage || 'Erreur lors du blocage des devis');
    } finally {
      setBlockingId(null);
    }
  };

  if (loading) {
    return <Spinner size="large" text="Chargement du dashboard risque..." />;
  }

  return (
    <div className="risk-dashboard-page">
      {message.text && (
        <Message
          type={message.type}
          message={message.text}
          onClose={() => setMessage({ type: '', text: '' })}
        />
      )}

      <header className="risk-header">
        <div className="risk-header__title-wrap">
          <div className="risk-header__icon">
            <ShieldAlert size={26} />
          </div>
          <div>
            <h1 className="risk-header__title">Gestion des risques factures</h1>
            <p className="risk-header__subtitle">
              Détection automatique des retards et priorisation des actions de recouvrement
            </p>
          </div>
        </div>

        <div className="risk-header__actions">
          <Button
            variant="ghost"
            leftIcon={<RefreshCw className={refreshing ? 'spinning' : ''} />}
            onClick={() => loadRiskData({ silent: true })}
            disabled={refreshing}
          >
            Actualiser
          </Button>
          <Button variant="primary" to="/invoices">
            Retour aux factures
          </Button>
        </div>
      </header>

      <section className="risk-summary-grid">
        <Card className="risk-summary-card">
          <Card.Body>
            <span className="risk-summary-card__label">Factures en retard</span>
            <span className="risk-summary-card__value">{Number(riskStats.total_overdue || 0)}</span>
          </Card.Body>
        </Card>
        <Card className="risk-summary-card risk-summary-card--high">
          <Card.Body>
            <span className="risk-summary-card__label">Risque élevé</span>
            <span className="risk-summary-card__value">{Number(riskStats.high || 0)}</span>
          </Card.Body>
        </Card>
        <Card className="risk-summary-card risk-summary-card--critical">
          <Card.Body>
            <span className="risk-summary-card__label">Risque critique</span>
            <span className="risk-summary-card__value">{Number(riskStats.critical || 0)}</span>
          </Card.Body>
        </Card>
        <Card className="risk-summary-card">
          <Card.Body>
            <span className="risk-summary-card__label">Action immédiate</span>
            <span className="risk-summary-card__value--text">Blocage devis + suivi manager</span>
          </Card.Body>
        </Card>
      </section>

      <section className="risk-controls">
        <div className="risk-filter-tabs">
          <button
            type="button"
            className={`risk-filter-tab ${levelFilter === 'all' ? 'active' : ''}`}
            onClick={() => setLevelFilter('all')}
          >
            Tous <span>{overdueInvoices.length}</span>
          </button>
          {RISK_LEVELS.map((level) => (
            <button
              key={level}
              type="button"
              className={`risk-filter-tab ${levelFilter === level ? 'active' : ''} risk-filter-tab--${level}`}
              onClick={() => setLevelFilter(level)}
            >
              {RISK_LABELS[level]} <span>{Number(riskStats[level] || 0)}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="risk-layout">
        <Card className="risk-chart-card">
          <Card.Header title="Répartition des niveaux de risque" />
          <Card.Body>
            <div className="risk-chart-container">
              <Doughnut data={chartData} options={chartOptions} />
            </div>
          </Card.Body>
        </Card>

        <Card className="risk-table-card">
          <Card.Header
            title="Factures en retard"
            subtitle={`${filteredInvoices.length} résultat(s)`}
          />
          <Card.Body className="risk-table-body">
            {filteredInvoices.length === 0 ? (
              <div className="risk-empty">
                <CircleOff size={28} />
                <p>Aucune facture pour ce filtre.</p>
              </div>
            ) : (
              <div className="risk-table-wrapper">
                <table className="risk-table">
                  <thead>
                    <tr>
                      <th>Facture</th>
                      <th>Client</th>
                      <th>Échéance</th>
                      <th>Retard</th>
                      <th>Montant</th>
                      <th>Score</th>
                      <th>Niveau</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredInvoices.map((invoice) => {
                      const normalizedLevel = invoice.risk_level || 'low';
                      return (
                        <tr key={invoice.id}>
                          <td>{invoice.invoice_number}</td>
                          <td>{`${invoice.nom || ''} ${invoice.prenom || ''}`.trim()}</td>
                          <td>{formatDate(invoice.due_date)}</td>
                          <td>
                            <span className="risk-days-overdue">
                              <FileClock size={14} />
                              {Number(invoice.days_overdue || 0)} jours
                            </span>
                          </td>
                          <td>{formatCurrency(invoice.amount)}</td>
                          <td>
                            <strong>{Number(invoice.risk_score || 0)}/100</strong>
                          </td>
                          <td>
                            <Badge
                              variant={RISK_BADGES[normalizedLevel] || 'default'}
                              className={`risk-badge risk-badge--${normalizedLevel}`}
                              dot
                            >
                              {RISK_LABELS[normalizedLevel] || normalizedLevel}
                            </Badge>
                          </td>
                          <td>
                            <div className="risk-actions">
                              {normalizedLevel === 'critical' ? (
                                invoice.quote_blocked ? (
                                  <Badge variant="warning" icon={Ban}>
                                    Devis bloqués
                                  </Badge>
                                ) : (
                                  <Button
                                    size="sm"
                                    variant="danger"
                                    leftIcon={<AlertTriangle />}
                                    onClick={() => handleBlockQuote(invoice)}
                                    loading={blockingId === invoice.id}
                                  >
                                    Bloquer les devis
                                  </Button>
                                )
                              ) : (
                                <span className="risk-recommendation">{invoice.recommended_action}</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card.Body>
          <Card.Footer align="left">
            <Link className="risk-audit-link" to="/notifications">
              Voir les notifications manager
            </Link>
          </Card.Footer>
        </Card>
      </section>
    </div>
  );
};

export default RiskDashboard;
