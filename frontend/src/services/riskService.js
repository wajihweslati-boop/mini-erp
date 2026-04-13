import api from './api';

export const riskService = {
  async getOverdueWithRisk(level = 'all') {
    const params = {};
    if (level && level !== 'all') {
      params.level = level;
    }
    const response = await api.get('/invoices/overdue-with-risk', { params });
    return response.data;
  },

  async getRiskStats() {
    const response = await api.get('/invoices/risk-stats');
    return response.data;
  },

  async blockQuote(invoiceId) {
    const response = await api.post(`/invoices/${invoiceId}/block-quote`);
    return response.data;
  }
};
