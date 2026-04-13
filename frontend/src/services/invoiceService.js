// frontend/src/services/invoiceService.js
import api from './api';

export const invoiceService = {
  // Récupérer toutes les factures
  getAll: async () => {
    try {
      const response = await api.get('/invoices');
      return response.data;
    } catch (error) {
      console.error('Erreur getAll invoices:', error);
      throw error;
    }
  },

  // Récupérer une facture par ID (avec détails complets)
  getById: async (id) => {
    try {
      const response = await api.get(`/invoices/${id}`);
      console.log('getById réponse:', response.data);
      return response.data;
    } catch (error) {
      console.error('Erreur getById invoice:', error);
      throw error;
    }
  },

  // Créer une facture
  create: async (data) => {
    try {
      const response = await api.post('/invoices', data);
      return response.data;
    } catch (error) {
      console.error('Erreur create invoice:', error);
      throw error;
    }
  },

  // Mettre à jour le statut d'une facture
  updateStatus: async (id, status) => {
    try {
      const response = await api.put(`/invoices/${id}/status`, { status });
      return response.data;
    } catch (error) {
      console.error('Erreur updateStatus invoice:', error);
      throw error;
    }
  },

  // Supprimer une facture
  delete: async (id) => {
    try {
      const response = await api.delete(`/invoices/${id}`);
      return response.data;
    } catch (error) {
      console.error('Erreur delete invoice:', error);
      throw error;
    }
  },

  // Récupérer les statistiques des factures
  getStats: async () => {
    try {
      const response = await api.get('/invoices/stats');
      return response.data;
    } catch (error) {
      console.error('Erreur getStats invoices:', error);
      throw error;
    }
  },

  // Récupérer les factures impayées
  getOverdue: async () => {
    try {
      const response = await api.get('/invoices/overdue');
      return response.data;
    } catch (error) {
      console.error('Erreur getOverdue invoices:', error);
      throw error;
    }
  },

  // Envoyer une facture par email
  sendByEmail: async (id, email) => {
    try {
      const response = await api.post(`/invoices/${id}/send-email`, { email });
      return response.data;
    } catch (error) {
      console.error('Erreur sendByEmail invoice:', error);
      throw error;
    }
  },

  // Récupérer invoice par payment token (pour lien paiement public)
  getByPaymentToken: async (token) => {
    try {
      const response = await api.get(`/invoices/payment/${token}`, {
        // Ne pas utiliser le header Authorization pour ce endpoint public
        headers: { Authorization: '' }
      });
      return response.data;
    } catch (error) {
      console.error('Erreur getByPaymentToken:', error);
      throw error;
    }
  },

  // Envoyer un rappel manuel pour facture
  sendReminder: async (id) => {
    try {
      const response = await api.post(`/invoices/${id}/send-reminder`);
      return response.data;
    } catch (error) {
      console.error('Erreur sendReminder:', error);
      throw error;
    }
  }
};