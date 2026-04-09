import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  FileText, User, Package, Plus, Trash2, Save, Send, 
  Calculator, Calendar, Building2, Mail, Phone, MapPin,
  Search, X, Eye, Percent, AlertCircle, Check, ChevronDown,
  UserPlus, FileDown, Printer, Users, ShoppingBag
} from 'lucide-react';
import { clientService } from '../../services/clientService';
import { productService } from '../../services/productService';
import { invoiceService } from '../../services/invoiceService';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Modal from '../../components/ui/Modal';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import './InvoiceCreate.css';

const InvoiceCreate = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = Boolean(id);
  
  const [clients, setClients] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  
  // Client selection state
  const [selectedClient, setSelectedClient] = useState(null);
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [clientSearchTerm, setClientSearchTerm] = useState('');
  
  // Product selection state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  
  // Preview modal
  const [previewOpen, setPreviewOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    client_id: '',
    invoice_date: new Date().toISOString().split('T')[0],
    due_date: '',
    notes: '',
    discount: 0
  });
  
  const [items, setItems] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [clientsRes, productsRes] = await Promise.all([
        clientService.getAll(),
        productService.getAll()
      ]);
      setClients(clientsRes.data || []);
      setProducts(productsRes.data || []);
      
      // Load invoice data if editing
      if (isEditMode) {
        const invoiceRes = await invoiceService.getById(id);
        const invoice = invoiceRes.data;
        setFormData({
          client_id: invoice.client_id,
          invoice_date: invoice.invoice_date?.split('T')[0] || new Date().toISOString().split('T')[0],
          due_date: invoice.due_date?.split('T')[0] || '',
          notes: invoice.notes || '',
          discount: invoice.discount || 0
        });
        if (invoice.items?.length > 0) {
          setItems(invoice.items.map(item => ({
            id: item.id || Date.now() + Math.random(),
            product_id: item.product_id || '',
            description: item.description,
            quantity: item.quantity,
            price: item.price,
            tva: item.tva || 20
          })));
        }
        const client = clientsRes.data?.find(c => c.id === invoice.client_id);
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
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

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
  const addProductToInvoice = () => {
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
      
      const invoiceData = {
        client_id: formData.client_id,
        items: items.map(item => ({
          product_id: item.product_id || null,
          description: item.description,
          quantity: item.quantity,
          price: item.price,
          tva: item.tva || 20
        })),
        invoice_date: formData.invoice_date,
        due_date: formData.due_date,
        notes: formData.notes,
        discount: formData.discount || 0,
        status: asDraft ? 'draft' : 'pending'
      };
      
      if (isEditMode) {
        await invoiceService.update(id, invoiceData);
        showMessage('success', 'Facture mise à jour avec succès');
      } else {
        await invoiceService.create(invoiceData);
        showMessage('success', asDraft ? 'Brouillon enregistré' : 'Facture créée avec succès');
      }
      
      setTimeout(() => navigate('/invoices'), 1500);
      
    } catch (error) {
      console.error('Erreur facture:', error);
      const errorMessage = error.response?.data?.message || 'Erreur lors de l\'opération';
      showMessage('error', errorMessage);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="invoice-create-loading">
        <Spinner size="large" />
        <p>Chargement des données...</p>
      </div>
    );
  }

  return (
    <div className="invoice-create">
      <header className="invoice-create__header">
        <div className="invoice-create__header-left">
          <div className="invoice-create__icon">
            <FileText size={28} strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="invoice-create__title">
              {isEditMode ? 'Modifier la facture' : 'Nouvelle Facture'}
            </h1>
            <p className="invoice-create__subtitle">
              {isEditMode ? 'Modifiez les informations de la facture' : 'Créez une nouvelle facture professionnelle'}
            </p>
          </div>
        </div>
        <div className="invoice-create__header-actions">
          <Button variant="ghost" leftIcon={<Eye />} onClick={() => setPreviewOpen(true)}>
            Aperçu
          </Button>
          <Button variant="secondary" onClick={() => navigate('/invoices')}>
            Annuler
          </Button>
        </div>
      </header>

      {message.text && (
        <Message type={message.type} message={message.text} onClose={() => setMessage({ type: '', text: '' })} />
      )}

      <form onSubmit={handleSubmit} className="invoice-create__form">
        <div className="invoice-create__layout">
          <div className="invoice-create__main">
            {/* Client Selection Section - Avec bouton de sélection */}
            <Card className="invoice-create__card">
              <div className="invoice-create__card-header">
                <User size={20} />
                <h2>Client</h2>
                <span className="invoice-create__required">*</span>
              </div>
              
              <div className="invoice-create__client-section">
                {!selectedClient ? (
                  <button
                    type="button"
                    className="invoice-create__select-btn invoice-create__select-client-btn"
                    onClick={() => setClientModalOpen(true)}
                  >
                    <Users size={20} />
                    <span>Sélectionner un client</span>
                  </button>
                ) : (
                  <div className="invoice-create__selected-client">
                    <div className="invoice-create__selected-client-header">
                      <div className="invoice-create__selected-client-avatar">
                        {selectedClient.nom?.charAt(0).toUpperCase()}
                      </div>
                      <div className="invoice-create__selected-client-info">
                        <h3>{selectedClient.nom} {selectedClient.prenom || ''}</h3>
                        {selectedClient.societe && (
                          <span className="invoice-create__company">
                            <Building2 size={14} />
                            {selectedClient.societe}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="invoice-create__change-btn"
                        onClick={clearClientSelection}
                        title="Changer de client"
                      >
                        <X size={16} />
                      </button>
                    </div>
                    <div className="invoice-create__selected-client-details">
                      {selectedClient.email && (
                        <div className="invoice-create__detail-item">
                          <Mail size={14} />
                          <span>{selectedClient.email}</span>
                        </div>
                      )}
                      {selectedClient.telephone && (
                        <div className="invoice-create__detail-item">
                          <Phone size={14} />
                          <span>{selectedClient.telephone}</span>
                        </div>
                      )}
                      {selectedClient.adresse && (
                        <div className="invoice-create__detail-item">
                          <MapPin size={14} />
                          <span>{selectedClient.adresse}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </Card>

            {/* Invoice Details */}
            <Card className="invoice-create__card">
              <div className="invoice-create__card-header">
                <Calendar size={20} />
                <h2>Détails de la facture</h2>
              </div>
              
              <div className="invoice-create__details-grid">
                <div className="invoice-create__form-group">
                  <label>Date de facture</label>
                  <div className="invoice-create__input-wrapper">
                    <Calendar size={16} />
                    <input
                      type="date"
                      value={formData.invoice_date}
                      onChange={(e) => setFormData({ ...formData, invoice_date: e.target.value })}
                      className="invoice-create__input"
                    />
                  </div>
                </div>
                <div className="invoice-create__form-group">
                  <label>Date d'échéance</label>
                  <div className="invoice-create__input-wrapper">
                    <Calendar size={16} />
                    <input
                      type="date"
                      value={formData.due_date}
                      onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                      className="invoice-create__input"
                    />
                  </div>
                </div>
              </div>
            </Card>

            {/* Line Items - Avec bouton de sélection d'articles */}
            <Card className="invoice-create__card invoice-create__items-card">
              <div className="invoice-create__card-header">
                <Package size={20} />
                <h2>Articles</h2>
                <div className="invoice-create__item-buttons">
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

              <div className="invoice-create__items-table-wrapper">
                <table className="invoice-create__items-table">
                  <thead>
                    <tr>
                      <th className="col-description">Description</th>
                      <th className="col-quantity">Qté</th>
                      <th className="col-price">Prix HT</th>
                      <th className="col-tva">TVA</th>
                      <th className="col-total">Total HT</th>
                      <th className="col-actions"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, index) => (
                      <tr key={item.id}>
                        <td className="col-description">
                          <input
                            type="text"
                            value={item.description}
                            onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                            placeholder="Description de l'article"
                            className="invoice-create__input"
                            required
                          />
                        </td>
                        <td className="col-quantity">
                          <input
                            type="number"
                            value={item.quantity}
                            onChange={(e) => handleItemChange(index, 'quantity', parseInt(e.target.value) || 0)}
                            min="1"
                            step="1"
                            className="invoice-create__input invoice-create__input--number"
                          />
                        </td>
                        <td className="col-price">
                          <div className="invoice-create__input-with-suffix">
                            <input
                              type="number"
                              value={item.price}
                              onChange={(e) => handleItemChange(index, 'price', parseFloat(e.target.value) || 0)}
                              step="0.01"
                              min="0"
                              className="invoice-create__input invoice-create__input--number"
                            />
                            <span className="invoice-create__suffix">€</span>
                          </div>
                        </td>
                        <td className="col-tva">
                          <div className="invoice-create__input-with-suffix">
                            <input
                              type="number"
                              value={item.tva}
                              onChange={(e) => handleItemChange(index, 'tva', parseFloat(e.target.value) || 0)}
                              step="0.1"
                              min="0"
                              max="100"
                              className="invoice-create__input invoice-create__input--number"
                            />
                            <span className="invoice-create__suffix">%</span>
                          </div>
                        </td>
                        <td className="col-total">
                          <span className="invoice-create__line-total">
                            {formatCurrency(item.quantity * item.price)}
                          </span>
                        </td>
                        <td className="col-actions">
                          <button
                            type="button"
                            className="invoice-create__remove-btn"
                            onClick={() => removeItem(index)}
                            title="Supprimer l'article"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {items.length === 0 && (
                <div className="invoice-create__empty-items">
                  <Package size={48} strokeWidth={1} />
                  <p>Aucun article ajouté</p>
                  <div className="invoice-create__empty-actions">
                    <Button 
                      type="button"
                      variant="secondary" 
                      leftIcon={<Plus />}
                      onClick={addCustomItem}
                    >
                      Ajouter un article libre
                    </Button>
                    <Button 
                      type="button"
                      variant="gold" 
                      leftIcon={<ShoppingBag />}
                      onClick={() => setProductModalOpen(true)}
                    >
                      Sélectionner un produit
                    </Button>
                  </div>
                </div>
              )}
            </Card>

            {/* Notes */}
            <Card className="invoice-create__card">
              <div className="invoice-create__card-header">
                <FileText size={20} />
                <h2>Notes</h2>
              </div>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows="3"
                placeholder="Conditions de paiement, mentions légales, notes pour le client..."
                className="invoice-create__textarea"
              />
            </Card>
          </div>

          {/* Sidebar - Totals */}
          <aside className="invoice-create__sidebar">
            <Card className="invoice-create__totals-card">
              <div className="invoice-create__card-header">
                <Calculator size={20} />
                <h2>Récapitulatif</h2>
              </div>

              <div className="invoice-create__totals">
                <div className="invoice-create__total-row">
                  <span>Sous-total HT</span>
                  <span className="invoice-create__amount">{formatCurrency(calculateSubtotal())}</span>
                </div>
                <div className="invoice-create__total-row">
                  <span>TVA</span>
                  <span className="invoice-create__amount">{formatCurrency(calculateTotalTva())}</span>
                </div>
                <div className="invoice-create__total-row invoice-create__discount-row">
                  <div className="invoice-create__discount-label">
                    <Percent size={14} />
                    <span>Remise</span>
                    <input
                      type="number"
                      value={formData.discount}
                      onChange={(e) => setFormData({ ...formData, discount: parseFloat(e.target.value) || 0 })}
                      min="0"
                      max="100"
                      step="1"
                      className="invoice-create__discount-input"
                    />
                    <span className="invoice-create__percent">%</span>
                  </div>
                  <span className="invoice-create__amount invoice-create__amount--discount">
                    - {formatCurrency(calculateDiscountAmount())}
                  </span>
                </div>
                <div className="invoice-create__total-divider"></div>
                <div className="invoice-create__total-row invoice-create__grand-total">
                  <span>Total TTC</span>
                  <span className="invoice-create__amount invoice-create__amount--grand">
                    {formatCurrency(calculateTotal())}
                  </span>
                </div>
              </div>

              <div className="invoice-create__actions">
                <Button type="button" variant="secondary" fullWidth leftIcon={<Save />} onClick={(e) => handleSubmit(e, true)} loading={submitting}>
                  Enregistrer brouillon
                </Button>
                <Button type="submit" variant="primary" fullWidth leftIcon={<Send />} loading={submitting}>
                  {isEditMode ? 'Mettre à jour' : 'Créer la facture'}
                </Button>
              </div>
            </Card>

            <div className="invoice-create__quick-info">
              <div className="invoice-create__info-item">
                <span className="invoice-create__info-label">Articles</span>
                <span className="invoice-create__info-value">{items.length}</span>
              </div>
              <div className="invoice-create__info-item">
                <span className="invoice-create__info-label">Client</span>
                <span className="invoice-create__info-value">{selectedClient ? selectedClient.nom : '—'}</span>
              </div>
            </div>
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
              <div className="invoice-create__search-input-wrapper">
                <Search size={18} className="invoice-create__search-icon" />
                <input
                  type="text"
                  className="invoice-create__search-input"
                  placeholder="Rechercher par nom, société ou email..."
                  value={clientSearchTerm}
                  onChange={(e) => setClientSearchTerm(e.target.value)}
                  autoFocus
                />
                {clientSearchTerm && (
                  <button 
                    type="button" 
                    className="invoice-create__search-clear"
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
              <div className="invoice-create__search-input-wrapper">
                <Search size={18} className="invoice-create__search-icon" />
                <input
                  type="text"
                  className="invoice-create__search-input"
                  placeholder="Rechercher un produit par nom ou référence..."
                  value={productSearchTerm}
                  onChange={(e) => setProductSearchTerm(e.target.value)}
                  autoFocus
                />
                {productSearchTerm && (
                  <button 
                    type="button" 
                    className="invoice-create__search-clear"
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
              onClick={addProductToInvoice}
              disabled={!selectedProduct}
              leftIcon={<Plus />}
            >
              Ajouter à la facture
            </Button>
          </div>
        </Modal.Footer>
      </Modal>

      {/* Preview Modal */}
      <Modal isOpen={previewOpen} onClose={() => setPreviewOpen(false)} title="Aperçu de la facture" size="lg">
        <Modal.Body>
          <div className="invoice-preview">
            <div className="invoice-preview__header">
              <div className="invoice-preview__company">
                <h2>FACTURE</h2>
                <p className="invoice-preview__date">Date: {formData.invoice_date ? new Date(formData.invoice_date).toLocaleDateString('fr-FR') : '—'}</p>
                {formData.due_date && <p className="invoice-preview__due">Échéance: {new Date(formData.due_date).toLocaleDateString('fr-FR')}</p>}
              </div>
            </div>

            {selectedClient && (
              <div className="invoice-preview__client">
                <h3>Facturé à</h3>
                <p className="invoice-preview__client-name">{selectedClient.nom} {selectedClient.prenom || ''}</p>
                {selectedClient.societe && <p>{selectedClient.societe}</p>}
                {selectedClient.adresse && <p>{selectedClient.adresse}</p>}
                {selectedClient.email && <p>{selectedClient.email}</p>}
              </div>
            )}

            <table className="invoice-preview__table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Qté</th>
                  <th>Prix HT</th>
                  <th>TVA</th>
                  <th>Total HT</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx}>
                    <td>{item.description}</td>
                    <td className="text-center">{item.quantity}</td>
                    <td className="text-right">{formatCurrency(item.price)}</td>
                    <td className="text-center">{item.tva}%</td>
                    <td className="text-right">{formatCurrency(item.quantity * item.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="invoice-preview__totals">
              <div className="invoice-preview__total-row"><span>Sous-total HT</span><span>{formatCurrency(calculateSubtotal())}</span></div>
              <div className="invoice-preview__total-row"><span>TVA</span><span>{formatCurrency(calculateTotalTva())}</span></div>
              {formData.discount > 0 && <div className="invoice-preview__total-row discount"><span>Remise ({formData.discount}%)</span><span>- {formatCurrency(calculateDiscountAmount())}</span></div>}
              <div className="invoice-preview__total-row grand"><span>Total TTC</span><span>{formatCurrency(calculateTotal())}</span></div>
            </div>

            {formData.notes && (
              <div className="invoice-preview__notes"><h4>Notes</h4><p>{formData.notes}</p></div>
            )}
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="ghost" onClick={() => setPreviewOpen(false)}>Fermer</Button>
          <Button variant="secondary" leftIcon={<Printer />}>Imprimer</Button>
          <Button variant="primary" leftIcon={<FileDown />}>Télécharger PDF</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default InvoiceCreate;