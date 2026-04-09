// frontend/src/services/subscriptionService.js
import api from './api';

export const subscriptionService = {
  // Récupérer tous les abonnements
  getAll: async () => {
    try {
      const response = await api.get('/subscriptions');
      return response.data;
    } catch (error) {
      console.error('Erreur getAll subscriptions:', error);
      throw error;
    }
  },

  // Récupérer un abonnement par ID
  getById: async (id) => {
    try {
      const response = await api.get(`/subscriptions/${id}`);
      return response.data;
    } catch (error) {
      console.error('Erreur getById subscription:', error);
      throw error;
    }
  },

  // Créer un abonnement
  create: async (data) => {
    try {
      const response = await api.post('/subscriptions', data);
      return response.data;
    } catch (error) {
      console.error('Erreur create subscription:', error);
      throw error;
    }
  },

  // Mettre à jour un abonnement
  update: async (id, data) => {
    try {
      const response = await api.put(`/subscriptions/${id}`, data);
      return response.data;
    } catch (error) {
      console.error('Erreur update subscription:', error);
      throw error;
    }
  },

  // Suspendre un abonnement
  pause: async (id) => {
    try {
      const response = await api.patch(`/subscriptions/${id}/pause`);
      return response.data;
    } catch (error) {
      console.error('Erreur pause subscription:', error);
      throw error;
    }
  },

  // Réactiver un abonnement
  resume: async (id) => {
    try {
      const response = await api.patch(`/subscriptions/${id}/resume`);
      return response.data;
    } catch (error) {
      console.error('Erreur resume subscription:', error);
      throw error;
    }
  },

  // Annuler un abonnement
  cancel: async (id) => {
    try {
      const response = await api.delete(`/subscriptions/${id}`);
      return response.data;
    } catch (error) {
      console.error('Erreur cancel subscription:', error);
      throw error;
    }
  },

  // Récupérer les factures d'un abonnement
  getInvoices: async (id) => {
    try {
      const response = await api.get(`/subscriptions/${id}/invoices`);
      return response.data;
    } catch (error) {
      console.error('Erreur getInvoices subscription:', error);
      throw error;
    }
  }
};