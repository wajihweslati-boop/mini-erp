// frontend/src/pages/settings/tabs/PreferencesTab.jsx
import React, { useState } from 'react';
import { useLanguage } from '../../../context/LanguageContext';

const PreferencesTab = ({ darkMode, toggleDarkMode, showMessage }) => {
  const { currentLang, changeLanguage, languages } = useLanguage();
  const [preferences, setPreferences] = useState({
    compactView: localStorage.getItem('compactView') === 'true',
    autoSave: localStorage.getItem('autoSave') !== 'false',
    confirmDelete: localStorage.getItem('confirmDelete') !== 'false'
  });

  const handlePreferenceChange = (key, value) => {
    setPreferences(prev => ({ ...prev, [key]: value }));
    localStorage.setItem(key, value);
    showMessage('success', 'Préférence enregistrée');
  };

  return (
    <div className="settings-tab-content">
      <h2>Préférences</h2>
      <p>Personnalisez votre expérience</p>

      <div className="preferences-list">
        {/* Mode sombre */}
        <div className="preference-item">
          <div className="preference-info">
            <span className="preference-icon">🌙</span>
            <div>
              <h4>Mode sombre</h4>
              <p>Activer le mode sombre pour une expérience plus confortable la nuit</p>
            </div>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={darkMode}
              onChange={toggleDarkMode}
            />
            <span className="slider round"></span>
          </label>
        </div>

        {/* Langue */}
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
              <option key={lang.code} value={lang.code}>
                {lang.flag} {lang.name}
              </option>
            ))}
          </select>
        </div>

        {/* Vue compacte */}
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

        {/* Sauvegarde automatique */}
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

        {/* Confirmation de suppression */}
        <div className="preference-item">
          <div className="preference-info">
            <span className="preference-icon">🗑️</span>
            <div>
              <h4>Confirmer la suppression</h4>
              <p>Demander une confirmation avant de supprimer des données</p>
            </div>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={preferences.confirmDelete}
              onChange={(e) => handlePreferenceChange('confirmDelete', e.target.checked)}
            />
            <span className="slider round"></span>
          </label>
        </div>
      </div>

      <button className="btn-secondary" onClick={() => {
        setPreferences({ compactView: false, autoSave: true, confirmDelete: true });
        localStorage.setItem('compactView', false);
        localStorage.setItem('autoSave', true);
        localStorage.setItem('confirmDelete', true);
        showMessage('success', 'Préférences réinitialisées');
      }}>
        Réinitialiser les préférences
      </button>
    </div>
  );
};

export default PreferencesTab;