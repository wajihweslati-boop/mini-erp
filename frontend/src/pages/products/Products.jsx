import React, { useState, useEffect, useRef } from 'react';
import { 
  Package, 
  PackagePlus, 
  Search, 
  Edit, 
  Trash2, 
  Tag, 
  DollarSign, 
  AlertTriangle,
  FileSpreadsheet,
  Download,
  Upload,
  ChevronUp,
  ChevronDown,
  X,
  CheckCircle,
  XCircle,
  Boxes,
  Hash,
  Percent,
  FileText
} from 'lucide-react';
import { productService } from '../../services/productService';
import { importService } from '../../services/importService';
import { exportToExcel } from '../../services/exportService';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Card from '../../components/ui/Card';
import Modal from '../../components/ui/Modal';
import { Input, Textarea, Select, SearchInput } from '../../components/ui/Input';
import './Products.css';

const Products = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [sortField, setSortField] = useState('nom');
  const [sortOrder, setSortOrder] = useState('asc');
  const [showConfirm, setShowConfirm] = useState(false);
  const [productToDelete, setProductToDelete] = useState(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef(null);
  const [formData, setFormData] = useState({
    nom: '',
    description: '',
    prix: '',
    tva: 19,
    stock: 0,
    reference: '',
    actif: true
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const response = await productService.getAll();
      setProducts(response.data);
    } catch (error) {
      showMessage('error', 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  // ========== RECHERCHE ==========
  const filteredBySearch = products.filter(product =>
    product.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.reference?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // ========== FILTRE PAR STATUT ==========
  const filteredByStatus = filteredBySearch.filter(product => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'active') return product.actif === true;
    if (statusFilter === 'inactive') return product.actif === false;
    return true;
  });

  // ========== FILTRE PAR STOCK ==========
  const filteredByStock = filteredByStatus.filter(product => {
    if (stockFilter === 'all') return true;
    if (stockFilter === 'low') return product.stock <= 5;
    if (stockFilter === 'normal') return product.stock > 5;
    return true;
  });

  // ========== TRI ==========
  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const sortedProducts = [...filteredByStock].sort((a, b) => {
    let aVal = a[sortField] !== undefined ? a[sortField] : '';
    let bVal = b[sortField] !== undefined ? b[sortField] : '';
    
    if (sortField === 'prix' || sortField === 'stock') {
      aVal = parseFloat(aVal) || 0;
      bVal = parseFloat(bVal) || 0;
    } else if (typeof aVal === 'string') {
      aVal = aVal.toLowerCase();
      bVal = bVal.toLowerCase();
    }
    
    if (sortOrder === 'asc') {
      return aVal > bVal ? 1 : -1;
    } else {
      return aVal < bVal ? 1 : -1;
    }
  });

  // ========== EXPORT EXCEL ==========
  const handleExportExcel = () => {
    const exportData = sortedProducts.map(product => ({
      'Nom': product.nom,
      'Description': product.description || '-',
      'Prix HT': product.prix + ' €',
      'TVA': product.tva + '%',
      'Prix TTC': (product.prix * (1 + product.tva / 100)).toFixed(2) + ' €',
      'Stock': product.stock,
      'Statut Stock': product.stock <= 5 ? 'Stock faible' : 'Normal',
      'Référence': product.reference || '-',
      'Statut': product.actif ? 'Actif' : 'Inactif'
    }));
    exportToExcel(exportData, 'produits');
    showMessage('success', 'Export Excel réussi');
  };

  // ========== IMPORT EXCEL ==========
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImporting(true);
    try {
      const results = await importService.importProducts(file);
      if (results.errors.length > 0) {
        showMessage('warning', `${results.success.length} produits importés, ${results.errors.length} erreurs`);
      } else {
        showMessage('success', `${results.success.length} produits importés avec succès`);
      }
      loadProducts();
    } catch (error) {
      showMessage('error', 'Erreur lors de l\'import');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // ========== SUPPRESSION AVEC CONFIRMATION ==========
  const confirmDelete = (id) => {
    setProductToDelete(id);
    setShowConfirm(true);
  };

  const handleDelete = async () => {
    if (!productToDelete) return;
    try {
      await productService.delete(productToDelete);
      showMessage('success', 'Produit supprimé');
      loadProducts();
    } catch (error) {
      showMessage('error', 'Erreur de suppression');
    } finally {
      setShowConfirm(false);
      setProductToDelete(null);
    }
  };

  const resetForm = () => {
    setFormData({
      nom: '',
      description: '',
      prix: '',
      tva: 19,
      stock: 0,
      reference: '',
      actif: true
    });
    setErrors({});
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (product) => {
    setFormData({
      nom: product.nom,
      description: product.description || '',
      prix: product.prix,
      tva: product.tva,
      stock: product.stock,
      reference: product.reference || '',
      actif: product.actif
    });
    setEditingId(product.id);
    setShowForm(true);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.nom?.trim()) newErrors.nom = 'Nom requis';
    if (!formData.prix) newErrors.prix = 'Prix requis';
    else if (isNaN(formData.prix) || formData.prix <= 0) newErrors.prix = 'Prix invalide';
    if (formData.stock && isNaN(formData.stock)) newErrors.stock = 'Stock invalide';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      if (editingId) {
        await productService.update(editingId, formData);
        showMessage('success', 'Produit modifié avec succès');
      } else {
        await productService.create(formData);
        showMessage('success', 'Produit créé avec succès');
      }
      resetForm();
      loadProducts();
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Erreur');
    }
  };

  const calculateTTC = (prix, tva) => {
    return (prix * (1 + tva / 100)).toFixed(2);
  };

  const isLowStock = (stock) => stock <= 5;
  const isOutOfStock = (stock) => stock === 0;

  // Get stock badge variant
  const getStockBadge = (stock) => {
    if (isOutOfStock(stock)) {
      return { variant: 'danger', label: 'Rupture', icon: XCircle };
    }
    if (isLowStock(stock)) {
      return { variant: 'warning', label: 'Stock faible', icon: AlertTriangle };
    }
    return { variant: 'success', label: 'En stock', icon: CheckCircle };
  };

  if (loading) return <Spinner size="large" text="Chargement des produits..." />;

  return (
    <div className="products-page">
      {/* Page Header */}
      <div className="products-header">
        <div className="products-header__content">
          <div className="products-header__icon">
            <Package size={28} />
          </div>
          <div className="products-header__text">
            <h1 className="products-header__title">Produits</h1>
            <p className="products-header__subtitle">Gérez votre catalogue de produits et suivez les stocks</p>
          </div>
        </div>
        <div className="products-header__actions">
          <Button 
            variant="ghost" 
            leftIcon={<Upload />}
            onClick={handleImportClick} 
            disabled={importing}
          >
            Importer
          </Button>
          <Button 
            variant="secondary" 
            leftIcon={<Download />}
            onClick={handleExportExcel}
          >
            Exporter
          </Button>
          <Button 
            variant="primary" 
            leftIcon={<PackagePlus />}
            onClick={() => { resetForm(); setShowForm(true); }}
          >
            Nouveau produit
          </Button>
        </div>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".xlsx, .xls, .csv"
          style={{ display: 'none' }}
        />
      </div>

      {/* Stats Cards */}
      <div className="products-stats">
        <Card variant="outlined" padding="sm" className="products-stat-card">
          <div className="products-stat-content">
            <div className="products-stat-icon products-stat-icon--primary">
              <Boxes size={20} />
            </div>
            <div className="products-stat-info">
              <span className="products-stat-value">{products.length}</span>
              <span className="products-stat-label">Total produits</span>
            </div>
          </div>
        </Card>
        <Card variant="outlined" padding="sm" className="products-stat-card">
          <div className="products-stat-content">
            <div className="products-stat-icon products-stat-icon--success">
              <CheckCircle size={20} />
            </div>
            <div className="products-stat-info">
              <span className="products-stat-value">{products.filter(p => p.actif).length}</span>
              <span className="products-stat-label">Actifs</span>
            </div>
          </div>
        </Card>
        <Card variant="outlined" padding="sm" className="products-stat-card">
          <div className="products-stat-content">
            <div className="products-stat-icon products-stat-icon--warning">
              <AlertTriangle size={20} />
            </div>
            <div className="products-stat-info">
              <span className="products-stat-value">{products.filter(p => p.stock > 0 && p.stock <= 5).length}</span>
              <span className="products-stat-label">Stock faible</span>
            </div>
          </div>
        </Card>
        <Card variant="outlined" padding="sm" className="products-stat-card">
          <div className="products-stat-content">
            <div className="products-stat-icon products-stat-icon--danger">
              <XCircle size={20} />
            </div>
            <div className="products-stat-info">
              <span className="products-stat-value">{products.filter(p => p.stock === 0).length}</span>
              <span className="products-stat-label">Rupture</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Search & Filters */}
      <Card className="products-filters-card">
        <div className="products-filters">
          <div className="products-search">
            <SearchInput
              placeholder="Rechercher par nom ou référence..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onClear={() => setSearchTerm('')}
              fullWidth
            />
            {searchTerm && (
              <span className="products-search-count">
                {filteredBySearch.length} résultat(s)
              </span>
            )}
          </div>
          
          <div className="products-filter-group">
            <div className="products-filter-buttons">
              <button 
                className={`products-filter-btn ${statusFilter === 'all' ? 'products-filter-btn--active' : ''}`}
                onClick={() => setStatusFilter('all')}
              >
                Tous
              </button>
              <button 
                className={`products-filter-btn ${statusFilter === 'active' ? 'products-filter-btn--active' : ''}`}
                onClick={() => setStatusFilter('active')}
              >
                <CheckCircle size={14} />
                Actifs
              </button>
              <button 
                className={`products-filter-btn ${statusFilter === 'inactive' ? 'products-filter-btn--active' : ''}`}
                onClick={() => setStatusFilter('inactive')}
              >
                <XCircle size={14} />
                Inactifs
              </button>
            </div>
            
            <button 
              className={`products-filter-btn products-filter-btn--stock ${stockFilter === 'low' ? 'products-filter-btn--low-stock' : ''}`}
              onClick={() => setStockFilter(stockFilter === 'low' ? 'all' : 'low')}
            >
              <AlertTriangle size={14} />
              Stock faible
            </button>
          </div>
        </div>
      </Card>

      {/* Message */}
      {message.text && (
        <Message
          type={message.type}
          message={message.text}
          onClose={() => setMessage({ type: '', text: '' })}
        />
      )}

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        title="Confirmer la suppression"
        size="sm"
      >
        <Modal.Body>
          <div className="products-confirm-content">
            <div className="products-confirm-icon">
              <Trash2 size={24} />
            </div>
            <p>Êtes-vous sûr de vouloir supprimer ce produit ? Cette action est irréversible.</p>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="ghost" onClick={() => setShowConfirm(false)}>
            Annuler
          </Button>
          <Button variant="danger" onClick={handleDelete}>
            Supprimer
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Product Form Modal */}
      <Modal
        isOpen={showForm}
        onClose={resetForm}
        title={editingId ? 'Modifier le produit' : 'Nouveau produit'}
        size="lg"
      >
        <form onSubmit={handleSubmit}>
          <Modal.Body>
            <div className="products-form">
              <div className="products-form__row">
                <Input
                  label="Nom du produit"
                  name="nom"
                  value={formData.nom}
                  onChange={handleChange}
                  error={errors.nom}
                  required
                  leftIcon={Package}
                  fullWidth
                />
                <Input
                  label="Référence"
                  name="reference"
                  value={formData.reference}
                  onChange={handleChange}
                  leftIcon={Hash}
                  fullWidth
                />
              </div>

              <Textarea
                label="Description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows={3}
                fullWidth
              />

              <div className="products-form__row products-form__row--three">
                <Input
                  label="Prix HT"
                  name="prix"
                  type="number"
                  value={formData.prix}
                  onChange={handleChange}
                  error={errors.prix}
                  required
                  leftIcon={DollarSign}
                  fullWidth
                />
                <Input
                  label="TVA %"
                  name="tva"
                  type="number"
                  value={formData.tva}
                  onChange={handleChange}
                  leftIcon={Percent}
                  fullWidth
                />
                <Input
                  label="Stock"
                  name="stock"
                  type="number"
                  value={formData.stock}
                  onChange={handleChange}
                  error={errors.stock}
                  leftIcon={Boxes}
                  fullWidth
                />
              </div>

              <Select
                label="Statut"
                name="actif"
                value={formData.actif}
                onChange={handleChange}
                leftIcon={Tag}
              >
                <option value={true}>Actif</option>
                <option value={false}>Inactif</option>
              </Select>
            </div>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="ghost" type="button" onClick={resetForm}>
              Annuler
            </Button>
            <Button variant="primary" type="submit">
              {editingId ? 'Enregistrer' : 'Créer le produit'}
            </Button>
          </Modal.Footer>
        </form>
      </Modal>

      {/* Products Table */}
      <Card className="products-table-card" padding="none">
        {sortedProducts.length === 0 ? (
          <div className="products-empty">
            <div className="products-empty__icon">
              <Search size={48} />
            </div>
            <h3 className="products-empty__title">
              {searchTerm ? 'Aucun résultat' : 'Aucun produit'}
            </h3>
            <p className="products-empty__text">
              {searchTerm 
                ? 'Aucun produit ne correspond à votre recherche' 
                : 'Commencez par ajouter votre premier produit'}
            </p>
            {!searchTerm && (
              <Button 
                variant="primary" 
                leftIcon={<PackagePlus />}
                onClick={() => { resetForm(); setShowForm(true); }}
              >
                Ajouter un produit
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="products-table-wrapper">
              <table className="products-table">
                <thead>
                  <tr>
                    <th className="products-table__th--sortable" onClick={() => handleSort('nom')}>
                      <span className="products-table__th-content">
                        Produit
                        {sortField === 'nom' && (
                          sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                        )}
                      </span>
                    </th>
                    <th className="products-table__th--sortable" onClick={() => handleSort('reference')}>
                      <span className="products-table__th-content">
                        Référence
                        {sortField === 'reference' && (
                          sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                        )}
                      </span>
                    </th>
                    <th className="products-table__th--sortable products-table__th--right" onClick={() => handleSort('prix')}>
                      <span className="products-table__th-content">
                        Prix HT
                        {sortField === 'prix' && (
                          sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                        )}
                      </span>
                    </th>
                    <th className="products-table__th--right">TVA</th>
                    <th className="products-table__th--right">Prix TTC</th>
                    <th className="products-table__th--sortable products-table__th--center" onClick={() => handleSort('stock')}>
                      <span className="products-table__th-content">
                        Stock
                        {sortField === 'stock' && (
                          sortOrder === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />
                        )}
                      </span>
                    </th>
                    <th className="products-table__th--center">Statut</th>
                    <th className="products-table__th--center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedProducts.map(p => {
                    const stockBadge = getStockBadge(p.stock);
                    return (
                      <tr key={p.id} className={isLowStock(p.stock) ? 'products-table__row--alert' : ''}>
                        <td>
                          <div className="products-table__product">
                            <div className="products-table__product-icon">
                              <Package size={18} />
                            </div>
                            <div className="products-table__product-info">
                              <span className="products-table__product-name">{p.nom}</span>
                              {p.description && (
                                <span className="products-table__product-desc">{p.description}</span>
                              )}
                            </div>
                            {isLowStock(p.stock) && (
                              <AlertTriangle size={16} className="products-table__alert-icon" />
                            )}
                          </div>
                        </td>
                        <td>
                          <span className="products-table__reference">{p.reference || '—'}</span>
                        </td>
                        <td className="products-table__td--right">
                          <span className="products-table__price">{parseFloat(p.prix).toFixed(2)} €</span>
                        </td>
                        <td className="products-table__td--right">
                          <span className="products-table__tva">{p.tva}%</span>
                        </td>
                        <td className="products-table__td--right">
                          <span className="products-table__price products-table__price--ttc">
                            {calculateTTC(p.prix, p.tva)} €
                          </span>
                        </td>
                        <td className="products-table__td--center">
                          <div className="products-table__stock">
                            <span className={`products-table__stock-value ${isLowStock(p.stock) ? 'products-table__stock-value--low' : ''} ${isOutOfStock(p.stock) ? 'products-table__stock-value--out' : ''}`}>
                              {p.stock}
                            </span>
                            <Badge 
                              variant={stockBadge.variant} 
                              size="sm"
                              icon={stockBadge.icon}
                            >
                              {stockBadge.label}
                            </Badge>
                          </div>
                        </td>
                        <td className="products-table__td--center">
                          <Badge 
                            variant={p.actif ? 'success' : 'danger'}
                            dot
                          >
                            {p.actif ? 'Actif' : 'Inactif'}
                          </Badge>
                        </td>
                        <td className="products-table__td--center">
                          <div className="products-table__actions">
                            <button 
                              className="products-action-btn products-action-btn--edit" 
                              onClick={() => handleEdit(p)} 
                              title="Modifier"
                            >
                              <Edit size={16} />
                            </button>
                            <button 
                              className="products-action-btn products-action-btn--delete" 
                              onClick={() => confirmDelete(p.id)} 
                              title="Supprimer"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            
            {/* Table Footer */}
            <div className="products-table-footer">
              <span className="products-table-footer__count">
                Affichage de <strong>{sortedProducts.length}</strong> produit(s) sur <strong>{products.length}</strong> total
              </span>
            </div>
          </>
        )}
      </Card>
    </div>
  );
};

export default Products;