import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  CircleDollarSign,
  Download,
  FilePlus,
  FileText,
  Search,
  Wallet
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { avoirService } from '../../services/avoirService';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import './Avoirs.css';

const STATUS_VARIANTS = {
  draft: 'default',
  en_attente: 'warning',
  approuve: 'info',
  rembourse: 'success',
  deduit: 'gold',
  annule: 'danger'
};

const STATUS_LABELS = {
  draft: 'Brouillon',
  en_attente: 'En attente',
  approuve: 'Approuve',
  rembourse: 'Rembourse',
  deduit: 'Deduit',
  annule: 'Annule'
};

const MOTIF_LABELS = {
  retour_produit: 'Retour produit',
  erreur: 'Erreur',
  remise: 'Remise',
  annulation: 'Annulation'
};

const MODE_LABELS = {
  deduction: 'Deduction',
  remboursement_cash: 'Remboursement cash'
};

const Avoirs = () => {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [busyId, setBusyId] = useState(null);

  const canManage = ['admin', 'manager'].includes(user?.role);

  useEffect(() => {
    loadAvoirs();
  }, []);

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  const loadAvoirs = async () => {
    try {
      setLoading(true);
      const response = await avoirService.getAll();
      setRows(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Erreur de chargement des avoirs');
    } finally {
      setLoading(false);
    }
  };

  const filteredRows = useMemo(() => {
    const text = query.trim().toLowerCase();

    return rows.filter((row) => {
      const matchStatus = statusFilter === 'all' ? true : row.statut === statusFilter;
      if (!matchStatus) {
        return false;
      }

      if (!text) {
        return true;
      }

      const haystack = [
        String(row.id || ''),
        String(row.invoice_number || ''),
        `${row.nom || ''} ${row.prenom || ''}`.trim(),
        String(row.motif || ''),
        String(row.statut || '')
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(text);
    });
  }, [rows, query, statusFilter]);

  const stats = useMemo(() => {
    const total = rows.reduce((sum, item) => sum + Number(item.montant_ttc || 0), 0);
    const pending = rows.filter((item) => item.statut === 'en_attente').length;
    const approved = rows.filter((item) => item.statut === 'approuve').length;

    return {
      total,
      pending,
      approved,
      count: rows.length
    };
  }, [rows]);

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR'
    }).format(Number(value || 0));
  };

  const updateStatus = async (avoir, statut) => {
    try {
      setBusyId(avoir.id);
      await avoirService.updateStatus(avoir.id, statut);
      showMessage('success', `Statut mis a jour: ${STATUS_LABELS[statut] || statut}`);
      await loadAvoirs();
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Mise a jour impossible');
    } finally {
      setBusyId(null);
    }
  };

  const downloadPdf = async (avoir) => {
    try {
      setBusyId(avoir.id);
      const blob = await avoirService.downloadPdf(avoir.id);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `avoir-${avoir.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Telechargement PDF impossible');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return <Spinner size="large" text="Chargement des avoirs..." />;
  }

  return (
    <div className="avoirs-page">
      <header className="avoirs-header">
        <div className="avoirs-header__title-wrap">
          <div className="avoirs-header__icon">
            <FileText size={26} />
          </div>
          <div>
            <h1>Avoirs</h1>
            <p>Suivi des avoirs clients et traitement comptable.</p>
          </div>
        </div>
        {canManage && (
          <Button to="/avoir-create" variant="primary" leftIcon={<FilePlus />}>
            Nouvel avoir
          </Button>
        )}
      </header>

      {message.text && (
        <Message type={message.type} message={message.text} onClose={() => setMessage({ type: '', text: '' })} />
      )}

      <section className="avoirs-stats">
        <article className="avoir-stat-card">
          <Wallet size={18} />
          <div>
            <span>Total avoirs</span>
            <strong>{formatCurrency(stats.total)}</strong>
          </div>
        </article>
        <article className="avoir-stat-card">
          <CircleDollarSign size={18} />
          <div>
            <span>En attente</span>
            <strong>{stats.pending}</strong>
          </div>
        </article>
        <article className="avoir-stat-card">
          <BadgeCheck size={18} />
          <div>
            <span>Approuves</span>
            <strong>{stats.approved}</strong>
          </div>
        </article>
      </section>

      <section className="avoirs-filters">
        <div className="avoirs-search">
          <Search size={16} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher: ID, facture, client, motif"
          />
        </div>
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="all">Tous les statuts</option>
          <option value="draft">Brouillon</option>
          <option value="en_attente">En attente</option>
          <option value="approuve">Approuve</option>
          <option value="rembourse">Rembourse</option>
          <option value="deduit">Deduit</option>
          <option value="annule">Annule</option>
        </select>
      </section>

      <section className="avoirs-table-wrap">
        <table className="avoirs-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Facture liee</th>
              <th>Client</th>
              <th>Motif</th>
              <th>Montant TTC</th>
              <th>Mode</th>
              <th>Statut</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.map((avoir) => (
              <tr key={avoir.id}>
                <td>#{avoir.id}</td>
                <td>
                  <span className="avoir-link">{avoir.invoice_number || `#${avoir.facture_liee}`}</span>
                </td>
                <td>{`${avoir.nom || ''} ${avoir.prenom || ''}`.trim() || '-'}</td>
                <td>{MOTIF_LABELS[avoir.motif] || avoir.motif}</td>
                <td>{formatCurrency(avoir.montant_ttc)}</td>
                <td>{MODE_LABELS[avoir.mode_reglement] || avoir.mode_reglement}</td>
                <td>
                  <Badge variant={STATUS_VARIANTS[avoir.statut] || 'default'} size="sm" dot>
                    {STATUS_LABELS[avoir.statut] || avoir.statut}
                  </Badge>
                </td>
                <td>{new Date(avoir.created_at).toLocaleDateString('fr-FR')}</td>
                <td>
                  <div className="avoir-actions">
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => downloadPdf(avoir)}
                      disabled={busyId === avoir.id}
                      title="Telecharger PDF"
                    >
                      <Download size={14} />
                    </button>

                    {canManage && avoir.statut === 'en_attente' && (
                      <button
                        type="button"
                        className="status-button"
                        disabled={busyId === avoir.id}
                        onClick={() => updateStatus(avoir, 'approuve')}
                      >
                        Approuver
                      </button>
                    )}

                    {canManage && avoir.statut === 'approuve' && (
                      <>
                        <button
                          type="button"
                          className="status-button"
                          disabled={busyId === avoir.id}
                          onClick={() => updateStatus(avoir, 'rembourse')}
                        >
                          Rembourser
                        </button>
                        <button
                          type="button"
                          className="status-button"
                          disabled={busyId === avoir.id}
                          onClick={() => updateStatus(avoir, 'deduit')}
                        >
                          Deduir
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {filteredRows.length === 0 && (
              <tr>
                <td colSpan={9} className="avoirs-empty">
                  Aucun avoir trouve.
                  {canManage && (
                    <>
                      {' '}
                      <Link to="/avoir-create">Creer le premier avoir</Link>.
                    </>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
};

export default Avoirs;
