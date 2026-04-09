// frontend/src/services/authService.js
import api from './api';

export const authService = {
  // ========== INSCRIPTION ==========
  register: async (userData) => {
    try {
      const normalizedEmail = String(userData?.email || '').trim().toLowerCase();
      const payload = { ...userData, email: normalizedEmail };
      console.log('📝 Tentative d\'inscription:', payload.email);
      const response = await api.post('/auth/register', payload);
      console.log('✅ Inscription réussie:', response.data);
      if (response.data && response.data.data && response.data.data.token) {
        return response.data;
      } else {
        throw new Error('Token manquant dans la réponse');
      }
    } catch (error) {
      console.error('❌ Erreur inscription:', error.response?.data || error.message);
      throw error;
    }
  },

  // ========== CONNEXION ==========
  login: async (email, password) => {
    try {
      const normalizedEmail = String(email || '').trim().toLowerCase();
      console.log('🔑 Tentative de connexion:', normalizedEmail);
      const response = await api.post('/auth/login', { email: normalizedEmail, password });
      console.log('✅ Connexion réussie:', response.data);
      if (response.data && response.data.data && response.data.data.token) {
        return response.data;
      } else {
        throw new Error('Token manquant dans la réponse');
      }
    } catch (error) {
      console.error('❌ Erreur connexion:', error.response?.data || error.message);
      throw error;
    }
  },

  // ========== CRÉER UNE ENTREPRISE ==========
  createCompany: async (companyData) => {
    try {
      const response = await api.post('/auth/create-company', companyData);
      return response.data;
    } catch (error) {
      console.error('❌ Erreur création entreprise:', error);
      throw error;
    }
  },

  // ========== REJOINDRE UNE ENTREPRISE ==========
  joinCompany: async (companyId) => {
    try {
      const response = await api.post('/auth/join-company', { companyId });
      return response.data;
    } catch (error) {
      console.error('❌ Erreur pour rejoindre entreprise:', error);
      throw error;
    }
  },

  // ========== CHANGER D'ENTREPRISE ==========
  switchCompany: async (companyId) => {
    try {
      const response = await api.post('/auth/switch-company', { companyId });
      return response.data;
    } catch (error) {
      console.error('❌ Erreur changement entreprise:', error);
      throw error;
    }
  },

  // ========== DÉCONNEXION ==========
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('currentCompany');
    console.log('👋 Déconnexion réussie');
  },

  // ========== RÉCUPÉRER L'UTILISATEUR CONNECTÉ ==========
  getCurrentUser: () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  // ========== RÉCUPÉRER LE TOKEN ==========
  getToken: () => {
    return localStorage.getItem('token');
  },

  // ========== VÉRIFIER SI L'UTILISATEUR EST CONNECTÉ ==========
  isAuthenticated: () => {
    const token = localStorage.getItem('token');
    return token !== null;
  },

  // ========== RÉINITIALISATION PAR OTP (EMAIL / SMS) ==========
  // 1. Demander un code OTP
  requestPasswordReset: async (payload) => {
    // payload peut être une chaîne (email/téléphone) ou un objet { identifier, send }
    const body = typeof payload === 'string' ? { identifier: payload } : payload;
    const response = await api.post('/auth/request-password-reset', body);
    return response.data;
  },

  // 2. Vérifier l'OTP et obtenir un token temporaire
  verifyOtp: async (identifier, otpCode) => {
    const response = await api.post('/auth/verify-otp', { identifier, otpCode });
    return response.data;
  },

  // 3. Réinitialiser le mot de passe avec le token temporaire
  resetPasswordWithToken: async (tempToken, newPassword) => {
    const response = await api.post('/auth/reset-password-with-token', { tempToken, newPassword });
    return response.data;
  }
};

// Exports nommés pour compatibilité avec les anciennes pages (si nécessaire)
export const forgotPassword = authService.requestPasswordReset;
export const resetPassword = authService.resetPasswordWithToken;