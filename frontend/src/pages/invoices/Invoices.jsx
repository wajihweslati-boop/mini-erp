import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { invoiceService } from '../../services/invoiceService';
import { pdfService } from '../../services/pdfService';
import { importService } from '../../services/importService';
import { exportToExcel } from '../../services/exportService';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { SearchInput, Select } from '../../components/ui/Input';
import {
  FileText,
  FilePlus,
  Search,
  Eye,
  Download,
  Mail,
  Printer,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  FileEdit,
  Building2,
  Trash2,
  Upload,
  FileSpreadsheet,
  CreditCard,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  TrendingUp,
  Wallet,
  Calendar,
  Loader2,
  X
} from 'lucide-react';
import './Invoices.css';

const Invoices = () => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [exportingId, setExportingId] = useState(null);
  const [sendingId, setSendingId] = useState(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [sortField, setSortField] = useState('invoice_date');
  const [sortOrder, setSortOrder] = useState('desc');
  const [showConfirm, setShowConfirm] = useState(false);
  const [invoiceToDelete, setInvoiceToDelete] = useState(null);

  useEffect(() => {
    loadInvoices();
  }, []);

  const loadInvoices = async () => {
    try {
      setLoading(true);
      const response = await invoiceService.getAll();
      setInvoices(response.data);
    } catch (error) {
      console.error('Erreur chargement factures:', error);
      showMessage('error', 'Erreur de chargement des factures');
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  // ========== SUMMARY STATISTICS ==========
  const stats = useMemo(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    const total = invoices.reduce((sum, inv) => sum + (parseFloat(inv.amount) || 0), 0);
    const pending = invoices
      .filter(inv => inv.status === 'pending')
      .reduce((sum, inv) => sum + (parseFloat(inv.amount) || 0), 0);
    const paidThisMonth = invoices
      .filter(inv => {
        if (inv.status !== 'paid') return false;
        const invDate = new Date(inv.invoice_date);
        return invDate >= startOfMonth;
      })
      .reduce((sum, inv) => sum + (parseFloat(inv.amount) || 0), 0);
    const overdueCount = invoices.filter(inv => {
      if (inv.status !== 'pending') return false;
      const dueDate = new Date(inv.due_date || inv.invoice_date);
      return dueDate < now;
    }).length;

    return { total, pending, paidThisMonth, overdueCount };
  }, [invoices]);

  // ========== IMPORT EXCEL ==========
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImporting(true);
    try {
      const results = await importService.importInvoices(file);
      if (results.errors.length > 0) {
        showMessage('warning', `${results.success.length} factures importées, ${results.errors.length} erreurs`);
      } else {
        showMessage('success', `${results.success.length} factures importées avec succès`);
      }
      loadInvoices();
    } catch (error) {
      console.error('Erreur import factures:', error);
      showMessage('error', 'Erreur lors de l\'import');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // ========== SUPPRESSION AVEC CONFIRMATION ==========
  const confirmDelete = (id) => {
    setInvoiceToDelete(id);
    setShowConfirm(true);
  };

  const handleDelete = async () => {
    if (!invoiceToDelete) return;
    try {
      await invoiceService.delete(invoiceToDelete);
      showMessage('success', 'Facture supprimée avec succès');
      loadInvoices();
    } catch (error) {
      showMessage(
        'error',
        error.response?.data?.message || 'Erreur lors de la suppression'
      );
    } finally {
      setShowConfirm(false);
      setInvoiceToDelete(null);
    }
  };

  // ========== EXPORT PDF ==========
  const handleExportPDF = async (invoice) => {
    setExportingId(invoice.id);

    try {
      const response = await invoiceService.getById(invoice.id);

      if (!response || !response.data) {
        throw new Error('Données de facture vides');
      }

      const fullInvoice = response.data;

      let company = {
        name: 'Mini ERP',
        email: 'contact@minierp.com',
        phone: '01 23 45 67 89',
        address: "123 Rue de l'Entreprise, 75001 Paris"
      };

      const companyStr = localStorage.getItem('company');

      if (companyStr) {
        try {
          company = JSON.parse(companyStr);
        } catch (e) {
          console.warn('Erreur parsing company:', e);
        }
      }

      await pdfService.generateInvoicePDF(fullInvoice, company, (success) => {
        if (success) {
          showMessage('success', 'PDF généré avec succès');
        } else {
          showMessage('error', 'Erreur lors de la génération du PDF');
        }
      });
    } catch (error) {
      console.error('ERREUR EXPORT PDF:', error);
      showMessage(
        'error',
        'Erreur lors de la génération du PDF: ' + (error.message || 'Erreur inconnue')
      );
    } finally {
      setExportingId(null);
    }
  };

  // ========== ENVOI EMAIL ==========
  const handleSendEmail = async (invoice) => {
    const email = invoice.client_email;

    if (!email) {
      showMessage('error', 'Aucune adresse email trouvée pour ce client');
      return;
    }

    if (!window.confirm(`Envoyer la facture ${invoice.invoice_number} à ${email} ?`)) {
      return;
    }

    setSendingId(invoice.id);

    try {
      const response = await invoiceService.sendByEmail(invoice.id, email);
      showMessage('success', response?.message || `Facture envoyée à ${email}`);
    } catch (error) {
      console.error('ERREUR ENVOI EMAIL FACTURE:', error);
      const apiMessage = error.response?.data?.message;
      showMessage('error', apiMessage || "Erreur lors de l'envoi de l'email");
    } finally {
      setSendingId(null);
    }
  };

  // ========== STATUS HELPERS ==========
  const getStatusConfig = (status) => {
    switch (status) {
      case 'paid':
        return { variant: 'success', icon: CheckCircle, label: 'Payée' };
      case 'pending':
        return { variant: 'warning', icon: Clock, label: 'En attente' };
      case 'cancelled':
        return { variant: 'danger', icon: XCircle, label: 'Annulée' };
      default:
        return { variant: 'default', icon: FileEdit, label: 'Brouillon' };
    }
  };

  const getStatusLabel = (status) => {
    return getStatusConfig(status).label;
  };

  // ========== FILTERING ==========
  const filteredBySearch = invoices.filter((inv) => {
    const term = searchTerm.toLowerCase();
    const clientName = `${inv.nom || ''} ${inv.prenom || ''}`.toLowerCase();
    return (
      (inv.invoice_number || '').toLowerCase().includes(term) ||
      clientName.includes(term) ||
      (inv.status || '').toLowerCase().includes(term)
    );
  });

  const filteredByStatus = filteredBySearch.filter((inv) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'overdue') {
      const now = new Date();
      const dueDate = new Date(inv.due_date || inv.invoice_date);
      return inv.status === 'pending' && dueDate < now;
    }
    return inv.status === statusFilter;
  });

  const filteredByDate = filteredByStatus.filter((inv) => {
    if (dateFilter === 'all') return true;
    const invDate = new Date(inv.invoice_date);
    const now = new Date();
    
    switch (dateFilter) {
      case 'today':
        return invDate.toDateString() === now.toDateString();
      case 'week':
        const weekAgo = new Date(now.setDate(now.getDate() - 7));
        return invDate >= weekAgo;
      case 'month':
        return invDate.getMonth() === new Date().getMonth() && 
               invDate.getFullYear() === new Date().getFullYear();
      case 'quarter':
        const quarterStart = new Date(new Date().getFullYear(), Math.floor(new Date().getMonth() / 3) * 3, 1);
        return invDate >= quarterStart;
      default:
        return true;
    }
  });

  // ========== SORTING ==========
  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const getSortIcon = (field) => {
    if (sortField !== field) return <ArrowUpDown size={14} className="sort-icon" />;
    return sortOrder === 'asc' 
      ? <ArrowUp size={14} className="sort-icon active" /> 
      : <ArrowDown size={14} className="sort-icon active" />;
  };

  const sortedInvoices = [...filteredByDate].sort((a, b) => {
    let aVal = a[sortField];
    let bVal = b[sortField];

    if (sortField === 'amount') {
      aVal = Number(aVal) || 0;
      bVal = Number(bVal) || 0;
    } else if (sortField === 'invoice_date') {
      aVal = aVal ? new Date(aVal).getTime() : 0;
      bVal = bVal ? new Date(bVal).getTime() : 0;
    } else {
      aVal = (aVal ?? '').toString().toLowerCase();
      bVal = (bVal ?? '').toString().toLowerCase();
    }

    if (aVal === bVal) return 0;
    if (sortOrder === 'asc') {
      return aVal > bVal ? 1 : -1;
    } else {
      return aVal < bVal ? 1 : -1;
    }
  });

  // ========== EXPORT EXCEL ==========
  const handleExportExcel = () => {
    if (sortedInvoices.length === 0) {
      showMessage('error', 'Aucune donnée à exporter');
      return;
    }

    const exportData = sortedInvoices.map((inv) => ({
      'N° Facture': inv.invoice_number,
      Client: `${inv.nom || ''} ${inv.prenom || ''}`.trim(),
      Date: inv.invoice_date
        ? new Date(inv.invoice_date).toLocaleDateString('fr-FR')
        : '',
      Montant: Number(inv.amount || 0),
      Statut: getStatusLabel(inv.status)
    }));

    exportToExcel(exportData, 'factures');
    showMessage('success', 'Export Excel réussi');
  };

  // ========== FORMAT HELPERS ==========
  const formatCurrency = (amount) => {
    const num = typeof amount === 'number' ? amount : parseFloat(amount || 0);
    return new Intl.NumberFormat('fr-FR', { 
      style: 'currency', 
      currency: 'EUR',
      minimumFractionDigits: 2 
    }).format(num);
  };

  const formatDate = (date) => {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  if (loading) return <Spinner size="large" text="Chargement des factures..." />;

  const hasInvoices = invoices.length > 0;
  const hasResults = sortedInvoices.length > 0;

  return (
    <div className="invoices-page">
      {/* Page Header */}
      <header className="invoices-header">
        <div className="invoices-header__content">
          <div className="invoices-header__title-group">
            <div className="invoices-header__icon">
              <FileText size={28} strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="invoices-header__title">Factures</h1>
              <p className="invoices-header__subtitle">Gérez et suivez vos factures clients</p>
            </div>
          </div>
          <div className="invoices-header__actions">
            <Button
              variant="ghost"
              size="md"
              leftIcon={<Upload />}
              onClick={handleImportClick}
              disabled={importing}
            >
              {importing ? 'Import...' : 'Importer'}
            </Button>
            <Button
              variant="ghost"
              size="md"
              leftIcon={<FileSpreadsheet />}
              onClick={handleExportExcel}
            >
              Exporter
            </Button>
            <Button
              variant="primary"
              size="md"
              leftIcon={<FilePlus />}
              to="/invoice-create"
            >
              Nouvelle facture
            </Button>
          </div>
        </div>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".xlsx, .xls, .csv"
          style={{ display: 'none' }}
        />
      </header>

      {/* Summary Cards */}
      <section className="invoices-summary">
        <Card accentColor="gold" className="summary-card">
          <Card.Body>
            <div className="summary-card__content">
              <div className="summary-card__icon summary-card__icon--gold">
                <TrendingUp size={22} />
              </div>
              <div className="summary-card__data">
                <span className="summary-card__label">Total facturé</span>
                <span className="summary-card__value">{formatCurrency(stats.total)}</span>
              </div>
            </div>
          </Card.Body>
        </Card>

        <Card accentColor="warning" className="summary-card">
          <Card.Body>
            <div className="summary-card__content">
              <div className="summary-card__icon summary-card__icon--warning">
                <Clock size={22} />
              </div>
              <div className="summary-card__data">
                <span className="summary-card__label">En attente</span>
                <span className="summary-card__value">{formatCurrency(stats.pending)}</span>
              </div>
            </div>
          </Card.Body>
        </Card>

        <Card accentColor="success" className="summary-card">
          <Card.Body>
            <div className="summary-card__content">
              <div className="summary-card__icon summary-card__icon--success">
                <Wallet size={22} />
              </div>
              <div className="summary-card__data">
                <span className="summary-card__label">Payé ce mois</span>
                <span className="summary-card__value">{formatCurrency(stats.paidThisMonth)}</span>
              </div>
            </div>
          </Card.Body>
        </Card>

        <Card accentColor="danger" className="summary-card">
          <Card.Body>
            <div className="summary-card__content">
              <div className="summary-card__icon summary-card__icon--danger">
                <AlertCircle size={22} />
              </div>
              <div className="summary-card__data">
                <span className="summary-card__label">En retard</span>
                <span className="summary-card__value summary-card__value--count">{stats.overdueCount}</span>
              </div>
            </div>
          </Card.Body>
        </Card>
      </section>

      {/* Filters & Search */}
      <section className="invoices-filters">
        <div className="invoices-filters__search">
          <SearchInput
            placeholder="Rechercher par numéro, client..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onClear={() => setSearchTerm('')}
            fullWidth
          />
          {searchTerm && (
            <span className="search-results-count">
              {filteredBySearch.length} résultat{filteredBySearch.length > 1 ? 's' : ''}
            </span>
          )}
        </div>

        <div className="invoices-filters__controls">
          <div className="filter-group">
            <label className="filter-label">
              <Calendar size={14} />
              Période
            </label>
            <select 
              className="filter-select"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            >
              <option value="all">Toutes</option>
              <option value="today">Aujourd'hui</option>
              <option value="week">Cette semaine</option>
              <option value="month">Ce mois</option>
              <option value="quarter">Ce trimestre</option>
            </select>
          </div>

          <div className="status-filter-tabs">
            <button
              className={`status-tab ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              <span className="status-tab__label">Toutes</span>
              <span className="status-tab__count">{invoices.length}</span>
            </button>
            <button
              className={`status-tab status-tab--success ${statusFilter === 'paid' ? 'active' : ''}`}
              onClick={() => setStatusFilter('paid')}
            >
              <CheckCircle size={14} />
              <span className="status-tab__label">Payées</span>
              <span className="status-tab__count">{invoices.filter((i) => i.status === 'paid').length}</span>
            </button>
            <button
              className={`status-tab status-tab--warning ${statusFilter === 'pending' ? 'active' : ''}`}
              onClick={() => setStatusFilter('pending')}
            >
              <Clock size={14} />
              <span className="status-tab__label">En attente</span>
              <span className="status-tab__count">{invoices.filter((i) => i.status === 'pending').length}</span>
            </button>
            <button
              className={`status-tab status-tab--danger ${statusFilter === 'overdue' ? 'active' : ''}`}
              onClick={() => setStatusFilter('overdue')}
            >
              <AlertCircle size={14} />
              <span className="status-tab__label">En retard</span>
              <span className="status-tab__count">{stats.overdueCount}</span>
            </button>
            <button
              className={`status-tab ${statusFilter === 'draft' ? 'active' : ''}`}
              onClick={() => setStatusFilter('draft')}
            >
              <FileEdit size={14} />
              <span className="status-tab__label">Brouillons</span>
              <span className="status-tab__count">{invoices.filter((i) => i.status === 'draft').length}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Message */}
      {message.text && (
        <Message
          type={message.type}
          message={message.text}
          onClose={() => setMessage({ type: '', text: '' })}
        />
      )}

      {/* Confirmation Dialog */}
      {showConfirm && (
        <div className="confirm-overlay" onClick={() => setShowConfirm(false)}>
          <div className="confirm-dialog" onClick={(e) => e.stopPropagation()}>
            <div className="confirm-dialog__icon">
              <Trash2 size={24} />
            </div>
            <h3 className="confirm-dialog__title">Supprimer la facture ?</h3>
            <p className="confirm-dialog__message">
              Cette action est irréversible. La facture sera définitivement supprimée.
            </p>
            <div className="confirm-dialog__actions">
              <Button variant="ghost" onClick={() => setShowConfirm(false)}>
                Annuler
              </Button>
              <Button variant="danger" onClick={handleDelete}>
                Supprimer
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Table */}
      <Card className="invoices-table-card">
        <div className="invoices-table-wrapper">
          <table className="invoices-table">
            <thead>
              <tr>
                <th className="col-invoice" onClick={() => handleSort('invoice_number')}>
                  <span className="th-content">
                    N° Facture
                    {getSortIcon('invoice_number')}
                  </span>
                </th>
                <th className="col-client" onClick={() => handleSort('nom')}>
                  <span className="th-content">
                    Client
                    {getSortIcon('nom')}
                  </span>
                </th>
                <th className="col-date" onClick={() => handleSort('invoice_date')}>
                  <span className="th-content">
                    Date
                    {getSortIcon('invoice_date')}
                  </span>
                </th>
                <th className="col-amount" onClick={() => handleSort('amount')}>
                  <span className="th-content">
                    Montant
                    {getSortIcon('amount')}
                  </span>
                </th>
                <th className="col-status" onClick={() => handleSort('status')}>
                  <span className="th-content">
                    Statut
                    {getSortIcon('status')}
                  </span>
                </th>
                <th className="col-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!hasInvoices ? (
                <tr>
                  <td colSpan="6" className="empty-state">
                    <div className="empty-state__content">
                      <FileText size={48} strokeWidth={1} />
                      <h3>Aucune facture</h3>
                      <p>Créez votre première facture pour commencer</p>
                      <Button variant="primary" to="/invoice-create" leftIcon={<FilePlus />}>
                        Nouvelle facture
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : !hasResults ? (
                <tr>
                  <td colSpan="6" className="empty-state">
                    <div className="empty-state__content">
                      <Search size={48} strokeWidth={1} />
                      <h3>Aucun résultat</h3>
                      <p>Modifiez vos critères de recherche</p>
                      <Button variant="ghost" onClick={() => { setSearchTerm(''); setStatusFilter('all'); setDateFilter('all'); }}>
                        Réinitialiser les filtres
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                sortedInvoices.map((inv, index) => {
                  const statusConfig = getStatusConfig(inv.status);
                  const StatusIcon = statusConfig.icon;
                  
                  return (
                    <tr key={inv.id} className="invoice-row" style={{ animationDelay: `${index * 30}ms` }}>
                      <td className="col-invoice">
                        <div className="invoice-number">
                          <FileText size={16} className="invoice-number__icon" />
                          <span className="invoice-number__text">{inv.invoice_number}</span>
                        </div>
                      </td>
                      <td className="col-client">
                        <div className="client-info">
                          <div className="client-info__avatar">
                            <Building2 size={14} />
                          </div>
                          <span className="client-info__name">
                            {inv.nom} {inv.prenom}
                          </span>
                        </div>
                      </td>
                      <td className="col-date">
                        <span className="date-text">{formatDate(inv.invoice_date)}</span>
                      </td>
                      <td className="col-amount">
                        <span className="amount-text">{formatCurrency(inv.amount)}</span>
                      </td>
                      <td className="col-status">
                        <Badge variant={statusConfig.variant} icon={StatusIcon} size="sm">
                          {statusConfig.label}
                        </Badge>
                      </td>
                      <td className="col-actions">
                        <div className="action-buttons">
                          <button
                            className="action-btn action-btn--view"
                            onClick={() => handleExportPDF(inv)}
                            disabled={exportingId === inv.id}
                            title="Télécharger PDF"
                          >
                            {exportingId === inv.id ? <Loader2 size={16} className="spinning" /> : <Download size={16} />}
                          </button>
                          <button
                            className="action-btn action-btn--email"
                            onClick={() => handleSendEmail(inv)}
                            disabled={sendingId === inv.id}
                            title="Envoyer par email"
                          >
                            {sendingId === inv.id ? <Loader2 size={16} className="spinning" /> : <Mail size={16} />}
                          </button>
                          {inv.status === 'pending' && (
                            <Link
                              to={`/payment/${inv.id}`}
                              className="action-btn action-btn--pay"
                              title="Payer"
                            >
                              <CreditCard size={16} />
                            </Link>
                          )}
                          <button
                            className="action-btn action-btn--delete"
                            onClick={() => confirmDelete(inv.id)}
                            title="Supprimer"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {hasResults && (
          <div className="table-footer">
            <span className="table-footer__count">
              {sortedInvoices.length} facture{sortedInvoices.length > 1 ? 's' : ''} affichée{sortedInvoices.length > 1 ? 's' : ''}
            </span>
          </div>
        )}
      </Card>
    </div>
  );
};

export default Invoices;