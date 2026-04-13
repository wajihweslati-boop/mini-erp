import api from './api';

export const avoirService = {
  async getAll() {
    const response = await api.get('/avoirs');
    return response.data;
  },

  async getById(id) {
    const response = await api.get(`/avoirs/${id}`);
    return response.data;
  },

  async getEligibleInvoices() {
    const response = await api.get('/avoirs/eligible-invoices');
    return response.data;
  },

  async getInvoiceItems(invoiceId) {
    const response = await api.get(`/avoirs/invoice/${invoiceId}/items`);
    return response.data;
  },

  async create(payload) {
    const response = await api.post('/avoirs', payload);
    return response.data;
  },

  async updateStatus(id, statut) {
    const response = await api.patch(`/avoirs/${id}/status`, { statut });
    return response.data;
  },

  async downloadPdf(id) {
    const response = await api.get(`/avoirs/${id}/pdf`, {
      responseType: 'blob'
    });
    return response.data;
  }
};
