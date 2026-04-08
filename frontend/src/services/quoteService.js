import api from './api';

export const quoteService = {
  getAll: async () => {
    const response = await api.get('/quotes');
    return response.data;
  },
  getById: async (id) => {
    const response = await api.get(`/quotes/${id}`);
    return response.data;
  },
  create: async (data) => {
    const response = await api.post('/quotes', data);
    return response.data;
  },
  updateStatus: async (id, status) => {
    const response = await api.put(`/quotes/${id}/status`, { status });
    return response.data;
  },
  convertToInvoice: async (id) => {
    const response = await api.post(`/quotes/${id}/convert`);
    return response.data;
  },
  delete: async (id) => {
    const response = await api.delete(`/quotes/${id}`);
    return response.data;
  }
};