import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  FileText, User, Package, Plus, Trash2, Save, Send, 
  Calculator, Calendar, Building2, Mail, Phone, MapPin,
  Percent, AlertCircle, Check, Users, ShoppingBag, X, UserPlus
} from 'lucide-react';
import { quoteService } from '../../services/quoteService';
import { clientService } from '../../services/clientService';
import { productService } from '../../services/productService';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Input, { Textarea } from '../../components/ui/Input';
import Modal from '../../components/ui/Modal';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import './QuoteCreate.css';

const QuoteCreate = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);
  
  const [clients, setClients] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [isSubmitted, setIsSubmitted] = useState(false);
  
  // Client selection state
  const [selectedClient, setSelectedClient] = useState(null);
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [clientSearchTerm, setClientSearchTerm] = useState('');
  
  // Product selection state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  
  const [items, setItems] = useState([]);
  const [formData, setFormData] = useState({
    client_id: '',
    valid_until: '',
    notes: '',
    discount: 0
  });

  const showMessage = useCallback((type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  }, []);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [clientsRes, productsRes] = await Promise.all([
        clientService.getAll(),
        productService.getAll()
      ]);
      setClients(clientsRes?.data || []);
      setProducts(productsRes?.data || []);
      
      if (isEditMode) {
        const quoteRes = await quoteService.getById(id);
        const quote = quoteRes.data;
        setFormData({
          client_id: quote.client_id,
          valid_until: quote.valid_until?.split('T')[0] || '',
          notes: quote.notes || '',
          discount: quote.discount || 0
        });
        if (quote.items?.length > 0) {
          setItems(quote.items.map(item => ({
            id: item.id || Date.now() + Math.random(),
            product_id: item.product_id || '',
            description: item.description,
            quantity: item.quantity,
            price: item.price,
            tva: item.tva || 20
          })));
        }
        const client = clientsRes.data.find(c => c.id === quote.client_id);
        if (client) {
          setSelectedClient(client);
        }
      }
    } catch (error) {
      console.error('Erreur chargement:', error);
      showMessage('error', 'Erreur de chargement des données');
    } finally {
      setLoading(false);
    }
  }, [id, isEditMode, showMessage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Filtered clients for modal
  const filteredClients = useMemo(() => {
    if (!clientSearchTerm.trim()) return clients;
    const search = clientSearchTerm.toLowerCase();
    return clients.filter(client => 
      client.nom?.toLowerCase().includes(search) ||
      client.prenom?.toLowerCase().includes(search) ||
      client.societe?.toLowerCase().includes(search) ||
      client.email?.toLowerCase().includes(search)
    );
  }, [clients, clientSearchTerm]);

  // Filtered products for modal
  const filteredProducts = useMemo(() => {
    if (!productSearchTerm.trim()) return products;
    const search = productSearchTerm.toLowerCase();
    return products.filter(product => 
      product.nom?.toLowerCase().includes(search) ||
      product.reference?.toLowerCase().includes(search)
    );
  }, [products, productSearchTerm]);

  // Handle client selection from modal
  const handleClientSelect = (client) => {
    setSelectedClient(client);
    setFormData(prev => ({ ...prev, client_id: client.id }));
    setClientModalOpen(false);
    setClientSearchTerm('');
  };

  // Clear client selection
  const clearClientSelection = () => {
    setSelectedClient(null);
    setFormData(prev => ({ ...prev, client_id: '' }));
  };

  // Handle product selection from modal
  const handleProductSelect = (product) => {
    setSelectedProduct(product);
  };

  // Add product to items
  const addProductToQuote = () => {
    if (!selectedProduct) return;
    
    setItems([...items, {
      id: Date.now() + Math.random(),
      product_id: selectedProduct.id,
      description: selectedProduct.nom,
      quantity: 1,
      price: selectedProduct.prix,
      tva: selectedProduct.tva || 20
    }]);
    
    setProductModalOpen(false);
    setSelectedProduct(null);
    setProductSearchTerm('');
  };

  // Add custom item (without product selection)
  const addCustomItem = () => {
    setItems([...items, {
      id: Date.now() + Math.random(),
      product_id: null,
      description: '',
      quantity: 1,
      price: 0,
      tva: 20
    }]);
  };

  const removeItem = (index) => {
    if (items.length === 0) return;
    const newItems = items.filter((_, i) => i !== index);
    setItems(newItems);
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    setItems(newItems);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Calculations
  const calculateSubtotal = () => {
    return items.reduce((sum, item) => sum + (item.quantity * item.price), 0);
  };

  const calculateTotalTva = () => {
    return items.reduce((sum, item) => {
      const itemTotal = item.quantity * item.price;
      const tvaAmount = itemTotal * (item.tva || 20) / 100;
      return sum + tvaAmount;
    }, 0);
  };

  const calculateDiscountAmount = () => {
    const subtotal = calculateSubtotal();
    return (subtotal * (formData.discount || 0)) / 100;
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const tva = calculateTotalTva();
    const discount = calculateDiscountAmount();
    return subtotal + tva - discount;
  };

  // Format currency
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const handleSubmit = async (e, asDraft = false) => {
    e?.preventDefault();
    setIsSubmitted(true);
    
    if (!formData.client_id) {
      showMessage('error', 'Veuillez sélectionner un client');
      return;
    }
    
    if (items.length === 0) {
      showMessage('error', 'Ajoutez au moins un article');
      return;
    }

    const invalidItems = items.filter(item => !item.description);
    if (invalidItems.length > 0) {
      showMessage('error', 'Tous les articles doivent avoir une description');
      return;
    }

    try {
      setSubmitting(true);
      
      const quoteData = {
        client_id: parseInt(formData.client_id),
        items: items.map(item => ({
          product_id: item.product_id ? parseInt(item.product_id) : null,
          description: item.description,
          quantity: parseFloat(item.quantity),
          price: parseFloat(item.price),
          tva: parseFloat(item.tva) || 20
        })),
        valid_until: formData.valid_until,
        notes: formData.notes,
        discount: parseFloat(formData.discount) || 0,
        status: asDraft ? 'draft' : 'pending'
      };
      
      if (isEditMode) {
        await quoteService.update(id, quoteData);
        showMessage('success', 'Devis mis à jour avec succès');
      } else {
        await quoteService.create(quoteData);
        showMessage('success', asDraft ? 'Brouillon enregistré' : 'Devis créé avec succès');
      }
      
      setTimeout(() => navigate('/quotes'), 1500);
      
    } catch (error) {
      console.error('Erreur devis:', error);
      const errorMessage = error.response?.data?.message || 'Erreur lors de l\'opération';
      showMessage('error', errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="quote-create-page quote-create-page--loading">
        <div className="quote-create-loading">
          <Spinner size="large" />
          <p>Chargement des données...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="quote-create-page">
      {/* Page Header */}
      <header className="quote-create__header">
        <div className="quote-create__header-left">
          <div className="quote-create__icon">
            <FileText size={28} strokeWidth={1.5} />
          </div>
          <div className="quote-create__title-block">
            <h1 className="quote-create__title">
              {isEditMode ? 'Modifier le devis' : 'Nouveau Devis'}
            </h1>
            <div className="quote-create__subtitle-row">
              <p className="quote-create__subtitle">
                {isEditMode ? 'Modifiez les informations du devis' : 'Créez un nouveau devis professionnel'}
              </p>
              <Badge variant={isEditMode ? 'primary' : 'gold'} size="sm" dot>
                {isEditMode ? 'Édition' : 'Création'}
              </Badge>
            </div>
          </div>
        </div>
        <div className="quote-create__header-actions">
          <Button variant="secondary" onClick={() => navigate('/quotes')}>
            Annuler
          </Button>
        </div>
      </header>

      {message.text && (
        <Message type={message.type} message={message.text} onClose={() => setMessage({ type: '', text: '' })} />
      )}

      <form onSubmit={handleSubmit} className="quote-create__form">
        <div className="quote-create__layout">
          {/* Main Content */}
          <div className="quote-create__main">
            {/* Client Selection Section - Button style */}
            <Card className="quote-create__card">
              <div className="quote-create__card-header">
                <User size={20} />
                <h2>Client</h2>
                <span className="quote-create__required">*</span>
              </div>
              
              <div className="quote-create__client-section">
                {!selectedClient ? (
                  <button
                    type="button"
                    className="quote-create__select-btn quote-create__select-client-btn"
                    onClick={() => setClientModalOpen(true)}
                  >
                    <Users size={20} />
                    <span>Sélectionner un client</span>
                  </button>
                ) : (
                  <div className="quote-create__selected-client">
                    <div className="quote-create__selected-client-header">
                      <div className="quote-create__selected-client-avatar">
                        {selectedClient.nom?.charAt(0).toUpperCase()}
                      </div>
                      <div className="quote-create__selected-client-info">
                        <h3>{selectedClient.nom} {selectedClient.prenom || ''}</h3>
                        {selectedClient.societe && (
                          <span className="quote-create__company">
                            <Building2 size={14} />
                            {selectedClient.societe}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="quote-create__change-btn"
                        onClick={clearClientSelection}
                        title="Changer de client"
                      >
                        <X size={16} />
                      </button>
                    </div>
                    <div className="quote-create__selected-client-details">
                      {selectedClient.email && (
                        <div className="quote-create__detail">
                          <Mail size={14} />
                          <span>{selectedClient.email}</span>
                        </div>
                      )}
                      {selectedClient.telephone && (
                        <div className="quote-create__detail">
                          <Phone size={14} />
                          <span>{selectedClient.telephone}</span>
                        </div>
                      )}
                      {selectedClient.adresse && (
                        <div className="quote-create__detail">
                          <MapPin size={14} />
                          <span>{selectedClient.adresse}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </Card>

            {/* Quote Details */}
            <Card className="quote-create__card">
              <div className="quote-create__card-header">
                <Calendar size={20} />
                <h2>Détails du devis</h2>
              </div>
              
              <div className="quote-create__form-grid">
                <Input
                  type="date"
                  name="valid_until"
                  label="Valide jusqu'au"
                  value={formData.valid_until}
                  onChange={handleFormChange}
                  leftIcon={Calendar}
                  fullWidth
                />

                <Input
                  type="number"
                  name="discount"
                  label="Remise (%)"
                  value={formData.discount}
                  onChange={handleFormChange}
                  min="0"
                  max="100"
                  step="0.01"
                  placeholder="0"
                  leftIcon={Percent}
                  fullWidth
                />
              </div>

              <Textarea
                name="notes"
                value={formData.notes}
                onChange={handleFormChange}
                placeholder="Notes ou conditions particulières du devis..."
                rows={3}
                label="Notes / Conditions"
                fullWidth
              />
            </Card>

            {/* Line Items - Button style */}
            <Card className="quote-create__card">
              <div className="quote-create__card-header quote-create__card-header--split">
                <div className="quote-create__card-title">
                  <Package size={20} />
                  <h2>Articles & Services</h2>
                  <span className="quote-create__required">*</span>
                </div>
                <div className="quote-create__item-buttons">
                  <Button 
                    type="button"
                    variant="secondary" 
                    size="sm"
                    leftIcon={<Plus size={16} />}
                    onClick={addCustomItem}
                  >
                    Article libre
                  </Button>
                  <Button 
                    type="button"
                    variant="gold" 
                    size="sm"
                    leftIcon={<ShoppingBag size={16} />}
                    onClick={() => {
                      setSelectedProduct(null);
                      setProductSearchTerm('');
                      setProductModalOpen(true);
                    }}
                  >
                    Sélectionner un produit
                  </Button>
                </div>
              </div>

              <div className="quote-create__items-wrapper">
                <div className="quote-create__items-table-container">
                  <table className="quote-create__items-table">
                    <thead>
                      <tr>
                        <th style={{ width: '35%' }}>Description</th>
                        <th style={{ width: '12%' }}>Qté</th>
                        <th style={{ width: '15%' }}>Prix HT</th>
                        <th style={{ width: '10%' }}>TVA %</th>
                        <th style={{ width: '15%' }}>Total HT</th>
                        <th style={{ width: '60px' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="quote-create__empty-items">
                            <Package size={32} />
                            <span>Aucun article ajouté</span>
                            <div className="quote-create__empty-actions">
                              <Button 
                                type="button"
                                variant="secondary" 
                                size="sm"
                                leftIcon={<Plus />}
                                onClick={addCustomItem}
                              >
                                Ajouter un article libre
                              </Button>
                              <Button 
                                type="button"
                                variant="gold" 
                                size="sm"
                                leftIcon={<ShoppingBag />}
                                onClick={() => setProductModalOpen(true)}
                              >
                                Sélectionner un produit
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        items.map((item, index) => (
                          <tr key={item.id}>
                            <td>
                              <input
                                type="text"
                                value={item.description}
                                onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                                placeholder="Description de l'article..."
                                className="quote-create__table-input"
                                required
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                value={item.quantity}
                                onChange={(e) => handleItemChange(index, 'quantity', parseFloat(e.target.value) || 0)}
                                min="1"
                                step="1"
                                className="quote-create__table-input quote-create__table-input--number"
                              />
                            </td>
                            <td>
                              <div className="quote-create__price-input">
                                <input
                                  type="number"
                                  value={item.price}
                                  onChange={(e) => handleItemChange(index, 'price', parseFloat(e.target.value) || 0)}
                                  min="0"
                                  step="0.01"
                                  className="quote-create__table-input quote-create__table-input--number"
                                />
                                <span className="quote-create__price-suffix">€</span>
                              </div>
                            </td>
                            <td>
                              <div className="quote-create__tva-input">
                                <input
                                  type="number"
                                  value={item.tva}
                                  onChange={(e) => handleItemChange(index, 'tva', parseFloat(e.target.value) || 0)}
                                  min="0"
                                  max="100"
                                  step="0.1"
                                  className="quote-create__table-input quote-create__table-input--number"
                                />
                                <span className="quote-create__tva-suffix">%</span>
                              </div>
                            </td>
                            <td className="quote-create__item-total">
                              <span className="quote-create__amount">
                                {formatCurrency((item.quantity || 0) * (item.price || 0))}
                              </span>
                            </td>
                            <td>
                              <button
                                type="button"
                                onClick={() => removeItem(index)}
                                className="quote-create__remove-btn"
                                title="Supprimer"
                              >
                                <Trash2 size={16} />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </Card>
          </div>

          {/* Sidebar with Totals */}
          <aside className="quote-create__sidebar">
            <Card className="quote-create__totals-card">
              <div className="quote-create__card-header">
                <Calculator size={20} />
                <h2>Récapitulatif</h2>
              </div>
              
              <div className="quote-create__totals">
                <div className="quote-create__total-row">
                  <span>Sous-total HT</span>
                  <span className="quote-create__amount">{formatCurrency(calculateSubtotal())}</span>
                </div>
                <div className="quote-create__total-row">
                  <span>TVA</span>
                  <span className="quote-create__amount">{formatCurrency(calculateTotalTva())}</span>
                </div>
                {formData.discount > 0 && (
                  <div className="quote-create__total-row quote-create__total-row--discount">
                    <span>
                      <Percent size={14} />
                      Remise ({formData.discount}%)
                    </span>
                    <span className="quote-create__amount">-{formatCurrency(calculateDiscountAmount())}</span>
                  </div>
                )}
                <div className="quote-create__total-divider"></div>
                <div className="quote-create__total-row quote-create__total-row--grand">
                  <span>Total TTC</span>
                  <span className="quote-create__amount quote-create__amount--grand">
                    {formatCurrency(calculateTotal())}
                  </span>
                </div>
              </div>
            </Card>

            {/* Action Buttons */}
            <div className="quote-create__actions">
              <Button
                type="button"
                variant="secondary"
                fullWidth
                leftIcon={<Save />}
                onClick={(e) => handleSubmit(e, true)}
                disabled={submitting}
                loading={submitting}
              >
                Enregistrer brouillon
              </Button>
              <Button
                type="submit"
                variant="gold"
                fullWidth
                leftIcon={<Send />}
                disabled={submitting}
                loading={submitting}
              >
                {isEditMode ? 'Mettre à jour' : 'Créer le devis'}
              </Button>
            </div>

            {/* Quick Insights */}
            <Card className="quote-create__insights">
              <div className="quote-create__card-header">
                <FileText size={18} />
                <h2>Aperçu rapide</h2>
              </div>
              <div className="quote-create__insight-grid">
                <div className="quote-create__insight-item">
                  <span>Statut</span>
                  <Badge variant={isEditMode ? 'primary' : 'gold'} size="sm" dot>
                    {isEditMode ? 'Modification' : 'Nouveau'}
                  </Badge>
                </div>
                <div className="quote-create__insight-item">
                  <span>Articles</span>
                  <span className="quote-create__insight-value">{items.length}</span>
                </div>
                <div className="quote-create__insight-item">
                  <span>Client</span>
                  <span className="quote-create__insight-value">
                    {selectedClient ? `${selectedClient.nom}` : '—'}
                  </span>
                </div>
                <div className="quote-create__insight-item">
                  <span>Validité</span>
                  <span className="quote-create__insight-value">
                    {formData.valid_until ? new Date(formData.valid_until).toLocaleDateString('fr-FR') : '—'}
                  </span>
                </div>
              </div>
            </Card>
          </aside>
        </div>
      </form>

      {/* Client Selection Modal */}
      <Modal
        isOpen={clientModalOpen}
        onClose={() => {
          setClientModalOpen(false);
          setClientSearchTerm('');
        }}
        title="Sélectionner un client"
        size="lg"
      >
        <Modal.Body>
          <div className="client-modal-content">
            <div className="client-modal-search">
              <div className="quote-create__search-input-wrapper">
                <input
                  type="text"
                  className="quote-create__search-input"
                  placeholder="Rechercher par nom, société ou email..."
                  value={clientSearchTerm}
                  onChange={(e) => setClientSearchTerm(e.target.value)}
                  autoFocus
                />
                {clientSearchTerm && (
                  <button 
                    type="button" 
                    className="quote-create__search-clear"
                    onClick={() => setClientSearchTerm('')}
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>
            <div className="client-modal-list">
              {filteredClients.length > 0 ? (
                filteredClients.map(client => (
                  <div
                    key={client.id}
                    className="client-modal-item"
                    onClick={() => handleClientSelect(client)}
                  >
                    <div className="client-modal-avatar">
                      {client.nom?.charAt(0).toUpperCase()}
                    </div>
                    <div className="client-modal-info">
                      <div className="client-modal-name">
                        {client.nom} {client.prenom || ''}
                      </div>
                      <div className="client-modal-details">
                        {client.societe && <span className="client-societe">{client.societe}</span>}
                        {client.email && <span className="client-email">{client.email}</span>}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="client-modal-empty">
                  <AlertCircle size={32} />
                  <p>Aucun client trouvé</p>
                  <Button variant="gold" onClick={() => navigate('/clients/new')}>
                    <UserPlus size={16} />
                    Créer un client
                  </Button>
                </div>
              )}
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="ghost" onClick={() => setClientModalOpen(false)}>
            Annuler
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Product Selection Modal */}
      <Modal
        isOpen={productModalOpen}
        onClose={() => {
          setProductModalOpen(false);
          setSelectedProduct(null);
          setProductSearchTerm('');
        }}
        title="Sélectionner un produit"
        size="lg"
      >
        <Modal.Body>
          <div className="product-modal-content">
            <div className="product-modal-search">
              <div className="quote-create__search-input-wrapper">
                <input
                  type="text"
                  className="quote-create__search-input"
                  placeholder="Rechercher un produit par nom ou référence..."
                  value={productSearchTerm}
                  onChange={(e) => setProductSearchTerm(e.target.value)}
                  autoFocus
                />
                {productSearchTerm && (
                  <button 
                    type="button" 
                    className="quote-create__search-clear"
                    onClick={() => setProductSearchTerm('')}
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </div>
            <div className="product-modal-list">
              {filteredProducts.length > 0 ? (
                filteredProducts.map(product => (
                  <div
                    key={product.id}
                    className={`product-modal-item ${selectedProduct?.id === product.id ? 'selected' : ''}`}
                    onClick={() => handleProductSelect(product)}
                  >
                    <div className="product-modal-info">
                      <div className="product-modal-name">{product.nom}</div>
                      <div className="product-modal-details">
                        {product.reference && <span className="product-ref">Réf: {product.reference}</span>}
                        {product.stock !== undefined && (
                          <span className={`product-stock ${product.stock <= 5 ? 'low-stock' : ''}`}>
                            Stock: {product.stock}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="product-modal-price">
                      {formatCurrency(product.prix)}
                    </div>
                    {selectedProduct?.id === product.id && (
                      <Check size={20} className="product-modal-check" />
                    )}
                  </div>
                ))
              ) : (
                <div className="product-modal-empty">
                  <Package size={32} />
                  <p>Aucun produit trouvé</p>
                  <Button variant="gold" onClick={() => navigate('/products/new')}>
                    <Plus size={16} />
                    Créer un produit
                  </Button>
                </div>
              )}
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <div className="product-modal-footer">
            <Button variant="ghost" onClick={() => setProductModalOpen(false)}>
              Annuler
            </Button>
            <Button 
              variant="gold" 
              onClick={addProductToQuote}
              disabled={!selectedProduct}
              leftIcon={<Plus />}
            >
              Ajouter au devis
            </Button>
          </div>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default QuoteCreate;