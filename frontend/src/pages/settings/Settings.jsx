// frontend/src/pages/settings/Settings.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import './Settings.css';

const Settings = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { darkMode, toggleDarkMode } = useTheme();
  const { currentLang, changeLanguage, languages } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [activeSection, setActiveSection] = useState('general');

  // ========== PRÉFÉRENCES GÉNÉRALES ==========
  const [preferences, setPreferences] = useState({
    notifications: localStorage.getItem('notifications') !== 'false',
    emailNotifications: localStorage.getItem('emailNotifications') !== 'false',
    autoSave: localStorage.getItem('autoSave') !== 'false',
    compactView: localStorage.getItem('compactView') === 'true',
    defaultDashboardView: localStorage.getItem('defaultDashboardView') || 'month',
    dateFormat: localStorage.getItem('dateFormat') || 'dd/mm/yyyy',
    currency: localStorage.getItem('currency') || '€',
    numberFormat: localStorage.getItem('numberFormat') || 'space'
  });

  // ========== PARAMÈTRES FACTURES ==========
  const [invoiceSettings, setInvoiceSettings] = useState({
    defaultDueDays: localStorage.getItem('defaultDueDays') || '30',
    defaultInvoiceStatus: localStorage.getItem('defaultInvoiceStatus') || 'pending',
    autoGenerateNumber: localStorage.getItem('autoGenerateNumber') !== 'false',
    invoicePrefix: localStorage.getItem('invoicePrefix') || 'FACT',
    invoiceNumberFormat: localStorage.getItem('invoiceNumberFormat') || 'YYYY-####',
    showTaxDetails: localStorage.getItem('showTaxDetails') !== 'false',
    includeDiscount: localStorage.getItem('includeDiscount') !== 'false',
    autoSendEmail: localStorage.getItem('autoSendEmail') === 'true',
    reminderDays: localStorage.getItem('reminderDays') || '7,3,1',
    paymentReminder: localStorage.getItem('paymentReminder') !== 'false',
    invoiceFooter: localStorage.getItem('invoiceFooter') || 'Merci de votre confiance',
    invoiceLogo: localStorage.getItem('invoiceLogo') || null,
    invoiceColor: localStorage.getItem('invoiceColor') || '#4f46e5'
  });

  // ========== PARAMÈTRES PRODUITS ==========
  const [productSettings, setProductSettings] = useState({
    lowStockThreshold: localStorage.getItem('lowStockThreshold') || '10',
    lowStockAlert: localStorage.getItem('lowStockAlert') !== 'false',
    autoUpdateStock: localStorage.getItem('autoUpdateStock') !== 'false',
    productReferenceFormat: localStorage.getItem('productReferenceFormat') || 'REF-####',
    enableProductImages: localStorage.getItem('enableProductImages') !== 'false',
    defaultUnit: localStorage.getItem('defaultUnit') || 'pce',
    showStockValue: localStorage.getItem('showStockValue') !== 'false',
    enableBarcode: localStorage.getItem('enableBarcode') !== 'false',
    autoCalculateProfit: localStorage.getItem('autoCalculateProfit') !== 'false'
  });

  // ========== GESTION DU TEMPS ==========
  const [timeSettings, setTimeSettings] = useState({
    workingDays: localStorage.getItem('workingDays') || '1,2,3,4,5',
    workingHoursStart: localStorage.getItem('workingHoursStart') || '09:00',
    workingHoursEnd: localStorage.getItem('workingHoursEnd') || '18:00',
    timeZone: localStorage.getItem('timeZone') || 'Europe/Paris',
    firstDayOfWeek: localStorage.getItem('firstDayOfWeek') || 'monday',
    enableTimeTracking: localStorage.getItem('enableTimeTracking') !== 'false',
    autoLogoutMinutes: localStorage.getItem('autoLogoutMinutes') || '30',
    sessionTimeout: localStorage.getItem('sessionTimeout') !== 'false',
    dateRangeDefault: localStorage.getItem('dateRangeDefault') || 'month',
    reminderTime: localStorage.getItem('reminderTime') || '09:00'
  });

  const sections = [
    { id: 'general', name: 'Général', icon: '⚙️' },
    { id: 'invoices', name: 'Factures', icon: '📄' },
    { id: 'products', name: 'Produits', icon: '📦' },
    { id: 'time', name: 'Gestion du temps', icon: '⏰' }
  ];

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  const handlePreferenceChange = (key, value) => {
    setPreferences(prev => ({ ...prev, [key]: value }));
    localStorage.setItem(key, value);
    showMessage('success', 'Préférence enregistrée');
  };

  const handleInvoiceSettingChange = (key, value) => {
    setInvoiceSettings(prev => ({ ...prev, [key]: value }));
    localStorage.setItem(key, value);
    showMessage('success', 'Paramètre facture enregistré');
  };

  const handleProductSettingChange = (key, value) => {
    setProductSettings(prev => ({ ...prev, [key]: value }));
    localStorage.setItem(key, value);
    showMessage('success', 'Paramètre produit enregistré');
  };

  const handleTimeSettingChange = (key, value) => {
    setTimeSettings(prev => ({ ...prev, [key]: value }));
    localStorage.setItem(key, value);
    showMessage('success', 'Paramètre temps enregistré');
  };

  const goBackToDashboard = () => {
    navigate('/dashboard');
  };

  if (loading) return <Spinner size="large" text={t('loading', 'Chargement...')} />;

  return (
    <div className="settings-container settings-page-shell">
      {message.text && (
        <Message type={message.type} message={message.text} onClose={() => setMessage({ type: '', text: '' })} />
      )}

      <div className="settings-header">
        <h1 className="settings-title">Paramètres</h1>
        <p className="settings-subtitle">Gérez vos préférences et configurations avancées</p>
      </div>

      <div className="settings-layout">
        {/* Sidebar avec bouton retour */}
        <div className="settings-sidebar">
          {/* Bouton Retour au Dashboard */}
          <button className="sidebar-back-btn" onClick={goBackToDashboard}>
            <span className="back-icon">←</span>
            <span className="back-text">Retour au tableau de bord</span>
          </button>
          
          <div className="sidebar-divider"></div>
          
          {/* Navigation des sections */}
          {sections.map(section => (
            <button
              key={section.id}
              className={`settings-nav-btn ${activeSection === section.id ? 'active' : ''}`}
              onClick={() => setActiveSection(section.id)}
            >
              <span className="nav-icon">{section.icon}</span>
              <span className="nav-name">{section.name}</span>
            </button>
          ))}
        </div>

        {/* Contenu principal */}
        <div className="settings-content">
          {/* ========== SECTION GÉNÉRAL ========== */}
          {activeSection === 'general' && (
            <div className="settings-section">
              <h2>⚙️ Préférences générales</h2>
              
              <div className="settings-group">
                <h3>Apparence</h3>
                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">🌙</span>
                    <div>
                      <h4>Mode sombre</h4>
                      <p>Activer le mode sombre pour une expérience plus confortable</p>
                    </div>
                  </div>
                  <label className="switch">
                    <input type="checkbox" checked={darkMode} onChange={toggleDarkMode} />
                    <span className="slider round"></span>
                  </label>
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">🌍</span>
                    <div>
                      <h4>Langue</h4>
                      <p>Choisissez votre langue préférée</p>
                    </div>
                  </div>
                  <select 
                    value={currentLang} 
                    onChange={(e) => changeLanguage(e.target.value)} 
                    className="language-select"
                  >
                    {languages.map(lang => (
                      <option key={lang.code} value={lang.code}>{lang.flag} {lang.name}</option>
                    ))}
                  </select>
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">📋</span>
                    <div>
                      <h4>Vue compacte</h4>
                      <p>Afficher plus d'informations par écran</p>
                    </div>
                  </div>
                  <label className="switch">
                    <input 
                      type="checkbox" 
                      checked={preferences.compactView} 
                      onChange={(e) => handlePreferenceChange('compactView', e.target.checked)} 
                    />
                    <span className="slider round"></span>
                  </label>
                </div>
              </div>

              <div className="settings-group">
                <h3>Affichage</h3>
                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">📅</span>
                    <div>
                      <h4>Vue par défaut du tableau de bord</h4>
                      <p>Période affichée par défaut</p>
                    </div>
                  </div>
                  <select 
                    value={preferences.defaultDashboardView} 
                    onChange={(e) => handlePreferenceChange('defaultDashboardView', e.target.value)}
                    className="settings-select"
                  >
                    <option value="week">Semaine</option>
                    <option value="month">Mois</option>
                    <option value="year">Année</option>
                  </select>
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">📅</span>
                    <div>
                      <h4>Format de date</h4>
                      <p>Choisissez le format d'affichage des dates</p>
                    </div>
                  </div>
                  <select 
                    value={preferences.dateFormat} 
                    onChange={(e) => handlePreferenceChange('dateFormat', e.target.value)}
                    className="settings-select"
                  >
                    <option value="dd/mm/yyyy">DD/MM/YYYY (31/12/2024)</option>
                    <option value="mm/dd/yyyy">MM/DD/YYYY (12/31/2024)</option>
                    <option value="yyyy-mm-dd">YYYY-MM-DD (2024-12-31)</option>
                  </select>
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">💰</span>
                    <div>
                      <h4>Devise</h4>
                      <p>Devise utilisée pour les montants</p>
                    </div>
                  </div>
                  <select 
                    value={preferences.currency} 
                    onChange={(e) => handlePreferenceChange('currency', e.target.value)}
                    className="settings-select"
                  >
                    <option value="€">Euro (€)</option>
                    <option value="$">Dollar ($)</option>
                    <option value="£">Livre (£)</option>
                    <option value="DT">Dinar (DT)</option>
                  </select>
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">🔢</span>
                    <div>
                      <h4>Format des nombres</h4>
                      <p>Séparateur des milliers</p>
                    </div>
                  </div>
                  <select 
                    value={preferences.numberFormat} 
                    onChange={(e) => handlePreferenceChange('numberFormat', e.target.value)}
                    className="settings-select"
                  >
                    <option value="space">1 000 000 (espace)</option>
                    <option value="comma">1,000,000 (virgule)</option>
                    <option value="dot">1.000.000 (point)</option>
                    <option value="none">1000000 (aucun)</option>
                  </select>
                </div>
              </div>

              <div className="settings-group">
                <h3>Productivité</h3>
                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">💾</span>
                    <div>
                      <h4>Sauvegarde automatique</h4>
                      <p>Sauvegarder automatiquement les données en cours d'édition</p>
                    </div>
                  </div>
                  <label className="switch">
                    <input 
                      type="checkbox" 
                      checked={preferences.autoSave} 
                      onChange={(e) => handlePreferenceChange('autoSave', e.target.checked)} 
                    />
                    <span className="slider round"></span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* ========== SECTION FACTURES ========== */}
          {activeSection === 'invoices' && (
            <div className="settings-section">
              <h2>📄 Paramètres des factures</h2>

              <div className="settings-group">
                <h3>Numérotation</h3>
                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">🔢</span>
                    <div>
                      <h4>Génération automatique</h4>
                      <p>Générer automatiquement le numéro de facture</p>
                    </div>
                  </div>
                  <label className="switch">
                    <input 
                      type="checkbox" 
                      checked={invoiceSettings.autoGenerateNumber} 
                      onChange={(e) => handleInvoiceSettingChange('autoGenerateNumber', e.target.checked)} 
                    />
                    <span className="slider round"></span>
                  </label>
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">🏷️</span>
                    <div>
                      <h4>Préfixe du numéro</h4>
                      <p>Exemple: FACT, INV, F-</p>
                    </div>
                  </div>
                  <input 
                    type="text" 
                    value={invoiceSettings.invoicePrefix} 
                    onChange={(e) => handleInvoiceSettingChange('invoicePrefix', e.target.value)}
                    className="settings-input"
                    placeholder="FACT"
                  />
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">📋</span>
                    <div>
                      <h4>Format du numéro</h4>
                      <p>YYYY = année, MM = mois, #### = compteur</p>
                    </div>
                  </div>
                  <input 
                    type="text" 
                    value={invoiceSettings.invoiceNumberFormat} 
                    onChange={(e) => handleInvoiceSettingChange('invoiceNumberFormat', e.target.value)}
                    className="settings-input"
                    placeholder="YYYY-####"
                  />
                </div>
              </div>

              <div className="settings-group">
                <h3>Échéances et rappels</h3>
                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">📅</span>
                    <div>
                      <h4>Échéance par défaut (jours)</h4>
                      <p>Nombre de jours avant l'échéance</p>
                    </div>
                  </div>
                  <input 
                    type="number" 
                    value={invoiceSettings.defaultDueDays} 
                    onChange={(e) => handleInvoiceSettingChange('defaultDueDays', e.target.value)}
                    className="settings-input small"
                    min="0"
                    max="365"
                  />
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">🔔</span>
                    <div>
                      <h4>Rappels de paiement</h4>
                      <p>Envoyer des rappels pour les factures impayées</p>
                    </div>
                  </div>
                  <label className="switch">
                    <input 
                      type="checkbox" 
                      checked={invoiceSettings.paymentReminder} 
                      onChange={(e) => handleInvoiceSettingChange('paymentReminder', e.target.checked)} 
                    />
                    <span className="slider round"></span>
                  </label>
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">⏰</span>
                    <div>
                      <h4>Jours de rappel</h4>
                      <p>Séparés par des virgules (ex: 7,3,1)</p>
                    </div>
                  </div>
                  <input 
                    type="text" 
                    value={invoiceSettings.reminderDays} 
                    onChange={(e) => handleInvoiceSettingChange('reminderDays', e.target.value)}
                    className="settings-input"
                    placeholder="7,3,1"
                  />
                </div>
              </div>

              <div className="settings-group">
                <h3>Contenu</h3>
                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">📝</span>
                    <div>
                      <h4>Pied de page</h4>
                      <p>Texte affiché en bas des factures</p>
                    </div>
                  </div>
                  <textarea 
                    value={invoiceSettings.invoiceFooter} 
                    onChange={(e) => handleInvoiceSettingChange('invoiceFooter', e.target.value)}
                    className="settings-textarea"
                    rows="2"
                    placeholder="Merci de votre confiance"
                  />
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">🎨</span>
                    <div>
                      <h4>Couleur des factures</h4>
                      <p>Couleur principale des factures PDF</p>
                    </div>
                  </div>
                  <input 
                    type="color" 
                    value={invoiceSettings.invoiceColor} 
                    onChange={(e) => handleInvoiceSettingChange('invoiceColor', e.target.value)}
                    className="color-picker"
                  />
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">📧</span>
                    <div>
                      <h4>Envoi automatique</h4>
                      <p>Envoyer automatiquement la facture par email à la création</p>
                    </div>
                  </div>
                  <label className="switch">
                    <input 
                      type="checkbox" 
                      checked={invoiceSettings.autoSendEmail} 
                      onChange={(e) => handleInvoiceSettingChange('autoSendEmail', e.target.checked)} 
                    />
                    <span className="slider round"></span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* ========== SECTION PRODUITS ========== */}
          {activeSection === 'products' && (
            <div className="settings-section">
              <h2>📦 Paramètres des produits</h2>

              <div className="settings-group">
                <h3>Stock</h3>
                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">⚠️</span>
                    <div>
                      <h4>Seuil d'alerte stock faible</h4>
                      <p>Alertes lorsque le stock descend en dessous de ce seuil</p>
                    </div>
                  </div>
                  <input 
                    type="number" 
                    value={productSettings.lowStockThreshold} 
                    onChange={(e) => handleProductSettingChange('lowStockThreshold', e.target.value)}
                    className="settings-input small"
                    min="0"
                  />
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">🔔</span>
                    <div>
                      <h4>Alertes stock faible</h4>
                      <p>Recevoir des notifications pour les stocks faibles</p>
                    </div>
                  </div>
                  <label className="switch">
                    <input 
                      type="checkbox" 
                      checked={productSettings.lowStockAlert} 
                      onChange={(e) => handleProductSettingChange('lowStockAlert', e.target.checked)} 
                    />
                    <span className="slider round"></span>
                  </label>
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">🔄</span>
                    <div>
                      <h4>Mise à jour automatique du stock</h4>
                      <p>Le stock est automatiquement mis à jour lors des ventes</p>
                    </div>
                  </div>
                  <label className="switch">
                    <input 
                      type="checkbox" 
                      checked={productSettings.autoUpdateStock} 
                      onChange={(e) => handleProductSettingChange('autoUpdateStock', e.target.checked)} 
                    />
                    <span className="slider round"></span>
                  </label>
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">💰</span>
                    <div>
                      <h4>Afficher la valeur du stock</h4>
                      <p>Montrer la valeur totale du stock</p>
                    </div>
                  </div>
                  <label className="switch">
                    <input 
                      type="checkbox" 
                      checked={productSettings.showStockValue} 
                      onChange={(e) => handleProductSettingChange('showStockValue', e.target.checked)} 
                    />
                    <span className="slider round"></span>
                  </label>
                </div>
              </div>

              <div className="settings-group">
                <h3>Références</h3>
                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">🏷️</span>
                    <div>
                      <h4>Format de référence produit</h4>
                      <p>#### = compteur automatique</p>
                    </div>
                  </div>
                  <input 
                    type="text" 
                    value={productSettings.productReferenceFormat} 
                    onChange={(e) => handleProductSettingChange('productReferenceFormat', e.target.value)}
                    className="settings-input"
                    placeholder="REF-####"
                  />
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">📸</span>
                    <div>
                      <h4>Activer les images produits</h4>
                      <p>Permettre l'ajout d'images pour les produits</p>
                    </div>
                  </div>
                  <label className="switch">
                    <input 
                      type="checkbox" 
                      checked={productSettings.enableProductImages} 
                      onChange={(e) => handleProductSettingChange('enableProductImages', e.target.checked)} 
                    />
                    <span className="slider round"></span>
                  </label>
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">🔢</span>
                    <div>
                      <h4>Code-barres</h4>
                      <p>Activer la gestion des codes-barres</p>
                    </div>
                  </div>
                  <label className="switch">
                    <input 
                      type="checkbox" 
                      checked={productSettings.enableBarcode} 
                      onChange={(e) => handleProductSettingChange('enableBarcode', e.target.checked)} 
                    />
                    <span className="slider round"></span>
                  </label>
                </div>
              </div>

              <div className="settings-group">
                <h3>Prix et marges</h3>
                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">📊</span>
                    <div>
                      <h4>Calcul automatique de la marge</h4>
                      <p>Calculer automatiquement la marge bénéficiaire</p>
                    </div>
                  </div>
                  <label className="switch">
                    <input 
                      type="checkbox" 
                      checked={productSettings.autoCalculateProfit} 
                      onChange={(e) => handleProductSettingChange('autoCalculateProfit', e.target.checked)} 
                    />
                    <span className="slider round"></span>
                  </label>
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">📦</span>
                    <div>
                      <h4>Unité par défaut</h4>
                      <p>Unité de mesure pour les produits</p>
                    </div>
                  </div>
                  <select 
                    value={productSettings.defaultUnit} 
                    onChange={(e) => handleProductSettingChange('defaultUnit', e.target.value)}
                    className="settings-select"
                  >
                    <option value="pce">Pièce (pce)</option>
                    <option value="kg">Kilogramme (kg)</option>
                    <option value="g">Gramme (g)</option>
                    <option value="l">Litre (l)</option>
                    <option value="m">Mètre (m)</option>
                    <option value="h">Heure (h)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* ========== SECTION GESTION DU TEMPS ========== */}
          {activeSection === 'time' && (
            <div className="settings-section">
              <h2>⏰ Gestion du temps</h2>

              <div className="settings-group">
                <h3>Horaires de travail</h3>
                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">📅</span>
                    <div>
                      <h4>Jours ouvrés</h4>
                      <p>Jours de travail de l'entreprise</p>
                    </div>
                  </div>
                  <div className="weekdays-selector">
                    {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((day, index) => {
                      const dayNum = index + 1;
                      const isSelected = timeSettings.workingDays.split(',').includes(dayNum.toString());
                      return (
                        <button
                          key={dayNum}
                          className={`weekday-btn ${isSelected ? 'active' : ''}`}
                          onClick={() => {
                            let newDays = timeSettings.workingDays.split(',');
                            if (isSelected) {
                              newDays = newDays.filter(d => d !== dayNum.toString());
                            } else {
                              newDays.push(dayNum.toString());
                            }
                            newDays.sort((a, b) => a - b);
                            handleTimeSettingChange('workingDays', newDays.join(','));
                          }}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">⏰</span>
                    <div>
                      <h4>Heure de début</h4>
                      <p>Heure de début de journée</p>
                    </div>
                  </div>
                  <input 
                    type="time" 
                    value={timeSettings.workingHoursStart} 
                    onChange={(e) => handleTimeSettingChange('workingHoursStart', e.target.value)}
                    className="settings-input small"
                  />
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">⏰</span>
                    <div>
                      <h4>Heure de fin</h4>
                      <p>Heure de fin de journée</p>
                    </div>
                  </div>
                  <input 
                    type="time" 
                    value={timeSettings.workingHoursEnd} 
                    onChange={(e) => handleTimeSettingChange('workingHoursEnd', e.target.value)}
                    className="settings-input small"
                  />
                </div>
              </div>

              <div className="settings-group">
                <h3>Fuseau horaire</h3>
                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">🌍</span>
                    <div>
                      <h4>Fuseau horaire</h4>
                      <p>Fuseau horaire de l'entreprise</p>
                    </div>
                  </div>
                  <select 
                    value={timeSettings.timeZone} 
                    onChange={(e) => handleTimeSettingChange('timeZone', e.target.value)}
                    className="settings-select"
                  >
                    <option value="Europe/Paris">Europe/Paris (UTC+1)</option>
                    <option value="Europe/London">Europe/London (UTC+0)</option>
                    <option value="America/New_York">America/New_York (UTC-5)</option>
                    <option value="Asia/Dubai">Asia/Dubai (UTC+4)</option>
                    <option value="Africa/Tunis">Africa/Tunis (UTC+1)</option>
                  </select>
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">📅</span>
                    <div>
                      <h4>Premier jour de la semaine</h4>
                      <p>Jour considéré comme le début de semaine</p>
                    </div>
                  </div>
                  <select 
                    value={timeSettings.firstDayOfWeek} 
                    onChange={(e) => handleTimeSettingChange('firstDayOfWeek', e.target.value)}
                    className="settings-select"
                  >
                    <option value="monday">Lundi</option>
                    <option value="sunday">Dimanche</option>
                  </select>
                </div>
              </div>

              <div className="settings-group">
                <h3>Sécurité</h3>
                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">⏱️</span>
                    <div>
                      <h4>Déconnexion automatique (minutes)</h4>
                      <p>Déconnexion après inactivité</p>
                    </div>
                  </div>
                  <input 
                    type="number" 
                    value={timeSettings.autoLogoutMinutes} 
                    onChange={(e) => handleTimeSettingChange('autoLogoutMinutes', e.target.value)}
                    className="settings-input small"
                    min="5"
                    max="120"
                  />
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">🔒</span>
                    <div>
                      <h4>Timeout de session</h4>
                      <p>Fermer la session après inactivité</p>
                    </div>
                  </div>
                  <label className="switch">
                    <input 
                      type="checkbox" 
                      checked={timeSettings.sessionTimeout} 
                      onChange={(e) => handleTimeSettingChange('sessionTimeout', e.target.checked)} 
                    />
                    <span className="slider round"></span>
                  </label>
                </div>
              </div>

              <div className="settings-group">
                <h3>Plannings</h3>
                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">📊</span>
                    <div>
                      <h4>Période par défaut des rapports</h4>
                      <p>Période affichée par défaut dans les graphiques</p>
                    </div>
                  </div>
                  <select 
                    value={timeSettings.dateRangeDefault} 
                    onChange={(e) => handleTimeSettingChange('dateRangeDefault', e.target.value)}
                    className="settings-select"
                  >
                    <option value="week">Cette semaine</option>
                    <option value="month">Ce mois</option>
                    <option value="quarter">Ce trimestre</option>
                    <option value="year">Cette année</option>
                  </select>
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">⏰</span>
                    <div>
                      <h4>Heure des rappels</h4>
                      <p>Heure à laquelle les rappels sont envoyés</p>
                    </div>
                  </div>
                  <input 
                    type="time" 
                    value={timeSettings.reminderTime} 
                    onChange={(e) => handleTimeSettingChange('reminderTime', e.target.value)}
                    className="settings-input small"
                  />
                </div>

                <div className="preference-item">
                  <div className="preference-info">
                    <span className="preference-icon">⏱️</span>
                    <div>
                      <h4>Suivi du temps</h4>
                      <p>Activer le suivi du temps passé sur les tâches</p>
                    </div>
                  </div>
                  <label className="switch">
                    <input 
                      type="checkbox" 
                      checked={timeSettings.enableTimeTracking} 
                      onChange={(e) => handleTimeSettingChange('enableTimeTracking', e.target.checked)} 
                    />
                    <span className="slider round"></span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bouton réinitialisation */}
      <div className="settings-footer">
        <button className="btn-reset" onClick={() => {
          if (window.confirm('Réinitialiser tous les paramètres par défaut ?')) {
            localStorage.clear();
            window.location.reload();
          }
        }}>
          Réinitialiser tous les paramètres
        </button>
      </div>
    </div>
  );
};

export default Settings;
