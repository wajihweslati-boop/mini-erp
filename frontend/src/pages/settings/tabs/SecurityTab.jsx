// frontend/src/pages/settings/tabs/SecurityTab.jsx
import React, { useState } from 'react';
import { userService } from '../../../services/userService';

const SecurityTab = ({ showMessage }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.currentPassword) newErrors.currentPassword = 'Mot de passe actuel requis';
    if (!formData.newPassword) newErrors.newPassword = 'Nouveau mot de passe requis';
    else if (formData.newPassword.length < 6) newErrors.newPassword = 'Minimum 6 caractères';
    if (formData.newPassword !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Les mots de passe ne correspondent pas';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      await userService.changePassword({
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword
      });
      showMessage('success', 'Mot de passe changé avec succès');
      setFormData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Erreur de changement');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="settings-tab-content">
      <h2>Sécurité</h2>
      <p>Changez votre mot de passe</p>

      <form onSubmit={handleSubmit} className="settings-form">
        <div className="form-group">
          <label>Mot de passe actuel *</label>
          <input
            type="password"
            name="currentPassword"
            value={formData.currentPassword}
            onChange={handleChange}
            className={errors.currentPassword ? 'error' : ''}
            placeholder="••••••••"
          />
          {errors.currentPassword && <span className="error-text">{errors.currentPassword}</span>}
        </div>

        <div className="form-group">
          <label>Nouveau mot de passe *</label>
          <input
            type="password"
            name="newPassword"
            value={formData.newPassword}
            onChange={handleChange}
            className={errors.newPassword ? 'error' : ''}
            placeholder="••••••••"
          />
          {errors.newPassword && <span className="error-text">{errors.newPassword}</span>}
        </div>

        <div className="form-group">
          <label>Confirmer le nouveau mot de passe *</label>
          <input
            type="password"
            name="confirmPassword"
            value={formData.confirmPassword}
            onChange={handleChange}
            className={errors.confirmPassword ? 'error' : ''}
            placeholder="••••••••"
          />
          {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
        </div>

        <div className="security-info">
          <h4>Conseils de sécurité</h4>
          <ul>
            <li>Utilisez au moins 8 caractères</li>
            <li>Mélangez lettres majuscules et minuscules</li>
            <li>Ajoutez des chiffres et caractères spéciaux</li>
            <li>Ne réutilisez pas vos anciens mots de passe</li>
          </ul>
        </div>

        <button type="submit" className="btn-submit" disabled={loading}>
          {loading ? 'Changement...' : 'Changer le mot de passe'}
        </button>
      </form>

      <div className="two-factor-section">
        <h3>Authentification à deux facteurs (2FA)</h3>
        <p>Renforcez la sécurité de votre compte</p>
        <button className="btn-secondary">Configurer 2FA</button>
      </div>
    </div>
  );
};

export default SecurityTab;