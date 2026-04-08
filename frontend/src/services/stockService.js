import api from './api';

export const stockService = {
  getMovements: async (productId, limit = 50) => {
    const response = await api.get(`/stock/movements/${productId}?limit=${limit}`);
    return response.data;
  },
  addEntry: async (data) => {
    const response = await api.post('/stock/entry', data);
    return response.data;
  },
  addExit: async (data) => {
    const response = await api.post('/stock/exit', data);
    return response.data;
  },
  getLowStockAlerts: async (threshold = 5) => {
    const response = await api.get(`/stock/low-stock?threshold=${threshold}`);
    return response.data;
  }
};