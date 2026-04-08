import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Lock, Eye, EyeOff, CheckCircle, AlertCircle, ArrowLeft, Key } from 'lucide-react';
import Spinner from '../../components/common/Spinner';
import LanguageSwitcher from '../../components/common/LanguageSwitcher';
import { authService } from '../../services/authService';
import './NewPassword.css';

const NewPassword = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const tempToken = new URLSearchParams(location.search).get('tempToken');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!tempToken) {
      setMessage({ type: 'error', text: t('token_missing') || 'Token manquant. Veuillez recommencer le processus.' });
    }
  }, [tempToken, t]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (newPassword !== confirm) {
      setMessage({ type: 'error', text: t('passwords_not_match') || 'Les mots de passe ne correspondent pas' });
      return;
    }
    
    if (newPassword.length < 6) {
      setMessage({ type: 'error', text: t('password_min_length') || 'Minimum 6 caractères' });
      return;
    }

    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      await authService.resetPasswordWithToken(tempToken, newPassword);
      setSuccess(true);
      setMessage({ type: 'success', text: t('password_changed') || 'Mot de passe modifié avec succès!' });
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || t('error_reset') || 'Erreur lors de la réinitialisation' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="new-password-container">
      <div className="new-password-card">
        <div className="new-password-lang-switcher">
          <LanguageSwitcher />
        </div>
        
        <div className="new-password-header">
          <div className="new-password-icon-wrapper">
            {success ? (
              <CheckCircle size={32} strokeWidth={1.5} />
            ) : (
              <Key size={32} strokeWidth={1.5} />
            )}
          </div>
          <h1 className="new-password-title">
            {success ? (t('success') || 'Succès!') : (t('new_password') || 'Nouveau mot de passe')}
          </h1>
          <p className="new-password-subtitle">
            {success 
              ? (t('password_changed_redirect') || 'Votre mot de passe a été changé. Redirection...')
              : (t('new_password_instruction') || 'Choisissez un nouveau mot de passe sécurisé')
            }
          </p>
        </div>

        {!tempToken && (
          <div className="new-password-alert error">
            <AlertCircle size={20} />
            <div className="alert-content">
              <p className="alert-title">{t('token_missing_title') || 'Token manquant'}</p>
              <p className="alert-text">
                {t('token_missing_description') || 'Le lien est invalide ou expiré. Veuillez recommencer.'}
              </p>
              <Link to="/request-reset" className="alert-link">
                <ArrowLeft size={14} />
                <span>{t('restart_process') || 'Recommencer'}</span>
              </Link>
            </div>
          </div>
        )}

        {message.text && (
          <div className={`new-password-message ${message.type}`}>
            {message.type === 'success' ? (
              <CheckCircle size={18} />
            ) : (
              <AlertCircle size={18} />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {!success && tempToken && (
          <form onSubmit={handleSubmit} className="new-password-form">
            <div className="form-group">
              <label htmlFor="new-password">
                <Lock size={16} />
                <span>{t('new_password_label') || 'Nouveau mot de passe'}</span>
              </label>
              <div className="input-wrapper">
                <Lock size={18} className="input-icon" />
                <input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder={t('password_placeholder') || 'Entrez votre nouveau mot de passe'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  disabled={loading}
                  minLength={6}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="confirm-password">
                <Lock size={16} />
                <span>{t('confirm_password_label') || 'Confirmer le mot de passe'}</span>
              </label>
              <div className="input-wrapper">
                <Lock size={18} className="input-icon" />
                <input
                  id="confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  placeholder={t('confirm_placeholder') || 'Confirmez votre mot de passe'}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                  disabled={loading}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowConfirm(!showConfirm)}
                  tabIndex={-1}
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {confirm && newPassword && confirm !== newPassword && (
                <span className="validation-error">
                  <AlertCircle size={14} />
                  {t('passwords_not_match') || 'Les mots de passe ne correspondent pas'}
                </span>
              )}
            </div>

            <button 
              type="submit" 
              className="new-password-button primary" 
              disabled={loading || !newPassword || !confirm || newPassword !== confirm}
            >
              {loading ? (
                <Spinner size="small" text="" />
              ) : (
                <>
                  <CheckCircle size={18} />
                  <span>{t('change_password') || 'Changer le mot de passe'}</span>
                </>
              )}
            </button>

            <Link to="/login" className="back-link">
              <ArrowLeft size={16} />
              <span>{t('back_to_login')}</span>
            </Link>
          </form>
        )}

        {success && (
          <div className="success-actions">
            <Link to="/login" className="new-password-button primary">
              <ArrowLeft size={18} />
              <span>{t('go_to_login') || 'Aller à la connexion'}</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default NewPassword;