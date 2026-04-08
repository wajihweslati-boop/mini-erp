import React, { useState, useEffect } from 'react';
import { auditService } from '../../services/auditService';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import './AuditPage.css';

const AuditPage = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [filters, setFilters] = useState({ entity: '', action: '', userId: '', dateFrom: '', dateTo: '' });

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const res = await auditService.getLogs(filters);
      setLogs(res.data);
    } catch (error) {
      showMessage('error', 'Erreur chargement logs');
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  const handleFilterChange = (e) => {
    setFilters({ ...filters, [e.target.name]: e.target.value });
  };

  const applyFilters = () => {
    loadLogs();
  };

  const resetFilters = () => {
    setFilters({ entity: '', action: '', userId: '', dateFrom: '', dateTo: '' });
    setTimeout(() => loadLogs(), 0);
  };

  const getActionBadge = (action) => {
    const colors = { CREATE: 'green', UPDATE: 'orange', DELETE: 'red', LOGIN: 'blue', LOGOUT: 'gray' };
    return `badge-${colors[action] || 'gray'}`;
  };

  if (loading) return <Spinner size="large" text="Chargement des logs..." />;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Journal d'audit</h1>
        <p>Historique des actions des utilisateurs</p>
      </div>

      {message.text && <Message type={message.type} message={message.text} onClose={() => setMessage({ type: '', text: '' })} />}

      <div className="filters-bar">
        <input type="text" name="entity" placeholder="Entité (client, product, invoice...)" value={filters.entity} onChange={handleFilterChange} />
        <select name="action" value={filters.action} onChange={handleFilterChange}>
          <option value="">Toutes actions</option>
          <option value="CREATE">CREATE</option>
          <option value="UPDATE">UPDATE</option>
          <option value="DELETE">DELETE</option>
          <option value="LOGIN">LOGIN</option>
        </select>
        <input type="text" name="userId" placeholder="ID utilisateur" value={filters.userId} onChange={handleFilterChange} />
        <input type="date" name="dateFrom" placeholder="Du" value={filters.dateFrom} onChange={handleFilterChange} />
        <input type="date" name="dateTo" placeholder="Au" value={filters.dateTo} onChange={handleFilterChange} />
        <button onClick={applyFilters} className="btn-filter">Filtrer</button>
        <button onClick={resetFilters} className="btn-reset">Réinitialiser</button>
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