import React, { useState, useEffect } from 'react';
import { subscriptionService } from '../../services/subscriptionService';
import { clientService } from '../../services/clientService';
import { productService } from '../../services/productService';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import './Subscriptions.css';

const Subscriptions = () => {
  const [subscriptions, setSubscriptions] = useState([]);
  const [clients, setClients] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    client_id: '',
    product_id: '',
    name: '',
    description: '',
    amount: '',
    frequency: 'monthly',
    start_date: new Date().toISOString().split('T')[0],
    end_date: ''
  });

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      setLoading(true);
      const [subsRes, clientsRes, productsRes] = await Promise.all([
        subscriptionService.getAll(),
        clientService.getAll(),
        productService.getAll()
      ]);
      
      setSubscriptions(subsRes.data || []);
      setClients(clientsRes.data || []);
      setProducts(productsRes.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
      showMessage('error', 'Erreur de chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const resetForm = () => {
    setFormData({
      client_id: '',
      product_id: '',
      name: '',
      description: '',
      amount: '',
      frequency: 'monthly',
      start_date: new Date().toISOString().split('T')[0],
      end_date: ''
    });
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await subscriptionService.update(editingId, formData);
        showMessage('success', 'Abonnement mis à jour');
      } else {
        await subscriptionService.create(formData);
        showMessage('success', 'Abonnement créé');
      }
      setShowForm(false);
      resetForm();
      loadAllData();
    } catch (error) {
      console.error('Error:', error);
      showMessage('error', error.response?.data?.message || 'Erreur lors de l\'opération');
    }
  };

  const handlePause = async (id) => {
    if (!window.confirm('Suspendre cet abonnement ?')) return;
    try {
      await subscriptionService.pause(id);
      showMessage('success', 'Abonnement suspendu');
      loadAllData();
    } catch (error) {
      showMessage('error', 'Erreur');
    }
  };

  const handleResume = async (id) => {
    if (!window.confirm('Réactiver cet abonnement ?')) return;
    try {
      await subscriptionService.resume(id);
      showMessage('success', 'Abonnement réactivé');
      loadAllData();
    } catch (error) {
      showMessage('error', 'Erreur');
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Annuler cet abonnement ?')) return;
    try {
      await subscriptionService.cancel(id);
      showMessage('success', 'Abonnement annulé');
      loadAllData();
    } catch (error) {
      showMessage('error', 'Erreur');
    }
  };

  const getFrequencyLabel = (frequency) => {
    const labels = {
      weekly: 'Hebdomadaire',
      monthly: 'Mensuel',
      quarterly: 'Trimestriel',
      yearly: 'Annuel'
    };
    return labels[frequency] || frequency;
  };

  const getStatusBadge = (status) => {
    const badges = {
      active: 'badge-success',
      paused: 'badge-warning',
      cancelled: 'badge-danger',
      expired: 'badge-secondary'
    };
    return badges[status] || 'badge-secondary';
  };

  const getStatusLabel = (status) => {
    const labels = {
      active: 'Actif',
      paused: 'Suspendu',
      cancelled: 'Annulé',
      expired: 'Expiré'
    };
    return labels[status] || status;
  };

  if (loading) return <Spinner size="large" text="Chargement des abonnements..." />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Abonnements</h1>
          <p>Gérez les factures récurrentes</p>
        </div>
        <button className="btn-add" onClick={() => {
          resetForm();
          setShowForm(true);
        }}>
          + Nouvel abonnement
        </button>
      </div>

      {message.text && (
        <Message type={message.type} message={message.text} onClose={() => setMessage({ type: '', text: '' })} />
      )}

      {showForm && (
        <div className="form-section">
          <h3>{editingId ? 'Modifier l\'abonnement' : 'Créer un abonnement'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>Client *</label>
                <select name="client_id" value={formData.client_id} onChange={handleChange} required>
                  <option value="">Sélectionner un client</option>
                  {clients.map(client => (
                    <option key={client.id} value={client.id}>
                      {client.nom} {client.prenom}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Produit/Service</label>
                <select name="product_id" value={formData.product_id} onChange={handleChange}>
                  <option value="">Sélectionner (optionnel)</option>
                  {products.map(product => (
                    <option key={product.id} value={product.id}>
                      {product.nom} ({product.prix}€)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Nom de l'abonnement *</label>
                <input type="text" name="name" value={formData.name} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Description</label>
                <input type="text" name="description" value={formData.description} onChange={handleChange} />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Montant (€) *</label>
                <input type="number" name="amount" value={formData.amount} onChange={handleChange} step="0.01" required />
              </div>
              <div className="form-group">
                <label>Fréquence *</label>
                <select name="frequency" value={formData.frequency} onChange={handleChange} required>
                  <option value="weekly">Hebdomadaire</option>
                  <option value="monthly">Mensuel</option>
                  <option value="quarterly">Trimestriel</option>
                  <option value="yearly">Annuel</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Date de début *</label>
                <input type="date" name="start_date" value={formData.start_date} onChange={handleChange} required />
              </div>
              <div className="form-group">
                <label>Date de fin (optionnel)</label>
                <input type="date" name="end_date" value={formData.end_date} onChange={handleChange} />
              </div>
            </div>

            <div className="form-actions">
              <button type="button" className="btn-cancel" onClick={() => {
                setShowForm(false);
                resetForm();
              }}>Annuler</button>
              <button type="submit" className="btn-submit">
                {editingId ? 'Mettre à jour' : 'Créer'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="list-section">
        <table className="data-table">
          <thead>
            <tr>
              <th>Client</th>
              <th>Service</th>
              <th>Montant</th>
              <th>Fréquence</th>
              <th>Prochaine facture</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {subscriptions.length === 0 ? (
              <tr><td colSpan="7" className="no-data">Aucun abonnement</td></tr>
            ) : (
              subscriptions.map(sub => (
                <tr key={sub.id}>
                  <td>{sub.client_name} {sub.client_firstname}</td>
                  <td>{sub.name}</td>
                  <td className="amount-cell">{sub.amount.toFixed(2)} €</td>
                  <td>{getFrequencyLabel(sub.frequency)}</td>
                  <td>{new Date(sub.next_billing_date).toLocaleDateString('fr-FR')}</td>
                  <td>
                    <span className={`badge ${getStatusBadge(sub.status)}`}>
                      {getStatusLabel(sub.status)}
                    </span>
                  </td>
                  <td className="actions">
                    {sub.status === 'active' && (
                      <button className="btn-pause" onClick={() => handlePause(sub.id)} title="Suspendre">⏸️</button>
                    )}
                    {sub.status === 'paused' && (
                      <button className="btn-resume" onClick={() => handleResume(sub.id)} title="Réactiver">▶️</button>
                    )}
                    {sub.status !== 'cancelled' && (
                      <button className="btn-delete" onClick={() => handleCancel(sub.id)} title="Annuler">🗑️</button>
                    )}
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

export default Subscriptions;
