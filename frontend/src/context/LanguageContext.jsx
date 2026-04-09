// frontend/src/context/LanguageContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';

const LanguageContext = createContext();

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export const LanguageProvider = ({ children }) => {
  const { i18n } = useTranslation();
  const [currentLang, setCurrentLang] = useState(i18n.language || 'fr');

  const changeLanguage = useCallback((lang) => {
    i18n.changeLanguage(lang);
    setCurrentLang(lang);
    localStorage.setItem('language', lang);
    
    // Changer la direction du texte pour l'arabe
    if (lang === 'ar') {
      document.body.dir = 'rtl';
      document.body.classList.add('rtl');
    } else {
      document.body.dir = 'ltr';
      document.body.classList.remove('rtl');
    }
  }, [i18n]);

  useEffect(() => {
    const savedLang = localStorage.getItem('language');
    if (savedLang && ['fr', 'en', 'ar'].includes(savedLang)) {
      changeLanguage(savedLang);
    }
  }, [changeLanguage]);

  const languages = [
    { code: 'fr', name: 'Français', flag: '🇫🇷' },
    { code: 'en', name: 'English', flag: '🇬🇧' },
    { code: 'ar', name: 'العربية', flag: '🇸🇦' }
  ];

  return (
    <LanguageContext.Provider value={{ currentLang, changeLanguage, languages }}>
      {children}
    </LanguageContext.Provider>
  );
};