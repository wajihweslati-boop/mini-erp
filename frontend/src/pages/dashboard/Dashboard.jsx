import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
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
  Legend,
  RadialLinearScale
} from 'chart.js';
import { Bar, Doughnut, Line, Radar } from 'react-chartjs-2';
import {
  Wallet,
  Users,
  FileText,
  Star,
  TrendingUp,
  TrendingDown,
  Target,
  Trophy,
  PieChart,
  BarChart3,
  CheckCircle,
  ArrowUp,
  ArrowDown,
  AlertTriangle
} from 'lucide-react';
import { getDashboardData } from '../../services/dashboardService';
import { riskService } from '../../services/riskService';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import './Dashboard.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Filler,
  RadialLinearScale,
  Title,
  Tooltip,
  Legend
);

const Dashboard = () => {
  const [stats, setStats] = useState({
    products: 0,
    stockProducts: 0,
    salesProducts: 0,
    currentMonthEarnings: 0,
    currentMonthSales: 0,
    walletBalance: 0,
    totalEarning: 0,
    clients: 0,
    invoices: 0,
    pendingInvoices: 0,
    paidInvoices: 0,
    criticalRiskInvoices: 0,
    monthlyGrowth: 15.8,
    conversionRate: 68.5,
    customerSatisfaction: 4.2
  });
  
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [selectedPeriod, setSelectedPeriod] = useState('month');

  useEffect(() => {
    loadDashboardData();
  }, [selectedPeriod]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [dashboardResponse, riskResponse] = await Promise.all([
        getDashboardData(),
        riskService.getRiskStats().catch(() => null)
      ]);
      const data = dashboardResponse.data;
      const criticalRiskInvoices = Number(riskResponse?.data?.critical || 0);

      setStats((previous) => ({
        ...previous,
        ...data.stats,
        clients: data.stats.clients || 124,
        invoices: data.stats.invoices || 89,
        pendingInvoices: data.stats.pendingInvoices || 23,
        paidInvoices: data.stats.paidInvoices || 66,
        totalEarning: data.stats.totalRevenue || 53567.54,
        currentMonthEarnings: data.stats.currentMonthRevenue || 6468.96,
        criticalRiskInvoices
      }));
    } catch (error) {
      console.error('Erreur chargement dashboard:', error);
      showMessage('error', 'Erreur de chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  // Navy & Gold Theme Colors
  const chartColors = {
    navy600: '#2C5282',
    navy700: '#1A365D',
    navy400: '#4299E1',
    slate400: '#A0AEC0',
    gold500: '#D69E2E',
    gold400: '#ECC94B',
    success: '#2F855A',
    warning: '#C05621',
    danger: '#C53030',
  };

  // ========== GRAPHIQUE 1: Évolution du CA (Area Chart) ==========
  const revenueTrendData = {
    labels: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'],
    datasets: [
      {
        label: 'CA 2024',
        data: [12500, 15800, 18900, 22400, 19800, 26700, 31200, 34500, 38900, 41200, 45600, 48900],
        borderColor: chartColors.navy600,
        backgroundColor: 'rgba(44, 82, 130, 0.1)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: chartColors.navy600,
        pointBorderColor: 'white',
        pointBorderWidth: 2,
        pointRadius: 4,
      },
      {
        label: 'CA 2023',
        data: [10200, 12800, 15400, 18900, 16700, 22300, 25600, 28900, 31200, 34500, 37800, 41200],
        borderColor: chartColors.slate400,
        backgroundColor: 'rgba(160, 174, 192, 0.05)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: chartColors.slate400,
        pointBorderColor: 'white',
        pointBorderWidth: 2,
        pointRadius: 4,
      }
    ]
  };

  // ========== GRAPHIQUE 2: Performance mensuelle (Bar Chart) ==========
  const monthlyPerformanceData = {
    labels: ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'],
    datasets: [
      {
        label: 'Ventes',
        data: [12500, 18900, 22400, 19800],
        backgroundColor: chartColors.navy600,
        borderRadius: 8,
        barPercentage: 0.6,
      },
      {
        label: 'Objectif',
        data: [15000, 20000, 25000, 25000],
        backgroundColor: chartColors.gold500,
        borderRadius: 8,
        barPercentage: 0.6,
      }
    ]
  };

  // ========== GRAPHIQUE 3: Top produits (Bar Chart Horizontal) ==========
  const topProductsData = {
    labels: ['Ordinateur Portable', 'Souris Sans Fil', 'Clavier Mécanique', 'Écran 24"', 'Tablette'],
    datasets: [
      {
        label: 'Ventes (unités)',
        data: [145, 320, 278, 132, 98],
        backgroundColor: chartColors.gold500,
        borderRadius: 8,
      }
    ]
  };

  // ========== GRAPHIQUE 4: Répartition des clients (Doughnut) ==========
  const clientDistributionData = {
    labels: ['Nouveaux (30%)', 'Fidèles (45%)', 'VIP (25%)'],
    datasets: [
      {
        data: [30, 45, 25],
        backgroundColor: [chartColors.navy600, chartColors.success, chartColors.gold500],
        borderWidth: 0,
        hoverOffset: 10,
      }
    ]
  };

  // ========== GRAPHIQUE 5: Statut des factures (Doughnut) ==========
  const invoiceStatusData = {
    labels: ['Payées', 'En attente', 'En retard'],
    datasets: [
      {
        data: [stats.paidInvoices || 66, stats.pendingInvoices || 23, 8],
        backgroundColor: [chartColors.success, chartColors.warning, chartColors.danger],
        borderWidth: 0,
      }
    ]
  };

  // ========== GRAPHIQUE 6: Performance par catégorie (Radar) ==========
  const categoryPerformanceData = {
    labels: ['Ventes', 'Service Client', 'Qualité', 'Livraison', 'Support'],
    datasets: [
      {
        label: 'Performance 2024',
        data: [85, 78, 92, 88, 82],
        borderColor: chartColors.navy600,
        backgroundColor: 'rgba(44, 82, 130, 0.2)',
        pointBackgroundColor: chartColors.navy600,
        pointBorderColor: 'white',
        pointRadius: 5,
      },
      {
        label: 'Objectif',
        data: [90, 85, 95, 90, 85],
        borderColor: chartColors.gold500,
        backgroundColor: 'rgba(214, 158, 46, 0.1)',
        pointBackgroundColor: chartColors.gold500,
        pointRadius: 4,
      }
    ]
  };

  // ========== OPTIONS ==========
  const lineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top', labels: { font: { size: 11 } } },
      tooltip: { mode: 'index', intersect: false, callbacks: { label: (ctx) => `${ctx.dataset.label}: ${ctx.raw.toLocaleString()} €` } }
    },
    scales: {
      y: { beginAtZero: true, grid: { color: '#e2e8f0' }, ticks: { callback: (value) => value.toLocaleString() + ' €' } },
      x: { grid: { display: false } }
    }
  };

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'top', labels: { font: { size: 11 } } } },
    scales: {
      y: { beginAtZero: true, grid: { color: '#e2e8f0' }, ticks: { callback: (value) => value.toLocaleString() + ' €' } },
      x: { grid: { display: false } }
    }
  };

  const barHorizontalOptions = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: 'y',
    plugins: { legend: { position: 'top' } },
    scales: {
      x: { beginAtZero: true, grid: { color: '#e2e8f0' } },
      y: { grid: { display: false } }
    }
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { font: { size: 10 } } },
      tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${ctx.raw}%` } }
    },
    cutout: '65%'
  };

  const radarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom', labels: { font: { size: 10 } } } },
    scales: {
      r: {
        beginAtZero: true,
        max: 100,
        ticks: { stepSize: 20, backdropColor: 'transparent' },
        grid: { color: '#e2e8f0' },
        pointLabels: { font: { size: 10 } }
      }
    }
  };

  if (loading) return <Spinner size="large" text="Chargement du tableau de bord..." />;

  return (
    <div className="dashboard-executive">
      {message.text && (
        <Message type={message.type} message={message.text} onClose={() => setMessage({ type: '', text: '' })} />
      )}

      {/* En-tête avec sélecteur de période */}
      <div className="executive-header">
        <div>
          <h1 className="executive-title">Tableau de bord exécutif</h1>
          <p className="executive-subtitle">Vue d'ensemble de la performance de l'entreprise</p>
        </div>
        <div className="period-selector">
          <button className={selectedPeriod === 'week' ? 'active' : ''} onClick={() => setSelectedPeriod('week')}>
            Semaine
          </button>
          <button className={selectedPeriod === 'month' ? 'active' : ''} onClick={() => setSelectedPeriod('month')}>
            Mois
          </button>
          <button className={selectedPeriod === 'year' ? 'active' : ''} onClick={() => setSelectedPeriod('year')}>
            Année
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid-executive">
        <div className="kpi-card-executive">
          <div className="kpi-icon revenue">
            <Wallet size={28} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Chiffre d'affaires</span>
            <span className="kpi-value">{stats.currentMonthEarnings.toLocaleString()} €</span>
            <span className="kpi-trend positive">
              <TrendingUp size={14} />
              +{stats.monthlyGrowth}% vs mois dernier
            </span>
          </div>
        </div>

        <div className="kpi-card-executive">
          <div className="kpi-icon clients">
            <Users size={28} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Clients actifs</span>
            <span className="kpi-value">{stats.clients}</span>
            <span className="kpi-trend positive">
              <ArrowUp size={14} />
              +12 nouveaux ce mois
            </span>
          </div>
        </div>

        <div className="kpi-card-executive">
          <div className="kpi-icon invoices">
            <FileText size={28} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Factures émises</span>
            <span className="kpi-value">{stats.invoices}</span>
            <span className="kpi-trend neutral">
              <CheckCircle size={14} />
              {stats.paidInvoices} payées
            </span>
          </div>
        </div>

        <div className="kpi-card-executive">
          <div className="kpi-icon satisfaction">
            <Star size={28} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Satisfaction client</span>
            <span className="kpi-value">{stats.customerSatisfaction}/5</span>
            <span className="kpi-trend positive">
              <TrendingUp size={14} />
              +0.3
            </span>
          </div>
        </div>
      </div>

      <div className="risk-widget-card">
        <div className="risk-widget-card__content">
          <div className="risk-widget-card__icon">
            <AlertTriangle size={24} />
          </div>
          <div className="risk-widget-card__text">
            <span className="risk-widget-card__label">Factures critiques</span>
            <span className="risk-widget-card__value">{stats.criticalRiskInvoices}</span>
            <span className="risk-widget-card__hint">Niveau critical (action immédiate)</span>
          </div>
        </div>
        <Link to="/risk" className="risk-widget-card__link">
          Ouvrir la gestion des risques
        </Link>
      </div>

      {/* Graphiques principaux */}
      <div className="executive-grid">
        {/* Évolution du CA */}
        <div className="chart-card-executive large">
          <div className="chart-header">
            <h3>
              <TrendingUp size={20} className="chart-icon" />
              Évolution du chiffre d'affaires
            </h3>
            <div className="legend">
              <span><span className="legend-dot navy"></span> 2024</span>
              <span><span className="legend-dot slate"></span> 2023</span>
            </div>
          </div>
          <div className="chart-container" style={{ height: '320px' }}>
            <Line data={revenueTrendData} options={lineOptions} />
          </div>
        </div>

        {/* Performance mensuelle vs objectif */}
        <div className="chart-card-executive">
          <div className="chart-header">
            <h3>
              <Target size={20} className="chart-icon" />
              Performance mensuelle
            </h3>
          </div>
          <div className="chart-container" style={{ height: '280px' }}>
            <Bar data={monthlyPerformanceData} options={barOptions} />
          </div>
        </div>

        {/* Top produits */}
        <div className="chart-card-executive">
          <div className="chart-header">
            <h3>
              <Trophy size={20} className="chart-icon" />
              Top produits
            </h3>
          </div>
          <div className="chart-container" style={{ height: '280px' }}>
            <Bar data={topProductsData} options={barHorizontalOptions} />
          </div>
        </div>

        {/* Répartition clients */}
        <div className="chart-card-executive">
          <div className="chart-header">
            <h3>
              <PieChart size={20} className="chart-icon" />
              Répartition des clients
            </h3>
          </div>
          <div className="chart-container" style={{ height: '220px' }}>
            <Doughnut data={clientDistributionData} options={doughnutOptions} />
          </div>
          <div className="chart-footer">
            <span className="stat-note">Total: {stats.clients} clients</span>
          </div>
        </div>

        {/* Statut des factures */}
        <div className="chart-card-executive">
          <div className="chart-header">
            <h3>
              <FileText size={20} className="chart-icon" />
              Statut des factures
            </h3>
          </div>
          <div className="chart-container" style={{ height: '220px' }}>
            <Doughnut data={invoiceStatusData} options={doughnutOptions} />
          </div>
        </div>

        {/* Performance par catégorie */}
        <div className="chart-card-executive">
          <div className="chart-header">
            <h3>
              <BarChart3 size={20} className="chart-icon" />
              Performance par catégorie
            </h3>
          </div>
          <div className="chart-container" style={{ height: '260px' }}>
            <Radar data={categoryPerformanceData} options={radarOptions} />
          </div>
        </div>
      </div>

      {/* Section des indicateurs supplémentaires */}
      <div className="indicators-section">
        <div className="indicator-card">
          <div className="indicator-icon">
            <PieChart size={22} />
          </div>
          <div className="indicator-content">
            <span className="indicator-label">Taux de conversion</span>
            <span className="indicator-value">{stats.conversionRate}%</span>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${stats.conversionRate}%` }}></div>
            </div>
          </div>
        </div>

        <div className="indicator-card">
          <div className="indicator-icon">
            <Wallet size={22} />
          </div>
          <div className="indicator-content">
            <span className="indicator-label">Panier moyen</span>
            <span className="indicator-value">{(stats.currentMonthEarnings / stats.currentMonthSales).toFixed(2)} €</span>
          </div>
        </div>

        <div className="indicator-card">
          <div className="indicator-icon">
            <TrendingUp size={22} />
          </div>
          <div className="indicator-content">
            <span className="indicator-label">Croissance annuelle</span>
            <span className="indicator-value">+{stats.monthlyGrowth}%</span>
          </div>
        </div>

        <div className="indicator-card">
          <div className="indicator-icon">
            <CheckCircle size={22} />
          </div>
          <div className="indicator-content">
            <span className="indicator-label">Taux de recouvrement</span>
            <span className="indicator-value">{Math.round((stats.paidInvoices / stats.invoices) * 100)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
