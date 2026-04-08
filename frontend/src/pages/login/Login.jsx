// frontend/src/pages/login/Login.jsx
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Mail, Lock, Zap, Check } from 'lucide-react';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import LanguageSwitcher from '../../components/common/LanguageSwitcher';
import { authService } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import './Login.css';

const Login = () => {
  const navigate = useNavigate();
  const { login: loginContext } = useAuth();
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.email.trim()) {
      newErrors.email = t('email_required');
    } else if (!/^\S+@\S+\.\S+$/.test(formData.email)) {
      newErrors.email = t('email_invalid');
    }
    if (!formData.password.trim()) {
      newErrors.password = t('password_required');
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    try {
      const result = await authService.login(formData.email, formData.password);

      if (result?.success && result.data) {
        loginContext(result.data);
        setMessage({ type: 'success', text: t('login_success') });
        setTimeout(() => navigate('/select-company'), 1000);
      } else {
        setMessage({ type: 'error', text: t('invalid_credentials') });
      }
    } catch (error) {
      const serverMessage = error?.response?.data?.message;
      const text = serverMessage || error?.message || t('login_error');
      setMessage({ type: 'error', text });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        {/* Language Switcher */}
        <div className="login-lang-switcher" aria-label={t('change_language')}>
          <LanguageSwitcher />
        </div>

        {/* Left Panel - Branding */}
        <div className="login-left">
          <div className="login-header">
            <div className="logo-container" aria-label="Logo">
              <Zap size={32} className="logo-icon" strokeWidth={2.5} />
            </div>
            <h1 className="login-title">{t('welcome_title')}</h1>
            <p className="login-subtitle">{t('welcome_text')}</p>
          </div>

          <div className="login-intro">
            <div className="login-badge">{t('badge')}</div>
            <ul className="login-features" aria-label={t('features_list_label')}>
              <li>
                <span className="feature-icon"><Check size={16} strokeWidth={3} /></span>
                {t('feature_1')}
              </li>
              <li>
                <span className="feature-icon"><Check size={16} strokeWidth={3} /></span>
                {t('feature_2')}
              </li>
              <li>
                <span className="feature-icon"><Check size={16} strokeWidth={3} /></span>
                {t('feature_3')}
              </li>
            </ul>
          </div>
        </div>

        {/* Right Panel - Login Form */}
        <div className="login-right" aria-label={t('login_form')}>
          {message.text && (
            <Message
              type={message.type}
              message={message.text}
              onClose={() => setMessage({ type: '', text: '' })}
            />
          )}

          <form onSubmit={handleSubmit} className="login-form" noValidate>
            <h2 className="login-form-title">{t('login_title')}</h2>
            <p className="login-form-subtitle">{t('login_subtitle')}</p>

            <div className="form-group">
              <label htmlFor="email">{t('email')}</label>
              <div className="input-group">
                <span className="input-icon" aria-hidden="true">
                  <Mail size={20} />
                </span>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder={t('email_placeholder')}
                  className={errors.email ? 'error' : ''}
                  disabled={loading}
                  autoComplete="username"
                />
              </div>
              {errors.email && <span className="error-text">{errors.email}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="password">{t('password')}</label>
              <div className="input-group">
                <span className="input-icon" aria-hidden="true">
                  <Lock size={20} />
                </span>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder={t('password_placeholder')}
                  className={errors.password ? 'error' : ''}
                  disabled={loading}
                  autoComplete="current-password"
                />
              </div>
              {errors.password && <span className="error-text">{errors.password}</span>}
            </div>

            <div className="form-options">
              <label className="checkbox-label">
                <input type="checkbox" name="remember" />
                <span>{t('remember_me')}</span>
              </label>
              <div className="forgot-links">
                <Link to="/request-reset">Mot de passe oublié ?</Link>
              </div>
            </div>

            <button 
              type="submit" 
              className="login-button"
              disabled={loading}
              aria-label={loading ? t('loading') : t('login_button')}
            >
              {loading ? <Spinner size="small" text="" /> : t('login_button')}
            </button>

            <p className="register-link">
              {t('no_account')} <Link to="/register">{t('register')}</Link>
            </p>
          </form>
        </div>

        <div className="login-footer" aria-label={t('footer')}>
          <p>© 2024 Mini ERP · {t('footer')}</p>
        </div>
      </div>
    </div>
  );
};

export default Login;