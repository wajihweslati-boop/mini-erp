// frontend/src/pages/users/Users.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { userService } from '../../services/userService';
import { useAuth } from '../../context/AuthContext';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import RoleGuard from '../../components/common/RoleGuard';
import './Users.css';

const Users = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'commercial'
  });
  const [errors, setErrors] = useState({});

  const showMessage = useCallback((type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
      const response = await userService.getAll();
      console.log('📦 Réponse API brute:', response);
      console.log('📦 2. response.data:', response?.data);
      
      // ✅ Extraction correcte des utilisateurs - Gestion des différents formats
      let usersList = [];
      
      if (response && response.data) {
        // Cas 1: response.data est un tableau
        if (Array.isArray(response.data)) {
          usersList = response.data;
        }
        // Cas 2: response.data.data est un tableau
        else if (response.data.data && Array.isArray(response.data.data)) {
          usersList = response.data.data;
        }
        // Cas 3: response.data.users est un tableau
        else if (response.data.users && Array.isArray(response.data.users)) {
          usersList = response.data.users;
        }
        // Cas 4: response.data est un objet utilisateur unique
        else if (typeof response.data === 'object' && response.data !== null && response.data.id) {
          usersList = [response.data];
        }
      }
      
      console.log('📦 3. Utilisateurs extraits:', usersList);
      console.log('📦 4. Nombre d\'utilisateurs:', usersList.length);
      setUsers(usersList);
      
    } catch (error) {
      console.error('❌ Erreur chargement:', error);
      showMessage('error', 'Erreur de chargement des utilisateurs');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [showMessage]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      password: '',
      role: 'commercial'
    });
    setErrors({});
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (user) => {
    setFormData({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role
    });
    setEditingId(user.id);
    setShowForm(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Nom requis';
    if (!formData.email.trim()) {
      newErrors.email = 'Email requis';
    } else if (!/^\S+@\S+\.\S+$/.test(formData.email)) {
      newErrors.email = 'Email invalide';
    }
    if (!editingId && !formData.password.trim()) {
      newErrors.password = 'Mot de passe requis';
    } else if (formData.password && formData.password.length < 6) {
      newErrors.password = 'Minimum 6 caractères';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    try {
      if (editingId) {
        await userService.update(editingId, formData);
        showMessage('success', 'Utilisateur modifié avec succès');
      } else {
        await userService.create(formData);
        showMessage('success', 'Utilisateur créé avec succès');
      }
      resetForm();
      loadUsers(); // Recharger la liste après création/modification
    } catch (error) {
      console.error('❌ Erreur soumission:', error);
      showMessage('error', error.response?.data?.message || 'Erreur lors de l\'opération');
    }
  };

  const handleChangeRole = async (userId, newRole) => {
    try {
      await userService.changeRole(userId, newRole);
      showMessage('success', 'Rôle modifié avec succès');
      loadUsers(); // Recharger la liste après modification du rôle
    } catch (error) {
      console.error('❌ Erreur changement rôle:', error);
      showMessage('error', error.response?.data?.message || 'Erreur de modification');
    }
  };

  const handleDelete = async (id) => {
    if (id === currentUser?.id) {
      showMessage('error', 'Vous ne pouvez pas supprimer votre propre compte');
      return;
    }

    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) return;
    
    try {
      await userService.delete(id);
      showMessage('success', 'Utilisateur supprimé avec succès');
      loadUsers(); // Recharger la liste après suppression
    } catch (error) {
      console.error('❌ Erreur suppression:', error);
      showMessage('error', error.response?.data?.message || 'Erreur de suppression');
    }
  };

  const getRoleBadgeClass = (role) => {
    switch(role) {
      case 'admin': return 'badge-admin';
      case 'manager': return 'badge-manager';
      default: return 'badge-commercial';
    }
  };

  const getRoleLabel = (role) => {
    switch(role) {
      case 'admin': return 'Administrateur';
      case 'manager': return 'Manager';
      default: return 'Commercial';
    }
  };

  const roleStats = useMemo(() => (
    users.reduce((acc, userItem) => {
      acc.total += 1;
      if (userItem.role === 'admin') acc.admin += 1;
      if (userItem.role === 'manager') acc.manager += 1;
      if (userItem.role === 'commercial') acc.commercial += 1;
      return acc;
    }, { total: 0, admin: 0, manager: 0, commercial: 0 })
  ), [users]);

  if (loading) {
    return <Spinner size="large" text="Chargement des utilisateurs..." />;
  }

    return (
      <RoleGuard allowedRoles={['admin']}>
      <div className="users-container users-admin-page">
        {/* Header */}
        <div className="page-header">
          <div className="header-main">
            <span className="header-kicker">Administration</span>
            <h1>Gestion des utilisateurs</h1>
            <p>Pilotez les accès de votre entreprise avec des rôles bien définis.</p>
          </div>
          <div className="header-stats">
            <div className="stat-card">
              <span>Total</span>
              <strong>{roleStats.total}</strong>
            </div>
            <div className="stat-card">
              <span>Admins</span>
              <strong>{roleStats.admin}</strong>
            </div>
            <div className="stat-card">
              <span>Managers</span>
              <strong>{roleStats.manager}</strong>
            </div>
            <div className="stat-card">
              <span>Commerciaux</span>
              <strong>{roleStats.commercial}</strong>
            </div>
          </div>
          <button className="btn-add" onClick={() => { resetForm(); setShowForm(true); }}>
            <span>+</span> Nouvel utilisateur
          </button>
        </div>

        {/* Message de notification */}
        {message.text && (
          <div className="message-zone">
            <Message
              type={message.type}
              message={message.text}
              onClose={() => setMessage({ type: '', text: '' })}
            />
          </div>
        )}

        {/* Formulaire d'ajout/modification */}
        {showForm && (
          <div className="form-section">
            <div className="form-header">
              <h2>{editingId ? 'Modifier' : 'Nouvel'} utilisateur</h2>
              <button className="btn-close" onClick={resetForm}>×</button>
            </div>
            <form onSubmit={handleSubmit} className="user-form">
              <div className="form-group">
                <label>Nom *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className={errors.name ? 'error' : ''}
                  placeholder="Jean Dupont"
                />
                {errors.name && <span className="error-text">{errors.name}</span>}
              </div>

              <div className="form-group">
                <label>Email *</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className={errors.email ? 'error' : ''}
                  placeholder="jean@email.com"
                />
                {errors.email && <span className="error-text">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label>{editingId ? 'Nouveau mot de passe (optionnel)' : 'Mot de passe *'}</label>
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  className={errors.password ? 'error' : ''}
                  placeholder="••••••••"
                />
                {errors.password && <span className="error-text">{errors.password}</span>}
              </div>

              <div className="form-group">
                <label>Rôle</label>
                <select name="role" value={formData.role} onChange={handleChange}>
                  <option value="commercial">Commercial</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Administrateur</option>
                </select>
              </div>

              <div className="form-actions">
                <button type="button" className="btn-cancel" onClick={resetForm}>
                  Annuler
                </button>
                <button type="submit" className="btn-submit">
                  {editingId ? 'Modifier' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Liste des utilisateurs */}
        <div className="users-list">
          <div className="list-header">
            <h3>Liste des comptes</h3>
            <p>{users.length} utilisateur{users.length > 1 ? 's' : ''} visible{users.length > 1 ? 's' : ''}</p>
          </div>
          {users.length === 0 ? (
            <div className="no-data">
              <p>Aucun utilisateur trouvé</p>
              <button className="btn-add-small" onClick={() => { resetForm(); setShowForm(true); }}>
                Créer le premier utilisateur
              </button>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Email</th>
                  <th>Rôle</th>
                  <th>Date d'inscription</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(user => (
                  <tr key={user.id}>
                    <td>
                      <strong>{user.name}</strong>
                      {user.id === currentUser?.id && <span className="current-user-badge"> (Vous)</span>}
                    </td>
                    <td>{user.email}</td>
                    <td>
                      <span className={`badge ${getRoleBadgeClass(user.role)}`}>
                        {getRoleLabel(user.role)}
                      </span>
                    </td>
                    <td>{new Date(user.createdAt).toLocaleDateString('fr-FR')}</td>
                    <td className="actions">
                      {user.id !== currentUser?.id ? (
                        <>
                          <select
                            className="role-select"
                            value={user.role}
                            onChange={(e) => handleChangeRole(user.id, e.target.value)}
                            title="Changer le rôle"
                          >
                            <option value="commercial">Commercial</option>
                            <option value="manager">Manager</option>
                            <option value="admin">Admin</option>
                          </select>
                          <button 
                            className="btn-edit" 
                            onClick={() => handleEdit(user)}
                            title="Modifier"
                          >
                            ✏️
                          </button>
                          <button 
                            className="btn-delete" 
                            onClick={() => handleDelete(user.id)}
                            title="Supprimer"
                          >
                            🗑️
                          </button>
                        </>
                      ) : (
                        <span className="current-user-info">Compte actuel</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Information sur les rôles */}
        <div className="roles-info">
          <h3>Permissions par rôle</h3>
          <div className="roles-grid">
            <div className="role-card admin">
              <h4>Administrateur</h4>
              <ul>
                <li>✅ Tout voir</li>
                <li>✅ Créer/Modifier/Supprimer tout</li>
                <li>✅ Gérer les utilisateurs</li>
                <li>✅ Changer les rôles</li>
              </ul>
            </div>
            <div className="role-card manager">
              <h4>Manager</h4>
              <ul>
                <li>✅ Tout voir</li>
                <li>✅ Créer/Modifier (sauf utilisateurs)</li>
                <li>❌ Supprimer</li>
                <li>❌ Gérer les utilisateurs</li>
              </ul>
            </div>
            <div className="role-card commercial">
              <h4>Commercial</h4>
              <ul>
                <li>✅ Voir les données</li>
                <li>❌ Créer</li>
                <li>❌ Modifier</li>
                <li>❌ Supprimer</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </RoleGuard>
  );
};

export default Users;
