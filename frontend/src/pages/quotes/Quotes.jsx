import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { quoteService } from '../../services/quoteService';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import './Quotes.css';

const Quotes = () => {
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    loadQuotes();
  }, []);

  const loadQuotes = async () => {
    try {
      setLoading(true);
      const res = await quoteService.getAll();
      setQuotes(res.data);
    } catch (error) {
      showMessage('error', 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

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
      draft: 'badge-draft',
      sent: 'badge-sent',
      accepted: 'badge-accepted',
      refused: 'badge-refused',
      expired: 'badge-expired'
    };
    return classes[status] || 'badge-draft';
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

  if (loading) return <Spinner size="large" text="Chargement des devis..." />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Devis</h1>
          <p>Gérez vos devis clients</p>
        </div>
        <Link to="/quote-create" className="btn-add">
          <span>➕</span> Nouveau devis
        </Link>
      </div>

      {message.text && <Message type={message.type} message={message.text} onClose={() => setMessage({ type: '', text: '' })} />}

      <div className="list-section">
        <table className="data-table">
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
              <tr><td colSpan="7" className="no-data">Aucun devis</td></tr>
            ) : (
              quotes.map(q => (
                <tr key={q.id}>
                  <td><strong>{q.quote_number}</strong></td>
                  <td>{q.nom} {q.prenom}</td>
                  <td>{new Date(q.createdAt).toLocaleDateString('fr-FR')}</td>
                  <td>{parseFloat(q.amount).toLocaleString()} €</td>
                  <td>{q.valid_until ? new Date(q.valid_until).toLocaleDateString('fr-FR') : '-'}</td>
                  <td><span className={`badge ${getStatusBadge(q.status)}`}>{getStatusLabel(q.status)}</span></td>
                  <td className="actions">
                    <button className="btn-convert" onClick={() => handleConvert(q.id)} title="Convertir en facture">📄→💰</button>
                    <button className="btn-delete" onClick={() => handleDelete(q.id)}>🗑️</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Quotes;