// frontend/src/pages/invoiceCreate/InvoiceCreate.jsx
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  FileText, User, Package, Plus, Trash2, Save, Send, 
  Calculator, Calendar, Building2, Mail, Phone, MapPin,
  Search, X, Eye, Percent, AlertCircle, Check, ChevronDown,
  UserPlus, FileDown, Printer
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
  
  // Client search state
  const [clientSearch, setClientSearch] = useState('');
  const [clientDropdownOpen, setClientDropdownOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const clientSearchRef = useRef(null);
  
  // Product search state
  const [productSearches, setProductSearches] = useState({});
  const [productDropdowns, setProductDropdowns] = useState({});
  
  // Preview modal
  const [previewOpen, setPreviewOpen] = useState(false);
  
  const [formData, setFormData] = useState({
    client_id: '',
    invoice_date: new Date().toISOString().split('T')[0],
    due_date: '',
    notes: '',
    discount: 0
  });
  
  const [items, setItems] = useState([
    { product_id: '', description: '', quantity: 1, price: 0, tva: 20 }
  ]);

  useEffect(() => {
    loadData();
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (clientSearchRef.current && !clientSearchRef.current.contains(e.target)) {
        setClientDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [clientsRes, productsRes] = await Promise.all([
        clientService.getAll(),
        productService.getAll()
      ]);
      setClients(clientsRes.data);
      setProducts(productsRes.data);
      
      // Load invoice data if editing
      if (isEditMode) {
        const invoiceRes = await invoiceService.getById(id);
        const invoice = invoiceRes.data;
        setFormData({
          client_id: invoice.client_id,
          invoice_date: invoice.invoice_date?.split('T')[0] || '',
          due_date: invoice.due_date?.split('T')[0] || '',
          notes: invoice.notes || '',
          discount: invoice.discount || 0
        });
        if (invoice.items?.length > 0) {
          setItems(invoice.items.map(item => ({
            product_id: item.product_id || '',
            description: item.description,
            quantity: item.quantity,
            price: item.price,
            tva: item.tva || 20
          })));
        }
        const client = clientsRes.data.find(c => c.id === invoice.client_id);
        if (client) {
          setSelectedClient(client);
          setClientSearch(`${client.nom} ${client.prenom || ''}`);
        }
      }
    } catch (error) {
      showMessage('error', 'Erreur de chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  // Filtered clients based on search
  const filteredClients = useMemo(() => {
    if (!clientSearch) return clients;
    const search = clientSearch.toLowerCase();
    return clients.filter(client => 
      client.nom?.toLowerCase().includes(search) ||
      client.prenom?.toLowerCase().includes(search) ||
      client.societe?.toLowerCase().includes(search) ||
      client.email?.toLowerCase().includes(search)
    );
  }, [clients, clientSearch]);

  // Handle client selection
  const handleClientSelect = (client) => {
    setSelectedClient(client);
    setFormData({ ...formData, client_id: client.id });
    setClientSearch(`${client.nom} ${client.prenom || ''}`);
    setClientDropdownOpen(false);
  };

  // Clear client selection
  const clearClientSelection = () => {
    setSelectedClient(null);
    setFormData({ ...formData, client_id: '' });
    setClientSearch('');
  };

  const addItem = () => {
    setItems([...items, { product_id: '', description: '', quantity: 1, price: 0, tva: 20 }]);
  };

  const removeItem = (index) => {
    if (items.length === 1) {
      showMessage('warning', 'Vous devez avoir au moins un article');
      return;
    }
    const newItems = items.filter((_, i) => i !== index);
    setItems(newItems);
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...items];
    newItems[index][field] = value;
    
    if (field === 'product_id' && value) {
      const product = products.find(p => p.id === parseInt(value));
      if (product) {
        newItems[index].description = product.nom;
        newItems[index].price = product.prix;
        newItems[index].tva = product.tva || 20;
      }
    }
    
    setItems(newItems);
  };

  // Handle product selection from dropdown
  const handleProductSelect = (index, product) => {
    const newItems = [...items];
    newItems[index] = {
      ...newItems[index],
      product_id: product.id,
      description: product.nom,
      price: product.prix,
      tva: product.tva || 20
    };
    setItems(newItems);
    setProductSearches({ ...productSearches, [index]: '' });
    setProductDropdowns({ ...productDropdowns, [index]: false });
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
    
    // Validation
    if (!formData.client_id) {
      showMessage('error', 'Veuillez sélectionner un client');
      return;
    }
    
    if (items.length === 0 || !items[0].description) {
      showMessage('error', 'Ajoutez au moins un article');
      return;
    }

    const invalidItems = items.filter(item => !item.description);
    if (invalidItems.length > 0) {
      showMessage('error', 'Tous les articles doivent avoir une description');
      return;
    }

    const invalidQty = items.filter(item => item.quantity <= 0);
    if (invalidQty.length > 0) {
      showMessage('error', 'Les quantités doivent être supérieures à 0');
      return;
    }

    const invalidPrice = items.filter(item => item.price <= 0);
    if (invalidPrice.length > 0) {
      showMessage('error', 'Les prix doivent être supérieurs à 0');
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
      {/* Page Header */}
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
          <Button 
            variant="ghost" 
            leftIcon={<Eye />}
            onClick={() => setPreviewOpen(true)}
          >
            Aperçu
          </Button>
          <Button 
            variant="secondary" 
            onClick={() => navigate('/invoices')}
          >
            Annuler
          </Button>
        </div>
      </header>

      {/* Messages */}
      {message.text && (
        <Message
          type={message.type}
          message={message.text}
          onClose={() => setMessage({ type: '', text: '' })}
        />
      )}

      <form onSubmit={handleSubmit} className="invoice-create__form">
        <div className="invoice-create__layout">
          {/* Main Content */}
          <div className="invoice-create__main">
            {/* Client Selection Section */}
            <Card className="invoice-create__card">
              <div className="invoice-create__card-header">
                <User size={20} />
                <h2>Client</h2>
                <span className="invoice-create__required">*</span>
              </div>
              
              <div className="invoice-create__client-section">
                <div className="invoice-create__client-search" ref={clientSearchRef}>
                  <div className="invoice-create__search-input-wrapper">
                    <Search size={18} className="invoice-create__search-icon" />
                    <input
                      type="text"
                      className="invoice-create__search-input"
                      placeholder="Rechercher un client par nom, société ou email..."
                      value={clientSearch}
                      onChange={(e) => {
                        setClientSearch(e.target.value);
                        setClientDropdownOpen(true);
                        if (!e.target.value) clearClientSelection();
                      }}
                      onFocus={() => setClientDropdownOpen(true)}
                    />
                    {clientSearch && (
                      <button 
                        type="button" 
                        className="invoice-create__search-clear"
                        onClick={clearClientSelection}
                      >
                        <X size={16} />
                      </button>
                    )}
                    <ChevronDown 
                      size={18} 
                      className={`invoice-create__dropdown-arrow ${clientDropdownOpen ? 'open' : ''}`} 
                    />
                  </div>
                  
                  {clientDropdownOpen && (
                    <div className="invoice-create__client-dropdown">
                      <div className="invoice-create__dropdown-header">
                        <span>{filteredClients.length} client(s) trouvé(s)</span>
                        <button 
                          type="button" 
                          className="invoice-create__new-client-btn"
                          onClick={() => navigate('/clients/new')}
                        >
                          <UserPlus size={14} />
                          Nouveau client
                        </button>
                      </div>
                      <div className="invoice-create__client-list">
                        {filteredClients.length > 0 ? (
                          filteredClients.map(client => (
                            <div
                              key={client.id}
                              className={`invoice-create__client-option ${selectedClient?.id === client.id ? 'selected' : ''}`}
                              onClick={() => handleClientSelect(client)}
                            >
                              <div className="invoice-create__client-avatar">
                                {client.nom?.charAt(0).toUpperCase()}
                              </div>
                              <div className="invoice-create__client-info">
                                <span className="invoice-create__client-name">
                                  {client.nom} {client.prenom}
                                </span>
                                <span className="invoice-create__client-detail">
                                  {client.societe || client.email}
                                </span>
                              </div>
                              {selectedClient?.id === client.id && (
                                <Check size={16} className="invoice-create__client-check" />
                              )}
                            </div>
                          ))
                        ) : (
                          <div className="invoice-create__no-clients">
                            <AlertCircle size={20} />
                            <span>Aucun client trouvé</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Selected Client Card */}
                {selectedClient && (
                  <div className="invoice-create__selected-client">
                    <div className="invoice-create__selected-client-header">
                      <div className="invoice-create__selected-client-avatar">
                        {selectedClient.nom?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3>{selectedClient.nom} {selectedClient.prenom}</h3>
                        {selectedClient.societe && (
                          <span className="invoice-create__company">
                            <Building2 size={14} />
                            {selectedClient.societe}
                          </span>
                        )}
                      </div>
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
                      placeholder="30 jours après facturation"
                    />
                  </div>
                </div>
              </div>
            </Card>

            {/* Line Items */}
            <Card className="invoice-create__card invoice-create__items-card">
              <div className="invoice-create__card-header">
                <Package size={20} />
                <h2>Articles</h2>
                <Button 
                  type="button"
                  variant="gold" 
                  size="sm"
                  leftIcon={<Plus size={16} />}
                  onClick={addItem}
                  className="invoice-create__add-item-btn"
                >
                  Ajouter
                </Button>
              </div>

              <div className="invoice-create__items-table-wrapper">
                <table className="invoice-create__items-table">
                  <thead>
                    <tr>
                      <th className="col-product">Produit</th>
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
                      <tr key={index} className={index % 2 === 1 ? 'zebra' : ''}>
                        <td className="col-product">
                          <select
                            value={item.product_id}
                            onChange={(e) => handleItemChange(index, 'product_id', e.target.value)}
                            className="invoice-create__select"
                          >
                            <option value="">Sélectionner...</option>
                            {products.map(p => (
                              <option key={p.id} value={p.id}>{p.nom}</option>
                            ))}
                          </select>
                        </td>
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
                              className="invoice-create__input invoice-create__input--number invoice-create__input--tva"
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

              {/* Empty state */}
              {items.length === 0 && (
                <div className="invoice-create__empty-items">
                  <Package size={48} strokeWidth={1} />
                  <p>Aucun article ajouté</p>
                  <Button 
                    type="button"
                    variant="gold" 
                    leftIcon={<Plus />}
                    onClick={addItem}
                  >
                    Ajouter un article
                  </Button>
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
                  <span className="invoice-create__amount">
                    {formatCurrency(calculateSubtotal())}
                  </span>
                </div>
                
                <div className="invoice-create__total-row">
                  <span>TVA</span>
                  <span className="invoice-create__amount">
                    {formatCurrency(calculateTotalTva())}
                  </span>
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

              {/* Action Buttons */}
              <div className="invoice-create__actions">
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  leftIcon={<Save />}
                  onClick={(e) => handleSubmit(e, true)}
                  loading={submitting}
                >
                  Enregistrer brouillon
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  leftIcon={<Send />}
                  loading={submitting}
                >
                  {isEditMode ? 'Mettre à jour' : 'Créer la facture'}
                </Button>
              </div>
            </Card>

            {/* Quick Info */}
            <div className="invoice-create__quick-info">
              <div className="invoice-create__info-item">
                <span className="invoice-create__info-label">Articles</span>
                <span className="invoice-create__info-value">{items.length}</span>
              </div>
              <div className="invoice-create__info-item">
                <span className="invoice-create__info-label">Client</span>
                <span className="invoice-create__info-value">
                  {selectedClient ? selectedClient.nom : '—'}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </form>

      {/* Preview Modal */}
      <Modal
        isOpen={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Aperçu de la facture"
        size="lg"
      >
        <Modal.Body>
          <div className="invoice-preview">
            <div className="invoice-preview__header">
              <div className="invoice-preview__company">
                <h2>FACTURE</h2>
                <p className="invoice-preview__date">
                  Date: {formData.invoice_date ? new Date(formData.invoice_date).toLocaleDateString('fr-FR') : '—'}
                </p>
                {formData.due_date && (
                  <p className="invoice-preview__due">
                    Échéance: {new Date(formData.due_date).toLocaleDateString('fr-FR')}
                  </p>
                )}
              </div>
            </div>

            {selectedClient && (
              <div className="invoice-preview__client">
                <h3>Facturé à</h3>
                <p className="invoice-preview__client-name">
                  {selectedClient.nom} {selectedClient.prenom}
                </p>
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
                {items.filter(item => item.description).map((item, index) => (
                  <tr key={index}>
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
              <div className="invoice-preview__total-row">
                <span>Sous-total HT</span>
                <span>{formatCurrency(calculateSubtotal())}</span>
              </div>
              <div className="invoice-preview__total-row">
                <span>TVA</span>
                <span>{formatCurrency(calculateTotalTva())}</span>
              </div>
              {formData.discount > 0 && (
                <div className="invoice-preview__total-row discount">
                  <span>Remise ({formData.discount}%)</span>
                  <span>- {formatCurrency(calculateDiscountAmount())}</span>
                </div>
              )}
              <div className="invoice-preview__total-row grand">
                <span>Total TTC</span>
                <span>{formatCurrency(calculateTotal())}</span>
              </div>
            </div>

            {formData.notes && (
              <div className="invoice-preview__notes">
                <h4>Notes</h4>
                <p>{formData.notes}</p>
              </div>
            )}
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="ghost" onClick={() => setPreviewOpen(false)}>
            Fermer
          </Button>
          <Button variant="secondary" leftIcon={<Printer />}>
            Imprimer
          </Button>
          <Button variant="primary" leftIcon={<FileDown />}>
            Télécharger PDF
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default InvoiceCreate;