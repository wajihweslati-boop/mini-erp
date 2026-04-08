import api from './api';

export const paymentService = {
  // Créer une intention de paiement
  createPaymentIntent: async (amount, invoiceId) => {
    try {
      const response = await api.post('/payments/create-payment-intent', {
        amount,
        invoiceId
      });
      return response.data;
    } catch (error) {
      console.error('❌ Erreur création intent de paiement:', error);
      throw error;
    }
  },

  // Confirmer un paiement
  confirmPayment: async (paymentIntentId) => {
    try {
      const response = await api.post('/payments/confirm-payment', {
        paymentIntentId
      });
      return response.data;
    } catch (error) {
      console.error('❌ Erreur confirmation paiement:', error);
      throw error;
    }
  },

  // Mettre à jour le statut d'une facture
  updateInvoiceStatus: async (invoiceId, status) => {
    try {
      const response = await api.put(`/invoices/${invoiceId}/status`, {
        status
      });
      return response.data;
    } catch (error) {
      console.error('❌ Erreur mise à jour facture:', error);
      throw error;
    }
  }
};
