import api from './api';

export const auditService = {
  getLogs: async (filters = {}, limit = 100, page = 1) => {
    const params = new URLSearchParams({ limit, page, ...filters });
    const response = await api.get(`/audit/logs?${params}`);
    return response.data;
  },
  getStats: async () => {
    const response = await api.get('/audit/stats');
    return response.data;
  },
  createLog: async (action, entity, entityId = null, details = {}) => {
    const response = await api.post('/audit/logs', {
      action,
      entity,
      entityId,
      details
    });
    return response.data;
  }
};