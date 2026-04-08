import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, UserPlus, Search, Edit2, Trash2, Mail, Phone, MapPin, 
  Building2, Upload, Download, ChevronUp, ChevronDown, X, 
  AlertTriangle, CheckCircle, XCircle, User, Globe, Hash
} from 'lucide-react';
import { clientService } from '../../services/clientService';
import { importService } from '../../services/importService';
import { exportToExcel } from '../../services/exportService';
import Button from '../../components/ui/Button';
import { SearchInput, Input, Select } from '../../components/ui/Input';
import Badge from '../../components/ui/Badge';
import Modal from '../../components/ui/Modal';
import Card from '../../components/ui/Card';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
 import './Clients.css';
const Clients = () => {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortField, setSortField] = useState('nom');
  const [sortOrder, setSortOrder] = useState('asc');
  const [showConfirm, setShowConfirm] = useState(false);
  const [clientToDelete, setClientToDelete] = useState(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef(null);
  const [formData, setFormData] = useState({
    nom: '', prenom: '', email: '', telephone: '',
    rue: '', ville: '', codePostal: '', pays: 'France',
    societe: '', actif: true
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    try {
      setLoading(true);
      const response = await clientService.getAll();
      setClients(response.data);
    } catch (error) {
      showMessageNotification('error', 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  };

  const showMessageNotification = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  // ========== RECHERCHE ==========
  const filteredBySearch = clients.filter(client =>
    client.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.prenom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.telephone?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // ========== FILTRE PAR STATUT ==========
  const filteredByStatus = filteredBySearch.filter(client => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'active') return client.actif === true;
    if (statusFilter === 'inactive') return client.actif === false;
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

  const sortedClients = [...filteredByStatus].sort((a, b) => {
    let aVal = a[sortField] || '';
    let bVal = b[sortField] || '';
    if (typeof aVal === 'string') {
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
    const exportData = sortedClients.map(client => ({
      'Nom': client.nom,
      'Prénom': client.prenom,
      'Email': client.email,
      'Téléphone': client.telephone,
      'Adresse': `${client.rue}, ${client.ville} ${client.codePostal}`,
      'Société': client.societe || '-',
      'Statut': client.actif ? 'Actif' : 'Inactif'
    }));
    exportToExcel(exportData, 'clients');
    showMessageNotification('success', 'Export Excel réussi');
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
      const results = await importService.importClients(file);
      if (results.errors.length > 0) {
        showMessageNotification('warning', `${results.success.length} clients importés, ${results.errors.length} erreurs`);
      } else {
        showMessageNotification('success', `${results.success.length} clients importés avec succès`);
      }
      loadClients();
    } catch (error) {
      showMessageNotification('error', 'Erreur lors de l\'import');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // ========== SUPPRESSION AVEC CONFIRMATION ==========
  const confirmDelete = (id) => {
    setClientToDelete(id);
    setShowConfirm(true);
  };

  const handleDelete = async () => {
    if (!clientToDelete) return;
    try {
      await clientService.delete(clientToDelete);
      showMessageNotification('success', 'Client supprimé');
      loadClients();
    } catch (error) {
      showMessageNotification('error', 'Erreur de suppression');
    } finally {
      setShowConfirm(false);
      setClientToDelete(null);
    }
  };

  const resetForm = () => {
    setFormData({
      nom: '', prenom: '', email: '', telephone: '',
      rue: '', ville: '', codePostal: '', pays: 'France',
      societe: '', actif: true
    });
    setErrors({});
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (client) => {
    setFormData(client);
    setEditingId(client.id);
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
    if (!formData.prenom?.trim()) newErrors.prenom = 'Prénom requis';
    if (!formData.email?.trim()) newErrors.email = 'Email requis';
    else if (!/^\S+@\S+\.\S+$/.test(formData.email)) newErrors.email = 'Email invalide';
    if (!formData.telephone?.trim()) newErrors.telephone = 'Téléphone requis';
    else if (!/^[0-9]{10}$/.test(formData.telephone)) newErrors.telephone = 'Téléphone invalide';
    if (!formData.rue?.trim()) newErrors.rue = 'Rue requise';
    if (!formData.ville?.trim()) newErrors.ville = 'Ville requise';
    if (!formData.codePostal?.trim()) newErrors.codePostal = 'Code postal requis';
    else if (!/^[0-9]{5}$/.test(formData.codePostal)) newErrors.codePostal = 'Code postal invalide';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      if (editingId) {
        await clientService.update(editingId, formData);
        showMessageNotification('success', 'Client modifié avec succès');
      } else {
        await clientService.create(formData);
        showMessageNotification('success', 'Client créé avec succès');
      }
      resetForm();
      loadClients();
    } catch (error) {
      showMessageNotification('error', error.response?.data?.message || 'Erreur');
    }
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return null;
    return sortOrder === 'asc' 
      ? <ChevronUp size={14} className="sort-icon" /> 
      : <ChevronDown size={14} className="sort-icon" />;
  };

  if (loading) return <Spinner size="large" text="Chargement des clients..." />;

  return (
    <div className="clients-page">
      {/* Page Header */}
      <header className="clients-header">
        <div className="clients-header__content">
          <div className="clients-header__icon">
            <Users size={28} />
          </div>
          <div className="clients-header__text">
            <h1 className="clients-header__title">Clients</h1>
            <p className="clients-header__subtitle">Gérez votre portefeuille clients</p>
          </div>
        </div>
        <div className="clients-header__actions">
          <Button 
            variant="secondary" 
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
            variant="gold" 
            leftIcon={<UserPlus />}
            onClick={() => { resetForm(); setShowForm(true); }}
          >
            Nouveau client
          </Button>
        </div>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept=".xlsx, .xls, .csv"
          style={{ display: 'none' }}
        />
      </header>

      {/* Search and Filters */}
      <Card className="clients-filters" variant="elevated">
        <div className="clients-filters__search">
          <SearchInput
            placeholder="Rechercher par nom, email, téléphone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onClear={() => setSearchTerm('')}
            fullWidth
          />
          {searchTerm && (
            <span className="clients-filters__count">
              {filteredBySearch.length} résultat{filteredBySearch.length !== 1 ? 's' : ''}
            </span>
          )}
        </div>
        
        <div className="clients-filters__tabs">
          <button 
            className={`clients-filter-tab ${statusFilter === 'all' ? 'clients-filter-tab--active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            <span className="clients-filter-tab__label">Tous</span>
            <span className="clients-filter-tab__count">{clients.length}</span>
          </button>
          <button 
            className={`clients-filter-tab ${statusFilter === 'active' ? 'clients-filter-tab--active' : ''}`}
            onClick={() => setStatusFilter('active')}
          >
            <CheckCircle size={14} />
            <span className="clients-filter-tab__label">Actifs</span>
            <span className="clients-filter-tab__count">{clients.filter(c => c.actif).length}</span>
          </button>
          <button 
            className={`clients-filter-tab ${statusFilter === 'inactive' ? 'clients-filter-tab--active' : ''}`}
            onClick={() => setStatusFilter('inactive')}
          >
            <XCircle size={14} />
            <span className="clients-filter-tab__label">Inactifs</span>
            <span className="clients-filter-tab__count">{clients.filter(c => !c.actif).length}</span>
          </button>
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
          <div className="delete-confirm">
            <div className="delete-confirm__icon">
              <AlertTriangle size={48} />
            </div>
            <p className="delete-confirm__text">
              Êtes-vous sûr de vouloir supprimer ce client ? Cette action est irréversible.
            </p>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="ghost" onClick={() => setShowConfirm(false)}>
            Annuler
          </Button>
          <Button variant="danger" onClick={handleDelete} leftIcon={<Trash2 />}>
            Supprimer
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Client Form Modal */}
      <Modal 
        isOpen={showForm} 
        onClose={resetForm}
        title={editingId ? 'Modifier le client' : 'Nouveau client'}
        size="lg"
      >
        <form onSubmit={handleSubmit}>
          <Modal.Body>
            <div className="client-form">
              <div className="client-form__section">
                <h3 className="client-form__section-title">
                  <User size={18} />
                  Informations personnelles
                </h3>
                <div className="client-form__grid">
                  <Input
                    label="Nom"
                    name="nom"
                    value={formData.nom}
                    onChange={handleChange}
                    error={errors.nom}
                    required
                    fullWidth
                  />
                  <Input
                    label="Prénom"
                    name="prenom"
                    value={formData.prenom}
                    onChange={handleChange}
                    error={errors.prenom}
                    required
                    fullWidth
                  />
                </div>
                <div className="client-form__grid">
                  <Input
                    label="Email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    error={errors.email}
                    leftIcon={Mail}
                    required
                    fullWidth
                  />
                  <Input
                    label="Téléphone"
                    name="telephone"
                    type="tel"
                    value={formData.telephone}
                    onChange={handleChange}
                    error={errors.telephone}
                    leftIcon={Phone}
                    required
                    fullWidth
                  />
                </div>
              </div>

              <div className="client-form__section">
                <h3 className="client-form__section-title">
                  <MapPin size={18} />
                  Adresse
                </h3>
                <Input
                  label="Rue"
                  name="rue"
                  value={formData.rue}
                  onChange={handleChange}
                  error={errors.rue}
                  required
                  fullWidth
                />
                <div className="client-form__grid client-form__grid--3">
                  <Input
                    label="Ville"
                    name="ville"
                    value={formData.ville}
                    onChange={handleChange}
                    error={errors.ville}
                    required
                    fullWidth
                  />
                  <Input
                    label="Code postal"
                    name="codePostal"
                    value={formData.codePostal}
                    onChange={handleChange}
                    error={errors.codePostal}
                    leftIcon={Hash}
                    required
                    fullWidth
                  />
                  <Input
                    label="Pays"
                    name="pays"
                    value={formData.pays}
                    onChange={handleChange}
                    leftIcon={Globe}
                    fullWidth
                  />
                </div>
              </div>

              <div className="client-form__section">
                <h3 className="client-form__section-title">
                  <Building2 size={18} />
                  Informations complémentaires
                </h3>
                <div className="client-form__grid">
                  <Input
                    label="Société"
                    name="societe"
                    value={formData.societe}
                    onChange={handleChange}
                    leftIcon={Building2}
                    fullWidth
                  />
                  <Select
                    label="Statut"
                    name="actif"
                    value={formData.actif}
                    onChange={handleChange}
                    fullWidth
                  >
                    <option value={true}>Actif</option>
                    <option value={false}>Inactif</option>
                  </Select>
                </div>
              </div>
            </div>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="ghost" type="button" onClick={resetForm}>
              Annuler
            </Button>
            <Button variant="primary" type="submit">
              {editingId ? 'Enregistrer' : 'Créer le client'}
            </Button>
          </Modal.Footer>
        </form>
      </Modal>

      {/* Clients Table */}
      <Card className="clients-table-card" variant="elevated">
        {sortedClients.length === 0 ? (
          <div className="clients-empty">
            <div className="clients-empty__icon">
              {searchTerm ? <Search size={48} /> : <Users size={48} />}
            </div>
            <h3 className="clients-empty__title">
              {searchTerm ? 'Aucun résultat' : 'Aucun client'}
            </h3>
            <p className="clients-empty__text">
              {searchTerm 
                ? 'Aucun client ne correspond à votre recherche. Essayez avec d\'autres termes.'
                : 'Commencez par ajouter votre premier client pour développer votre activité.'
              }
            </p>
            {!searchTerm && (
              <Button 
                variant="gold" 
                leftIcon={<UserPlus />}
                onClick={() => { resetForm(); setShowForm(true); }}
              >
                Ajouter un client
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="clients-table-wrapper">
              <table className="clients-table">
                <thead>
                  <tr>
                    <th onClick={() => handleSort('nom')} className="sortable">
                      <span>Client</span>
                      <SortIcon field="nom" />
                    </th>
                    <th onClick={() => handleSort('email')} className="sortable">
                      <span>Contact</span>
                      <SortIcon field="email" />
                    </th>
                    <th onClick={() => handleSort('ville')} className="sortable">
                      <span>Localisation</span>
                      <SortIcon field="ville" />
                    </th>
                    <th onClick={() => handleSort('societe')} className="sortable">
                      <span>Société</span>
                      <SortIcon field="societe" />
                    </th>
                    <th>Statut</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedClients.map((client, index) => (
                    <tr key={client.id} style={{ animationDelay: `${index * 0.03}s` }}>
                      <td>
                        <div className="client-cell">
                          <div className="client-avatar">
                            {client.nom?.charAt(0)}{client.prenom?.charAt(0)}
                          </div>
                          <div className="client-info">
                            <span className="client-name">{client.nom} {client.prenom}</span>
                            <span className="client-id">ID: {client.id}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="contact-cell">
                          <div className="contact-item">
                            <Mail size={14} />
                            <span>{client.email}</span>
                          </div>
                          <div className="contact-item">
                            <Phone size={14} />
                            <span className="mono">{client.telephone}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="location-cell">
                          <MapPin size={14} />
                          <span>{client.ville}, {client.pays}</span>
                        </div>
                      </td>
                      <td>
                        <span className="company-cell">
                          {client.societe || <span className="text-muted">—</span>}
                        </span>
                      </td>
                      <td>
                        <Badge 
                          variant={client.actif ? 'success' : 'danger'} 
                          dot
                        >
                          {client.actif ? 'Actif' : 'Inactif'}
                        </Badge>
                      </td>
                      <td>
                        <div className="actions-cell">
                          <button 
                            className="action-btn action-btn--edit" 
                            onClick={() => handleEdit(client)}
                            title="Modifier"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button 
                            className="action-btn action-btn--delete" 
                            onClick={() => confirmDelete(client.id)}
                            title="Supprimer"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            <div className="clients-table-footer">
              <span className="clients-table-footer__info">
                Affichage de <strong>{sortedClients.length}</strong> client{sortedClients.length !== 1 ? 's' : ''} sur <strong>{clients.length}</strong>
              </span>
            </div>
          </>
        )}
      </Card>
    </div>
  );
};

export default Clients;