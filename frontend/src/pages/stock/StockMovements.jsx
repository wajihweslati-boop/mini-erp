import React, { useState, useEffect } from 'react';
import { stockService } from '../../services/stockService';
import { productService } from '../../services/productService';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import './StockMovements.css';

const StockMovements = () => {
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState('');
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [formData, setFormData] = useState({ quantity: 1, type: 'entry', reason: '', notes: '' });

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    if (selectedProduct) loadMovements();
  }, [selectedProduct]);

  const loadProducts = async () => {
    try {
      const res = await productService.getAll();
      setProducts(res.data);
    } catch (error) {
      showMessage('error', 'Erreur chargement produits');
    }
  };

  const loadMovements = async () => {
    setLoading(true);
    try {
      const res = await stockService.getMovements(selectedProduct);
      setMovements(res.data);
    } catch (error) {
      showMessage('error', 'Erreur chargement mouvements');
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProduct) {
      showMessage('error', 'Sélectionnez un produit');
      return;
    }
    try {
      if (formData.type === 'entry') {
        await stockService.addEntry({ product_id: selectedProduct, quantity: formData.quantity, reason: formData.reason, notes: formData.notes });
      } else {
        await stockService.addExit({ product_id: selectedProduct, quantity: formData.quantity, reason: formData.reason, notes: formData.notes });
      }
      showMessage('success', 'Mouvement enregistré');
      loadMovements();
      setFormData({ quantity: 1, type: 'entry', reason: '', notes: '' });
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Erreur');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Mouvements de stock</h1>
        <p>Gérez les entrées et sorties de stock</p>
      </div>

      {message.text && <Message type={message.type} message={message.text} onClose={() => setMessage({ type: '', text: '' })} />}

      <div className="form-section">
        <h3>Ajouter un mouvement</h3>
        <form onSubmit={handleSubmit} className="form-row">
          <div className="form-group">
            <label>Produit</label>
            <select value={selectedProduct} onChange={(e) => setSelectedProduct(e.target.value)} required>
              <option value="">Sélectionner</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.nom} (stock: {p.stock})</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Type</label>
            <select name="type" value={formData.type} onChange={handleChange}>
              <option value="entry">Entrée (+)</option>
              <option value="exit">Sortie (-)</option>
            </select>
          </div>
          <div className="form-group">
            <label>Quantité</label>
            <input type="number" name="quantity" value={formData.quantity} onChange={handleChange} min="1" required />
          </div>
          <div className="form-group">
            <label>Raison</label>
            <input type="text" name="reason" value={formData.reason} onChange={handleChange} placeholder="Achat, vente, réappro..." />
          </div>
          <div className="form-group">
            <label>Notes</label>
            <input type="text" name="notes" value={formData.notes} onChange={handleChange} />
          </div>
          <button type="submit" className="btn-submit">Enregistrer</button>
        </form>
      </div>

      {selectedProduct && (
        <div className="list-section">
          <h3>Historique des mouvements</h3>
          {loading ? <Spinner size="medium" /> : (
            <table className="data-table">
              <thead><tr><th>Date</th><th>Type</th><th>Quantité</th><th>Raison</th><th>Utilisateur</th></tr></thead>
              <tbody>
                {movements.map(m => (
                  <tr key={m.id}>
                    <td>{new Date(m.createdAt).toLocaleString()}</td>
                    <td>{m.type === 'entry' ? '📥 Entrée' : '📤 Sortie'}</td>
                    <td>{m.quantity}</td>
                    <td>{m.reason || '-'}</td>
                    <td>{m.user_name || '-'}</td>
                  </tr>
                ))}
                {movements.length === 0 && <tr><td colSpan="5" className="no-data">Aucun mouvement</td></tr>}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
};

export default StockMovements;