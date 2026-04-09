import React, { useState, useEffect } from 'react';
import { vatService } from '../../services/vatService';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import './VatManagement.css';

const VatManagement = () => {
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    country_code: '',
    country_name: '',
    standard_rate: '',
    reduced_rate: '',
    super_reduced_rate: '',
    notes: ''
  });
  const [testData, setTestData] = useState({
    country: 'Tunisie',
    subtotal: 100,
    rateType: 'standard'
  });
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    loadRates();
  }, []);

  const loadRates = async () => {
    try {
      setLoading(true);
      const response = await vatService.getAllRates();
      setRates(response.data || []);
    } catch (error) {
      showMessage('error', 'Erreur de chargement des taux TVA');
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

  const handleTestChange = (e) => {
    setTestData({ ...testData, [e.target.name]: e.target.value });
  };

  const resetForm = () => {
    setFormData({
      country_code: '',
      country_name: '',
      standard_rate: '',
      reduced_rate: '',
      super_reduced_rate: '',
      notes: ''
    });
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (!formData.country_code || !formData.country_name || !formData.standard_rate) {
        showMessage('error', 'Remplissez tous les champs obligatoires');
        return;
      }

      if (editingId) {
        // Update existing rate
        await vatService.updateRate(
          formData.country_code,
          parseFloat(formData.standard_rate),
          formData.reduced_rate ? parseFloat(formData.reduced_rate) : null
        );
        showMessage('success', 'Taux TVA mis à jour');
      } else {
        // Add new rate
        await vatService.addRate({
          country_code: formData.country_code.toUpperCase(),
          country_name: formData.country_name,
          standard_rate: parseFloat(formData.standard_rate),
          reduced_rate: formData.reduced_rate ? parseFloat(formData.reduced_rate) : null,
          super_reduced_rate: formData.super_reduced_rate ? parseFloat(formData.super_reduced_rate) : null,
          notes: formData.notes || null
        });
        showMessage('success', 'Taux TVA ajouté');
      }

      setShowForm(false);
      resetForm();
      loadRates();
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Erreur lors de l\'opération');
    }
  };

  const handleEdit = (rate) => {
    setFormData({
      country_code: rate.country_code,
      country_name: rate.country_name,
      standard_rate: rate.standard_rate,
      reduced_rate: rate.reduced_rate || '',
      super_reduced_rate: rate.super_reduced_rate || '',
      notes: rate.notes || ''
    });
    setEditingId(rate.id);
    setShowForm(true);
  };

  const handleCalculate = async () => {
    try {
      if (testData.subtotal <= 0) {
        showMessage('error', 'Entrez un montant valide');
        return;
      }

      const response = await vatService.calculate(
        parseFloat(testData.subtotal),
        testData.country,
        0,
        testData.rateType
      );

      setTestResult(response.data);
    } catch (error) {
      showMessage('error', 'Erreur de calcul TVA');
    }
  };

  if (loading) return <Spinner size="large" text="Chargement des taux TVA..." />;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1>Gestion de la TVA</h1>
          <p>Gérez les taux TVA par pays</p>
        </div>
        <button className="btn-add" onClick={() => {
          resetForm();
          setShowForm(true);
        }}>
          + Ajouter un pays
        </button>
      </div>

      {message.text && (
        <Message type={message.type} message={message.text} onClose={() => setMessage({ type: '', text: '' })} />
      )}

      {/* Test Calculator */}
      <div className="calculator-section">
        <h3>🧮 Calculatrice TVA</h3>
        <div className="calculator-form">
          <div className="calc-group">
            <label>Montant HT (€)</label>
            <input
              type="number"
              name="subtotal"
              value={testData.subtotal}
              onChange={handleTestChange}
              step="0.01"
              min="0"
            />
          </div>
          <div className="calc-group">
            <label>Pays</label>
            <select name="country" value={testData.country} onChange={handleTestChange}>
              {rates.map(rate => (
                <option key={rate.country_code} value={rate.country_name}>
                  {rate.country_name}
                </option>
              ))}
            </select>
          </div>
          <div className="calc-group">
            <label>Type de taux</label>
            <select name="rateType" value={testData.rateType} onChange={handleTestChange}>
              <option value="standard">Standard</option>
              <option value="reduced">Réduit</option>
              <option value="super_reduced">Super réduit</option>
            </select>
          </div>
          <button className="btn-calculate" onClick={handleCalculate}>Calculer</button>
        </div>

        {testResult && (
          <div className="result-box">
            <div className="result-row">
              <span>Montant HT:</span>
              <strong>{testResult.subtotalAfterDiscount.toFixed(2)} €</strong>
            </div>
            <div className="result-row">
              <span>Taux TVA:</span>
              <strong>{testResult.vatRate.toFixed(2)}%</strong>
            </div>
            <div className="result-row highlight">
              <span>Montant TVA:</span>
              <strong>{testResult.vat.toFixed(2)} €</strong>
            </div>
            <div className="result-row total">
              <span>Total TTC:</span>
              <strong>{testResult.total.toFixed(2)} €</strong>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="form-section">
          <h3>{editingId ? 'Modifier le taux TVA' : 'Ajouter un nouveau pays'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>Code pays (ex: FR, DE) *</label>
                <input
                  type="text"
                  name="country_code"
                  value={formData.country_code}
                  onChange={handleChange}
                  maxLength="2"
                  disabled={editingId !== null}
                  required
                />
              </div>
              <div className="form-group">
                <label>Nom du pays *</label>
                <input
                  type="text"
                  name="country_name"
                  value={formData.country_name}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Taux standard (%) *</label>
                <input
                  type="number"
                  name="standard_rate"
                  value={formData.standard_rate}
                  onChange={handleChange}
                  step="0.01"
                  min="0"
                  max="100"
                  required
                />
              </div>
              <div className="form-group">
                <label>Taux réduit (%)</label>
                <input
                  type="number"
                  name="reduced_rate"
                  value={formData.reduced_rate}
                  onChange={handleChange}
                  step="0.01"
                  min="0"
                  max="100"
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Taux super réduit (%)</label>
                <input
                  type="number"
                  name="super_reduced_rate"
                  value={formData.super_reduced_rate}
                  onChange={handleChange}
                  step="0.01"
                  min="0"
                  max="100"
                />
              </div>
              <div className="form-group">
                <label>Notes</label>
                <input
                  type="text"
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="Notes optionnelles"
                />
              </div>
            </div>

            <div className="form-actions">
              <button type="button" className="btn-cancel" onClick={() => {
                setShowForm(false);
                resetForm();
              }}>Annuler</button>
              <button type="submit" className="btn-submit">
                {editingId ? 'Mettre à jour' : 'Ajouter'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VAT Rates Table */}
      <div className="list-section">
        <h3>📊 Taux TVA disponibles</h3>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Pays</th>
                <th>Standard</th>
                <th>Réduit</th>
                <th>Super réduit</th>
                <th>Notes</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rates.length === 0 ? (
                <tr><td colSpan="7" className="no-data">Aucun taux TVA</td></tr>
              ) : (
                rates.map(rate => (
                  <tr key={rate.id}>
                    <td className="code-cell">{rate.country_code}</td>
                    <td>{rate.country_name}</td>
                    <td className="rate-cell highlight">{rate.standard_rate.toFixed(2)}%</td>
                    <td className="rate-cell">{rate.reduced_rate ? `${rate.reduced_rate.toFixed(2)}%` : '-'}</td>
                    <td className="rate-cell">{rate.super_reduced_rate ? `${rate.super_reduced_rate.toFixed(2)}%` : '-'}</td>
                    <td className="notes-cell">{rate.notes || '-'}</td>
                    <td className="actions">
                      <button className="btn-edit" onClick={() => handleEdit(rate)} title="Éditer">✏️</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default VatManagement;
