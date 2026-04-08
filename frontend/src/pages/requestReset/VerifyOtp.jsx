import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Shield, ArrowLeft, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import LanguageSwitcher from '../../components/common/LanguageSwitcher';
import { authService } from '../../services/authService';
import './VerifyOtp.css';

const VerifyOtp = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const identifier = new URLSearchParams(location.search).get('identifier') || '';
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    if (!identifier) {
      setMessage({ 
        type: 'error', 
        text: t('identifier_missing') || 'Identifiant manquant. Veuillez retourner à l\'étape précédente.' 
      });
    }
  }, [identifier, t]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!identifier) {
      setMessage({ type: 'error', text: t('identifier_missing') || 'Identifiant manquant.' });
      return;
    }
    
    if (!otpCode.trim() || otpCode.length !== 6) {
      setMessage({ type: 'error', text: t('otp_invalid') || 'Veuillez entrer tous les 6 chiffres du code' });
      return;
    }
    
    setLoading(true);
    setMessage({ type: '', text: '' });
    
    try {
      const res = await authService.verifyOtp(identifier, otpCode);
      const tempToken = res?.tempToken || res?.data?.tempToken;
      
      if (!tempToken) {
        setMessage({ type: 'error', text: t('server_error') || 'Erreur serveur: Token manquant' });
        return;
      }
      
      setMessage({ type: 'success', text: t('code_verified') || 'Code vérifié avec succès!' });
      
      setTimeout(() => {
        navigate(`/new-password?tempToken=${encodeURIComponent(tempToken)}`, { replace: true });
      }, 500);
      
    } catch (error) {
      const text = error.response?.data?.message || error.message || t('code_invalid') || 'Code invalide ou expiré';
      setMessage({ type: 'error', text });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="verify-container">
      <div className="verify-card">
        <div className="verify-lang-switcher">
          <LanguageSwitcher />
        </div>
        
        <div className="verify-header">
          <div className="verify-icon-wrapper">
            <Shield size={32} strokeWidth={1.5} />
          </div>
          <h1 className="verify-title">{t('confirm_account')}</h1>
          <p className="verify-subtitle">{t('confirm_instruction')}</p>
        </div>

        {!identifier && (
          <div className="verify-alert error">
            <AlertCircle size={20} />
            <div className="alert-content">
              <p className="alert-title">{t('identifier_missing_title') || 'Identifiant manquant'}</p>
              <p className="alert-text">
                {t('identifier_missing_description') || 'Impossible de continuer sans votre adresse email ou numéro de téléphone.'}
              </p>
              <Link to="/request-reset" className="alert-link">
                <ArrowLeft size={14} />
                <span>{t('return_step_1') || 'Retourner à l\'étape 1'}</span>
              </Link>
            </div>
          </div>
        )}

        {message.text && (
          <div className={`verify-message ${message.type}`}>
            {message.type === 'success' ? (
              <CheckCircle size={18} />
            ) : (
              <AlertCircle size={18} />
            )}
            <span>{message.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="verify-form">
          {identifier && (
            <div className="code-sent-info">
              <p>{t('code_sent_to')}</p>
              <strong>{identifier}</strong>
            </div>
          )}
          
          <div className="form-group">
            <label htmlFor="otp-code">
              <Shield size={16} />
              <span>{t('otp_code')}</span>
            </label>
            <input
              id="otp-code"
              type="text"
              inputMode="numeric"
              maxLength="6"
              placeholder="000000"
              value={otpCode}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '');
                setOtpCode(value);
              }}
              disabled={loading || !identifier}
              autoFocus
              autoComplete="one-time-code"
            />
            <span className="otp-counter">{otpCode.length}/6</span>
          </div>
          
          <button 
            type="submit" 
            className="verify-button primary" 
            disabled={loading || otpCode.length !== 6 || !identifier}
          >
            {loading ? (
              <Spinner size="small" text="" />
            ) : (
              <>
                <CheckCircle size={18} />
                <span>{t('verify')}</span>
              </>
            )}
          </button>
          
          <Link to="/request-reset" className="resend-link">
            <RefreshCw size={16} />
            <span>{t('resend_code')}</span>
          </Link>
          
          <Link to="/login" className="back-link">
            <ArrowLeft size={16} />
            <span>{t('back_to_login')}</span>
          </Link>
        </form>
      </div>
    </div>
  );
};

export default VerifyOtp;