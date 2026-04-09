import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { quoteService } from '../../services/quoteService';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import './Quotes.css';

const Quotes = () => {
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  const showMessage = useCallback((type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  }, []);

  const loadQuotes = useCallback(async () => {
    try {
      setLoading(true);
      const res = await quoteService.getAll();
      setQuotes(res.data);
    } catch (error) {
      showMessage('error', 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, [showMessage]);

  useEffect(() => {
    loadQuotes();
  }, [loadQuotes]);

  const handleConvert = async (id) => {
    if (!window.confirm('Convertir ce devis en facture ?')) return;
    try {
      await quoteService.convertToInvoice(id);
      showMessage('success', 'Devis converti en facture');
      loadQuotes();
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Erreur');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce devis ?')) return;
    try {
      await quoteService.delete(id);
      showMessage('success', 'Devis supprimé');
      loadQuotes();
    } catch (error) {
      showMessage('error', 'Erreur de suppression');
    }
  };

  const getStatusBadge = (status) => {
    const classes = {
      draft: 'quotes-atelier-page__badge--draft',
      sent: 'quotes-atelier-page__badge--sent',
      accepted: 'quotes-atelier-page__badge--accepted',
      refused: 'quotes-atelier-page__badge--refused',
      expired: 'quotes-atelier-page__badge--expired'
    };
    return classes[status] || 'quotes-atelier-page__badge--draft';
  };

  const getStatusLabel = (status) => {
    const labels = {
      draft: 'Brouillon',
      sent: 'Envoyé',
      accepted: 'Accepté',
      refused: 'Refusé',
      expired: 'Expiré'
    };
    return labels[status] || status;
  };

  const quoteStats = useMemo(() => {
    const totalAmount = quotes.reduce((sum, quote) => sum + (parseFloat(quote.amount) || 0), 0);
    const accepted = quotes.filter((quote) => quote.status === 'accepted').length;
    const active = quotes.filter((quote) => ['draft', 'sent'].includes(quote.status)).length;
    const expired = quotes.filter((quote) => quote.status === 'expired').length;

    return { totalAmount, accepted, active, expired };
  }, [quotes]);

  if (loading) return <Spinner size="large" text="Chargement des devis..." />;

  return (
    <div className="quotes-atelier-page">
      <div className="quotes-atelier-page__ambient" aria-hidden="true" />

      <header className="quotes-atelier-page__header">
        <div className="quotes-atelier-page__headline">
          <p className="quotes-atelier-page__eyebrow">Espace commercial</p>
          <h1>Devis</h1>
          <p>Gérez vos devis clients</p>
        </div>
        <Link to="/quote-create" className="quotes-atelier-page__create-btn">
          <span aria-hidden="true">✦</span> Nouveau devis
        </Link>
      </header>

      {message.text && <Message type={message.type} message={message.text} onClose={() => setMessage({ type: '', text: '' })} />}

      <section className="quotes-atelier-page__stats" aria-label="Résumé des devis">
        <article className="quotes-atelier-page__stat-card">
          <span>Total devis</span>
          <strong>{quotes.length}</strong>
        </article>
        <article className="quotes-atelier-page__stat-card">
          <span>Montant cumulé</span>
          <strong>{quoteStats.totalAmount.toLocaleString('fr-FR')} €</strong>
        </article>
        <article className="quotes-atelier-page__stat-card">
          <span>En cours</span>
          <strong>{quoteStats.active}</strong>
        </article>
        <article className="quotes-atelier-page__stat-card">
          <span>Acceptés</span>
          <strong>{quoteStats.accepted}</strong>
          <small>{quoteStats.expired} expiré(s)</small>
        </article>
      </section>

      <section className="quotes-atelier-page__table-shell">
        <div className="quotes-atelier-page__table-topbar">
          <h2>Pipeline des devis</h2>
          <span>{quotes.length} entrée(s)</span>
        </div>

        <div className="quotes-atelier-page__table-wrap">
          <table className="quotes-atelier-page__table">
            <thead>
              <tr>
                <th>N° Devis</th>
                <th>Client</th>
                <th>Date</th>
                <th>Montant</th>
                <th>Validité</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {quotes.length === 0 ? (
                <tr><td colSpan="7" className="quotes-atelier-page__no-data">Aucun devis</td></tr>
              ) : (
                quotes.map((q) => (
                  <tr key={q.id}>
                    <td className="quotes-atelier-page__quote-id">{q.quote_number}</td>
                    <td>{q.nom} {q.prenom}</td>
                    <td>{new Date(q.createdAt).toLocaleDateString('fr-FR')}</td>
                    <td className="quotes-atelier-page__amount">{(parseFloat(q.amount) || 0).toLocaleString('fr-FR')} €</td>
                    <td>{q.valid_until ? new Date(q.valid_until).toLocaleDateString('fr-FR') : '-'}</td>
                    <td>
                      <span className={`quotes-atelier-page__badge ${getStatusBadge(q.status)}`}>{getStatusLabel(q.status)}</span>
                    </td>
                    <td className="quotes-atelier-page__actions">
                      <button
                        className="quotes-atelier-page__btn-convert"
                        onClick={() => handleConvert(q.id)}
                        title="Convertir en facture"
                      >
                        📄→💰
                      </button>
                      <button
                        className="quotes-atelier-page__btn-delete"
                        onClick={() => handleDelete(q.id)}
                        title="Supprimer"
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

export default Quotes;
