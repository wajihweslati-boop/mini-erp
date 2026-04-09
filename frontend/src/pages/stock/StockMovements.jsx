import React, { useState, useEffect, useCallback, useMemo } from 'react';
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

  const showMessage = useCallback((type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  }, []);

  const loadProducts = useCallback(async () => {
    try {
      const res = await productService.getAll();
      setProducts(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      showMessage('error', 'Erreur chargement produits');
      setProducts([]);
    }
  }, [showMessage]);

  const loadMovements = useCallback(async (productId) => {
    setLoading(true);
    try {
      const res = await stockService.getMovements(productId);
      setMovements(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      showMessage('error', 'Erreur chargement mouvements');
      setMovements([]);
    } finally {
      setLoading(false);
    }
  }, [showMessage]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    if (selectedProduct) {
      loadMovements(selectedProduct);
    }
  }, [loadMovements, selectedProduct]);

  const currentProduct = useMemo(
    () => products.find((product) => String(product.id) === String(selectedProduct)) || null,
    [products, selectedProduct]
  );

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
      loadMovements(selectedProduct);
      setFormData({ quantity: 1, type: 'entry', reason: '', notes: '' });
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Erreur');
    }
  };

  return (
    <div className="page-container stock-movements-page">
      <div className="stock-movements-shell">
        <div className="page-header">
          <div className="header-main">
            <span className="header-kicker">Inventaire</span>
            <h1>Mouvements de stock</h1>
            <p>Suivez les entrées et sorties avec un historique clair par produit.</p>
          </div>
          <div className="header-stats">
            <div className="stat-pill">
              <span>Produit actif</span>
              <strong>{currentProduct ? currentProduct.nom : 'Aucun'}</strong>
            </div>
            <div className="stat-pill">
              <span>Mouvements</span>
              <strong>{movements.length}</strong>
            </div>
          </div>
        </div>

        {message.text && (
          <div className="message-zone">
            <Message type={message.type} message={message.text} onClose={() => setMessage({ type: '', text: '' })} />
          </div>
        )}

        <div className="form-section">
          <div className="section-heading">
            <h3>Ajouter un mouvement</h3>
            <p>Ajoutez une entrée ou une sortie de stock en quelques secondes.</p>
          </div>
          <form onSubmit={handleSubmit} className="form-grid">
            <div className="form-group">
              <label>Produit</label>
              <select className="stock-input" value={selectedProduct} onChange={(e) => setSelectedProduct(e.target.value)} required>
                <option value="">Sélectionner</option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.nom} (stock: {product.stock})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Type</label>
              <select className="stock-input" name="type" value={formData.type} onChange={handleChange}>
                <option value="entry">Entrée (+)</option>
                <option value="exit">Sortie (-)</option>
              </select>
            </div>
            <div className="form-group">
              <label>Quantité</label>
              <input className="stock-input" type="number" name="quantity" value={formData.quantity} onChange={handleChange} min="1" required />
            </div>
            <div className="form-group">
              <label>Raison</label>
              <input className="stock-input" type="text" name="reason" value={formData.reason} onChange={handleChange} placeholder="Achat, vente, réappro..." />
            </div>
            <div className="form-group notes-group">
              <label>Notes</label>
              <input className="stock-input" type="text" name="notes" value={formData.notes} onChange={handleChange} placeholder="Détails complémentaires" />
            </div>
            <button type="submit" className={`btn-submit ${formData.type === 'entry' ? 'is-entry' : 'is-exit'}`}>
              Enregistrer le mouvement
            </button>
          </form>
        </div>

        {selectedProduct && (
          <div className="list-section">
            <div className="section-heading">
              <h3>Historique des mouvements</h3>
              <p>{currentProduct ? `Produit sélectionné : ${currentProduct.nom}` : 'Historique en temps réel'}</p>
            </div>
            {loading ? (
              <div className="loading-zone">
                <Spinner size="medium" />
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Quantité</th>
                    <th>Raison</th>
                    <th>Utilisateur</th>
                  </tr>
                </thead>
                <tbody>
                  {movements.map((movement) => (
                    <tr key={movement.id}>
                      <td>{new Date(movement.createdAt).toLocaleString('fr-FR')}</td>
                      <td className="type-cell">
                        <span className={`movement-chip ${movement.type === 'entry' ? 'entry' : 'exit'}`}>
                          {movement.type === 'entry' ? 'Entrée' : 'Sortie'}
                        </span>
                      </td>
                      <td className={`quantity-cell ${movement.type === 'entry' ? 'entry' : 'exit'}`}>
                        {movement.type === 'entry' ? `+${movement.quantity}` : `-${movement.quantity}`}
                      </td>
                      <td>{movement.reason || '-'}</td>
                      <td>{movement.user_name || '-'}</td>
                    </tr>
                  ))}
                  {movements.length === 0 && (
                    <tr>
                      <td colSpan="5" className="no-data">Aucun mouvement</td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default StockMovements;
