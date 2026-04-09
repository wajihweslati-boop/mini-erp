// frontend/src/pages/profile/Profile.jsx
import React, { useState, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { userService } from '../../services/userService';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';

import './Profile.css';

const Profile = () => {
  const { user, login } = useAuth();
  const fileInputRef = useRef(null);
  
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || null);
  const [activeTab, setActiveTab] = useState('info');
  
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    bio: user?.bio || ''
  });
  
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  const [, setErrors] = useState({});

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  const handleAvatarClick = () => fileInputRef.current?.click();
  const handleAvatarKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleAvatarClick();
    }
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        showMessage('error', 'L\'image ne doit pas dépasser 2 Mo');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => setAvatarPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setProfileData(prev => ({ ...prev, [name]: value }));
  };

  const validateProfile = () => {
    const newErrors = {};
    if (!profileData.name.trim()) newErrors.name = 'Nom requis';
    if (!profileData.email.trim()) newErrors.email = 'Email requis';
    else if (!/^\S+@\S+\.\S+$/.test(profileData.email)) newErrors.email = 'Email invalide';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validatePassword = () => {
    const newErrors = {};
    if (!passwordData.currentPassword) newErrors.currentPassword = 'Mot de passe actuel requis';
    if (!passwordData.newPassword) newErrors.newPassword = 'Nouveau mot de passe requis';
    else if (passwordData.newPassword.length < 6) newErrors.newPassword = 'Minimum 6 caractères';
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      newErrors.confirmPassword = 'Les mots de passe ne correspondent pas';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!validateProfile()) return;
    setLoading(true);
    try {
      const response = await userService.updateProfile(profileData);
      login(response.data);
      showMessage('success', 'Profil mis à jour');
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!validatePassword()) return;
    setLoading(true);
    try {
      await userService.changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword
      });
      showMessage('success', 'Mot de passe changé');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="profile-redesign-page profile-container profile-loading-state">
        <Spinner size="large" text="Chargement..." />
      </div>
    );
  }

  return (
    <div className="profile-redesign-page profile-container">
      {message.text && <Message type={message.type} message={message.text} onClose={() => setMessage({ type: '', text: '' })} />}

      <div className="profile-header">
        <h1>Mon Profil</h1>
        <p>Gérez vos informations personnelles</p>
      </div>

      <div className="profile-card">
        <div className="profile-sidebar">
          <div className="avatar-section">
            <div className="avatar-container" onClick={handleAvatarClick} onKeyDown={handleAvatarKeyDown} role="button" tabIndex={0}>
              {avatarPreview ? (
                <img src={avatarPreview} alt="Avatar" className="avatar-image" />
              ) : (
                <div className="avatar-placeholder">{profileData.name?.charAt(0)?.toUpperCase() || 'U'}</div>
              )}
              <div className="avatar-overlay">📷 Modifier</div>
            </div>
            <input type="file" ref={fileInputRef} onChange={handleAvatarChange} accept="image/*" style={{ display: 'none' }} />
            <h3 className="profile-name">{profileData.name || 'Utilisateur'}</h3>
            <p className="profile-email">{profileData.email}</p>
            <p className="profile-role">
              {user?.role === 'admin' ? 'Administrateur' : user?.role === 'manager' ? 'Manager' : 'Commercial'}
            </p>
          </div>

          <div className="profile-tabs">
            <button className={`tab-btn ${activeTab === 'info' ? 'active' : ''}`} onClick={() => setActiveTab('info')} type="button">
              👤 Informations
            </button>
            <button className={`tab-btn ${activeTab === 'password' ? 'active' : ''}`} onClick={() => setActiveTab('password')} type="button">
              🔒 Sécurité
            </button>
          </div>
        </div>

        <div className="profile-content">
          {activeTab === 'info' && (
            <form onSubmit={handleProfileSubmit} className="profile-form">
              <h2>Informations personnelles</h2>
              <div className="form-group">
                <label>Nom complet</label>
                <input type="text" name="name" value={profileData.name} onChange={handleProfileChange} />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" name="email" value={profileData.email} onChange={handleProfileChange} />
              </div>
              <div className="form-group">
                <label>Téléphone</label>
                <input type="tel" name="phone" value={profileData.phone} onChange={handleProfileChange} />
              </div>
              <div className="form-group">
                <label>Bio</label>
                <textarea name="bio" value={profileData.bio} onChange={handleProfileChange} rows="3" />
              </div>
              <button type="submit" className="btn-submit">Enregistrer</button>
            </form>
          )}

          {activeTab === 'password' && (
            <form onSubmit={handlePasswordSubmit} className="profile-form">
              <h2>Changer le mot de passe</h2>
              <div className="form-group">
                <label>Mot de passe actuel</label>
                <input type="password" name="currentPassword" value={passwordData.currentPassword} onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Nouveau mot de passe</label>
                <input type="password" name="newPassword" value={passwordData.newPassword} onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Confirmer</label>
                <input type="password" name="confirmPassword" value={passwordData.confirmPassword} onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })} />
              </div>
              <button type="submit" className="btn-submit">Changer</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
