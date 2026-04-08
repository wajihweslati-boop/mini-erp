import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  FileText, User, Package, Plus, Trash2, Save, Send, 
  Calculator, Calendar, Building2, Mail, Phone, MapPin,
  Percent, AlertCircle, Check, ChevronDown, UserPlus
} from 'lucide-react';
import { quoteService } from '../../services/quoteService';
import { clientService } from '../../services/clientService';
import { productService } from '../../services/productService';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Input, { Textarea, Select, SearchInput } from '../../components/ui/Input';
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
  
  // Client search state
  const [clientSearch, setClientSearch] = useState('');
  const [clientDropdownOpen, setClientDropdownOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState(null);
  const clientSearchRef = useRef(null);
  
  const [items, setItems] = useState([{ product_id: '', description: '', quantity: 1, price: 0, tva: 20 }]);
  const [formData, setFormData] = useState({
    client_id: '',
    valid_until: '',
    notes: '',
    discount: 0
  });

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
      setClients(clientsRes?.data || []);
      setProducts(productsRes?.data || []);
      
      // Load quote data if editing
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

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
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
        newItems[index].description = product.nom || product.name || '';
        newItems[index].price = product.prix ?? product.price ?? 0;
        newItems[index].tva = product.tva || 20;
      }
    }
    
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

  const calculateTotals = () => {
    let subtotal = 0;
    let totalTva = 0;
    items.forEach(item => {
      if (item.quantity && item.price) {
        const itemTotal = parseFloat(item.quantity) * parseFloat(item.price);
        subtotal += itemTotal;
        totalTva += itemTotal * (parseFloat(item.tva) || 20) / 100;
      }
    });
    const discount = (subtotal * parseFloat(formData.discount || 0)) / 100;
    return { subtotal, totalTva, discount, total: subtotal + totalTva - discount };
  };

  const handleSubmit = async (e, asDraft = false) => {
    e?.preventDefault();
    setIsSubmitted(true);
    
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

  const totals = calculateTotals();
  const clientError = isSubmitted && !formData.client_id ? 'Sélectionnez un client' : '';

  if (loading) {
    return (
      <div className="quote-create-loading">
        <Spinner size="large" />
        <p>Chargement des données...</p>
      </div>
    );
  }

  return (
    <div className="quote-create">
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
          <Button 
            variant="secondary" 
            onClick={() => navigate('/quotes')}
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

      <form onSubmit={handleSubmit} className="quote-create__form" data-submitted={isSubmitted}>
        <div className="quote-create__layout">
          {/* Main Content */}
          <div className="quote-create__main">
            {/* Client Selection Section */}
            <Card className="quote-create__card">
              <div className="quote-create__card-header">
                <User size={20} />
                <h2>Client</h2>
                <span className="quote-create__required">*</span>
              </div>
              
              <div className="quote-create__client-section">
                <div className="quote-create__client-search" ref={clientSearchRef}>
                  <div className={`quote-create__search-field ${clientSearch ? 'has-value' : ''}`}>
                    <SearchInput
                      value={clientSearch}
                      placeholder="Rechercher un client par nom, société ou email..."
                      onChange={(e) => {
                        setClientSearch(e.target.value);
                        setClientDropdownOpen(true);
                        if (!e.target.value) clearClientSelection();
                      }}
                      onFocus={() => setClientDropdownOpen(true)}
                      onClear={() => {
                        clearClientSelection();
                        setClientDropdownOpen(true);
                      }}
                      error={clientError}
                      fullWidth
                      className="quote-create__search-input"
                    />
                    <ChevronDown 
                      size={18} 
                      className={`quote-create__dropdown-arrow ${clientDropdownOpen ? 'open' : ''}`} 
                    />
                  </div>
                  
                  {clientDropdownOpen && (
                    <div className="quote-create__client-dropdown">
                      <div className="quote-create__dropdown-header">
                        <span>{filteredClients.length} client(s) trouvé(s)</span>
                        <button 
                          type="button" 
                          className="quote-create__new-client-btn"
                          onClick={() => navigate('/clients/new')}
                        >
                          <UserPlus size={14} />
                          Nouveau client
                        </button>
                      </div>
                      <div className="quote-create__client-list">
                        {filteredClients.length > 0 ? (
                          filteredClients.map(client => (
                            <div
                              key={client.id}
                              className={`quote-create__client-option ${selectedClient?.id === client.id ? 'selected' : ''}`}
                              onClick={() => handleClientSelect(client)}
                            >
                              <div className="quote-create__client-avatar">
                                {client.nom?.charAt(0).toUpperCase()}
                              </div>
                              <div className="quote-create__client-info">
                                <span className="quote-create__client-name">
                                  {client.nom} {client.prenom}
                                </span>
                                <span className="quote-create__client-detail">
                                  {client.societe || client.email}
                                </span>
                              </div>
                              {selectedClient?.id === client.id && (
                                <Check size={16} className="quote-create__client-check" />
                              )}
                            </div>
                          ))
                        ) : (
                          <div className="quote-create__no-clients">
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
                  <div className="quote-create__selected-client">
                    <div className="quote-create__selected-client-header">
                      <div className="quote-create__selected-client-avatar">
                        {selectedClient.nom?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h3>{selectedClient.nom} {selectedClient.prenom}</h3>
                        {selectedClient.societe && (
                          <span className="quote-create__company">
                            <Building2 size={14} />
                            {selectedClient.societe}
                          </span>
                        )}
                      </div>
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
                  className="quote-create__field"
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
                  className="quote-create__field quote-create__field--number"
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
                className="quote-create__field"
              />
            </Card>

            {/* Line Items */}
            <Card className="quote-create__card">
              <div className="quote-create__card-header quote-create__card-header--split">
                <div className="quote-create__card-title">
                  <Package size={20} />
                  <h2>Articles & Services</h2>
                  <span className="quote-create__required">*</span>
                </div>
                <Button
                  type="button"
                  variant="gold"
                  size="sm"
                  leftIcon={<Plus />}
                  onClick={addItem}
                  className="quote-create__add-item-btn"
                >
                  Ajouter
                </Button>
              </div>
              
              <div className="quote-create__items-wrapper">
                <div className="quote-create__items-table-container">
                  <table className="quote-create__items-table">
                    <thead>
                      <tr>
                        <th style={{ width: '20%' }}>Produit</th>
                        <th style={{ width: '30%' }}>Description</th>
                        <th style={{ width: '12%' }}>Qté</th>
                        <th style={{ width: '15%' }}>Prix Unit.</th>
                        <th style={{ width: '10%' }}>TVA %</th>
                        <th style={{ width: '13%' }}>Total HT</th>
                        <th style={{ width: '60px' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, index) => (
                        <tr key={index} className="quote-create__item-row">
                          <td>
                            <Select
                              value={item.product_id}
                              onChange={(e) => handleItemChange(index, 'product_id', e.target.value)}
                              size="sm"
                              fullWidth
                              className="quote-create__table-input"
                            >
                              <option value="">Manuel</option>
                              {products.map(p => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                              ))}
                            </Select>
                          </td>
                          <td>
                            <Input
                              type="text"
                              value={item.description}
                              onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                              placeholder="Description de l'article..."
                              required
                              size="sm"
                              fullWidth
                              className="quote-create__table-input"
                            />
                          </td>
                          <td>
                            <Input
                              type="number"
                              value={item.quantity}
                              onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                              min="1"
                              step="1"
                              required
                              size="sm"
                              fullWidth
                              className="quote-create__table-input quote-create__table-input--number"
                            />
                          </td>
                          <td>
                            <Input
                              type="number"
                              value={item.price}
                              onChange={(e) => handleItemChange(index, 'price', e.target.value)}
                              min="0"
                              step="0.01"
                              placeholder="0.00"
                              required
                              size="sm"
                              fullWidth
                              className="quote-create__table-input quote-create__table-input--number"
                            />
                          </td>
                          <td>
                            <Input
                              type="number"
                              value={item.tva}
                              onChange={(e) => handleItemChange(index, 'tva', e.target.value)}
                              min="0"
                              max="100"
                              step="0.01"
                              required
                              size="sm"
                              fullWidth
                              className="quote-create__table-input quote-create__table-input--number"
                            />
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
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Card>
          </div>

          {/* Sidebar with Totals */}
            <aside className="quote-create__sidebar">
              <Card className="quote-create__totals-card" accentColor="gold">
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

              <Card className="quote-create__card quote-create__insights">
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
    </div>
  );
};

export default QuoteCreate;
