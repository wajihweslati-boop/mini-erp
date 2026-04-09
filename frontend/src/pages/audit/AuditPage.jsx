import React, { useState, useEffect, useCallback } from 'react';
import { auditService } from '../../services/auditService';
import Spinner from '../../components/common/Spinner';
import './AuditPage.css';

const DEFAULT_FILTERS = { entity: '', action: '', userId: '', dateFrom: '', dateTo: '' };

const AuditPage = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({ action: 'CREATE', entity: '', entityId: '', details: '' });
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const loadLogs = useCallback(async (activeFilters) => {
    setLoading(true);
    try {
      const res = await auditService.getLogs(activeFilters);
      // res.data is the API response object with { success: true, data: logs }
      const logsArray = res.data && Array.isArray(res.data) ? res.data : [];
      setLogs(logsArray);
    } catch (error) {
      console.error('Erreur chargement logs:', error);
      setLogs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs(DEFAULT_FILTERS);
  }, []);

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const applyFilters = () => {
    loadLogs(filters);
  };

  const resetFilters = () => {
    const nextFilters = { ...DEFAULT_FILTERS };
    setFilters(nextFilters);
    loadLogs(nextFilters);
  };

  const handleFormChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCreateLog = async (e) => {
    e.preventDefault();
    if (!formData.entity.trim() || !formData.action) {
      alert('L\'entité et l\'action sont requises');
      return;
    }

    setSubmitting(true);
    try {
      let details = {};
      
      // Try to parse details as JSON, or fallback to plain text
      if (formData.details.trim()) {
        try {
          details = JSON.parse(formData.details);
        } catch (parseError) {
          // If not valid JSON, treat as plain text description
          details = { description: formData.details.trim() };
        }
      }

      await auditService.createLog(
        formData.action,
        formData.entity.trim(),
        formData.entityId.trim() || null,
        details
      );
      
      setSuccessMessage('Log d\'audit créé avec succès');
      setTimeout(() => setSuccessMessage(''), 3000);
      
      setFormData({ action: 'CREATE', entity: '', entityId: '', details: '' });
      setShowCreateForm(false);
      
      loadLogs(DEFAULT_FILTERS);
    } catch (error) {
      console.error('Erreur création log:', error);
      alert('Erreur lors de la création du log: ' + (error.response?.data?.message || error.message));
    } finally {
      setSubmitting(false);
    }
  };

  const getActionBadge = (action) => {
    const colors = { 
      CREATE: 'success', 
      UPDATE: 'warning', 
      DELETE: 'danger', 
      LOGIN: 'info', 
      LOGOUT: 'secondary' 
    };
    return `badge-${colors[action] || 'secondary'}`;
  };

  if (loading) return <Spinner size="large" text="Chargement des logs..." />;

  return (
    <div className="audit-container audit-page-prism">
      <div className="page-header">
        <div>
          <h1>Journal d'audit</h1>
          <p>Historique des actions des utilisateurs</p>
        </div>
        <button 
          onClick={() => setShowCreateForm(!showCreateForm)} 
          className="btn btn-primary"
        >
          {showCreateForm ? 'Annuler' : '+ Créer un log'}
        </button>
      </div>

      {successMessage && (
        <div className="audit-success-message">
          {successMessage}
        </div>
      )}

      {showCreateForm && (
        <div className="audit-create-form">
          <h3>Créer une entrée d'audit</h3>
          <form onSubmit={handleCreateLog}>
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="action">Action</label>
                <select 
                  id="action" 
                  name="action" 
                  value={formData.action} 
                  onChange={handleFormChange}
                  className="audit-filter-select"
                >
                  <option value="CREATE">CREATE</option>
                  <option value="UPDATE">UPDATE</option>
                  <option value="DELETE">DELETE</option>
                  <option value="LOGIN">LOGIN</option>
                  <option value="LOGOUT">LOGOUT</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="entity">Entité</label>
                <input 
                  id="entity" 
                  type="text" 
                  name="entity" 
                  placeholder="Ex: invoice, product, client..."
                  value={formData.entity} 
                  onChange={handleFormChange}
                  className="audit-filter-input"
                />
              </div>
              <div className="form-group">
                <label htmlFor="entityId">ID Entité (optionnel)</label>
                <input 
                  id="entityId" 
                  type="text" 
                  name="entityId" 
                  placeholder="Ex: 123"
                  value={formData.entityId} 
                  onChange={handleFormChange}
                  className="audit-filter-input"
                />
              </div>
            </div>
            <div className="form-group full-width">
              <label htmlFor="details">Détails (texte libre ou JSON optionnel)</label>
              <textarea 
                id="details" 
                name="details" 
                placeholder='Texte libre ou JSON: {"key": "value"}'
                value={formData.details} 
                onChange={handleFormChange}
                className="audit-filter-input"
                rows="4"
              />
            </div>
            <button 
              type="submit" 
              disabled={submitting}
              className="filter-btn active"
            >
              {submitting ? 'Création...' : 'Enregistrer'}
            </button>
          </form>
        </div>
      )}

      <div className="search-filters">
        <div className="filters">
          <input type="text" className="audit-filter-input" name="entity" placeholder="Entité (client, product, invoice...)" value={filters.entity} onChange={handleFilterChange} />
          <select className="audit-filter-select" name="action" value={filters.action} onChange={handleFilterChange}>
            <option value="">Toutes actions</option>
            <option value="CREATE">CREATE</option>
            <option value="UPDATE">UPDATE</option>
            <option value="DELETE">DELETE</option>
            <option value="LOGIN">LOGIN</option>
          </select>
          <input type="text" className="audit-filter-input audit-filter-user" name="userId" placeholder="ID utilisateur" value={filters.userId} onChange={handleFilterChange} />
          <input type="date" className="audit-filter-date" name="dateFrom" placeholder="Du" value={filters.dateFrom} onChange={handleFilterChange} />
          <input type="date" className="audit-filter-date" name="dateTo" placeholder="Au" value={filters.dateTo} onChange={handleFilterChange} />
          <button type="button" onClick={applyFilters} className="filter-btn active">Filtrer</button>
          <button type="button" onClick={resetFilters} className="filter-btn">Réinitialiser</button>
        </div>
      </div>

      <div className="list-section">
        <table className="data-table">
          <thead>
            <tr><th>Date</th><th>Utilisateur</th><th>Action</th><th>Entité</th><th>ID Entité</th><th>Détails</th></tr>
          </thead>
          <tbody>
            {logs.map(log => (
              <tr key={log.id}>
                <td>{new Date(log.created_at).toLocaleString()}</td>
                <td>{log.user_name || log.user_id}</td>
                <td><span className={`badge ${getActionBadge(log.action)}`}>{log.action}</span></td>
                <td>{log.entity}</td>
                <td>{log.entity_id}</td>
                <td>{log.details ? JSON.stringify(log.details).substring(0, 50) : '-'}</td>
              </tr>
            ))}
            {logs.length === 0 && <tr><td colSpan="6" className="no-data">Aucun log</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AuditPage;
