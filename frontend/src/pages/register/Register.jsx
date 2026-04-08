// frontend/src/pages/register/Register.jsx
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { 
  User, 
  Mail, 
  Lock, 
  ShieldCheck, 
  Zap, 
  Users, 
  FileText, 
  BarChart3, 
  Headphones,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import LanguageSwitcher from '../../components/common/LanguageSwitcher';
import { authService } from '../../services/authService';
import './Register.css';

const Register = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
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
    
    if (!formData.name.trim()) {
      newErrors.name = t('name_required', 'Nom complet requis');
    }
    
    if (!formData.email.trim()) {
      newErrors.email = t('email_required', 'Email requis');
    } else if (!/^\S+@\S+\.\S+$/.test(formData.email)) {
      newErrors.email = t('email_invalid', 'Email invalide');
    }
    
    if (!formData.password.trim()) {
      newErrors.password = t('password_required', 'Mot de passe requis');
    } else if (formData.password.length < 6) {
      newErrors.password = t('password_min', 'Minimum 6 caractères');
    }
    
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = t('password_mismatch', 'Les mots de passe ne correspondent pas');
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const response = await authService.register({
        name: formData.name,
        email: formData.email,
        password: formData.password
      });
      console.log('Registration successful:', response);

      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data));
      
      setMessage({ type: 'success', text: t('register_success', 'Inscription réussie !') });
      setTimeout(() => navigate('/select-company'), 1500);
      
    } catch (error) {
      console.error('Registration error:', error);
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || t('register_error', 'Erreur lors de l\'inscription') 
      });
    } finally {
      setLoading(false);
    }
  };

  const features = [
    { icon: Users, text: t('feature_1', 'Gestion complète des clients et produits') },
    { icon: FileText, text: t('feature_2', 'Facturation professionnelle') },
    { icon: BarChart3, text: t('feature_3', 'Tableau de bord en temps réel') },
    { icon: Headphones, text: t('feature_4', 'Support 7j/7') }
  ];

  return (
    <div className="register-container">
      <div className="register-box">
        {/* Language Switcher */}
        <div className="register-lang-switcher">
          <LanguageSwitcher />
        </div>

        {/* Left Column - Branding */}
        <div className="register-left">
          <div className="register-left-content">
            <div className="register-header">
              <div className="logo-container">
                <Zap className="logo-icon" strokeWidth={2} />
              </div>
              <h1 className="register-title">{t('register_welcome', 'Rejoignez Mini ERP')}</h1>
              <p className="register-subtitle">
                {t('register_desc', 'Créez votre compte et commencez à gérer votre entreprise en quelques minutes.')}
              </p>
            </div>

            <div className="register-intro">
              <div className="register-badge">
                <Sparkles size={14} />
                <span>{t('free_trial', 'Essai gratuit 14 jours')}</span>
              </div>
              <ul className="register-features">
                {features.map((feature, index) => (
                  <li key={index} style={{ animationDelay: `${0.1 * (index + 1)}s` }}>
                    <span className="feature-icon-wrapper">
                      <feature.icon size={16} />
                    </span>
                    <span>{feature.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Decorative elements */}
          <div className="register-left-decoration">
            <div className="decoration-circle decoration-circle-1" />
            <div className="decoration-circle decoration-circle-2" />
          </div>
        </div>

        {/* Right Column - Form */}
        <div className="register-right">
          {message.text && (
            <Message
              type={message.type}
              message={message.text}
              onClose={() => setMessage({ type: '', text: '' })}
            />
          )}

          <form onSubmit={handleSubmit} className="register-form">
            <div className="register-form-header">
              <h2 className="register-form-title">{t('create_account', 'Créer un compte')}</h2>
              <p className="register-form-subtitle">
                {t('register_subtitle', 'Remplissez le formulaire pour commencer')}
              </p>
            </div>

            <div className="register-form-fields">
              <div className="form-group">
                <label htmlFor="name">
                  <User size={16} className="label-icon" />
                  {t('full_name', 'Nom complet')}
                </label>
                <div className="input-wrapper">
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder={t('name_placeholder', 'Jean Dupont')}
                    className={errors.name ? 'error' : ''}
                    disabled={loading}
                    autoComplete="name"
                  />
                </div>
                {errors.name && <span className="error-text">{errors.name}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="email">
                  <Mail size={16} className="label-icon" />
                  {t('email', 'Email')}
                </label>
                <div className="input-wrapper">
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder={t('email_placeholder', 'jean@email.com')}
                    className={errors.email ? 'error' : ''}
                    disabled={loading}
                    autoComplete="email"
                  />
                </div>
                {errors.email && <span className="error-text">{errors.email}</span>}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="password">
                    <Lock size={16} className="label-icon" />
                    {t('password', 'Mot de passe')}
                  </label>
                  <div className="input-wrapper">
                    <input
                      type="password"
                      id="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="••••••••"
                      className={errors.password ? 'error' : ''}
                      disabled={loading}
                      autoComplete="new-password"
                    />
                  </div>
                  {errors.password && <span className="error-text">{errors.password}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="confirmPassword">
                    <ShieldCheck size={16} className="label-icon" />
                    {t('confirm_password', 'Confirmer')}
                  </label>
                  <div className="input-wrapper">
                    <input
                      type="password"
                      id="confirmPassword"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="••••••••"
                      className={errors.confirmPassword ? 'error' : ''}
                      disabled={loading}
                      autoComplete="new-password"
                    />
                  </div>
                  {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
                </div>
              </div>
            </div>

            <button 
              type="submit" 
              className="register-button"
              disabled={loading}
            >
              {loading ? (
                <Spinner size="small" text="" />
              ) : (
                <>
                  <span>{t('register_button', "S'inscrire")}</span>
                  <ArrowRight size={18} className="button-icon" />
                </>
              )}
            </button>

            <p className="login-link">
              {t('have_account', 'Déjà un compte ?')} 
              <Link to="/login">{t('login', 'Se connecter')}</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Register;