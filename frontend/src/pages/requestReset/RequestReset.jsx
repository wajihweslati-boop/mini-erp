import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Mail, Phone, User, Key, ArrowLeft, Send, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import LanguageSwitcher from '../../components/common/LanguageSwitcher';
import { authService } from '../../services/authService';
import './RequestReset.css';

const RequestReset = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [account, setAccount] = useState(null);

  // Phase 1 : rechercher le compte
  const handleFindAccount = async (e) => {
    e.preventDefault();
    if (!identifier.trim()) {
      setMessage({ type: 'error', text: t('identifier_required') });
      return;
    }
    setLoading(true);
    setMessage({ type: '', text: '' });
    setAccount(null);
    try {
      const res = await authService.requestPasswordReset({ identifier, send: false });
      if (res.account) {
        setAccount(res.account);
        setMessage({ type: 'success', text: res.message || t('account_found') });
      } else {
        setMessage({ type: 'error', text: res.message || t('account_not_found') });
      }
    } catch (error) {
      const text = error.response?.data?.message || t('error_finding_account');
      setMessage({ type: 'error', text });
    } finally {
      setLoading(false);
    }
  };

  // Phase 2 : envoyer le code OTP et rediriger
  const handleSendCode = async () => {
    setLoading(true);
    setMessage({ type: '', text: '' });
    try {
      const res = await authService.requestPasswordReset({ identifier, send: true });
      
      if (res && res.success) {
        setMessage({ type: 'success', text: res.message || t('code_sent') });
        setTimeout(() => {
          navigate(`/verify-otp?identifier=${encodeURIComponent(identifier)}`, { replace: true });
        }, 1500);
      } else {
        setMessage({ type: 'error', text: res?.message || t('error_sending_code') });
      }
    } catch (error) {
      const text = error.response?.data?.message || error.message || t('error_sending_code');
      setMessage({ type: 'error', text });
    } finally {
      setLoading(false);
    }
  };

  const handleChangeAccount = () => {
    setAccount(null);
    setIdentifier('');
    setMessage({ type: '', text: '' });
  };

  return (
    <div className="reset-container">
      <div className="reset-card">
        <div className="reset-lang-switcher">
          <LanguageSwitcher />
        </div>
        
        <div className="reset-header">
          <div className="reset-icon-wrapper">
            <Key size={32} strokeWidth={1.5} />
          </div>
          <h1 className="reset-title">{t('forgot_password')}</h1>
          <p className="reset-subtitle">{t('reset_instruction')}</p>
        </div>

        {message.text && (
          <div className={`reset-message ${message.type}`}>
            {message.type === 'success' ? (
              <CheckCircle size={18} />
            ) : (
              <AlertCircle size={18} />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {!account ? (
          <form onSubmit={handleFindAccount} className="reset-form">
            <div className="form-group">
              <label htmlFor="identifier">
                <Mail size={16} />
                <span>{t('email_or_phone')}</span>
              </label>
              <div className="input-wrapper">
                <Mail size={18} className="input-icon" />
                <input
                  id="identifier"
                  type="text"
                  placeholder={t('email_or_phone_placeholder')}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>
            </div>
            
            <button type="submit" className="reset-button primary" disabled={loading}>
              {loading ? (
                <Spinner size="small" text="" />
              ) : (
                <>
                  <span>{t('find_account_button')}</span>
                </>
              )}
            </button>
            
            <Link to="/login" className="back-link">
              <ArrowLeft size={16} />
              <span>{t('back_to_login')}</span>
            </Link>
          </form>
        ) : (
          <div className="account-preview-section">
            <div className="account-preview-card">
              <div className="preview-header">
                <CheckCircle size={20} className="preview-check" />
                <span>{t('is_this_your_account')}</span>
              </div>
              <div className="preview-details">
                <div className="preview-item">
                  <User size={18} />
                  <strong>{account.name}</strong>
                </div>
                {account.email && (
                  <div className="preview-item">
                    <Mail size={18} />
                    <span>{account.email}</span>
                  </div>
                )}
                {account.phone && (
                  <div className="preview-item">
                    <Phone size={18} />
                    <span>{account.phone}</span>
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              className="reset-button primary"
              onClick={handleSendCode}
              disabled={loading}
            >
              {loading ? (
                <Spinner size="small" text="" />
              ) : (
                <>
                  <Send size={18} />
                  <span>{t('send_code')}</span>
                </>
              )}
            </button>
            
            <button
              type="button"
              className="reset-button secondary"
              onClick={handleChangeAccount}
              disabled={loading}
            >
              <RefreshCw size={18} />
              <span>{t('change_account')}</span>
            </button>
            
            <Link to="/login" className="back-link">
              <ArrowLeft size={16} />
              <span>{t('back_to_login')}</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default RequestReset;