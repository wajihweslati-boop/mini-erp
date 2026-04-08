import api from './api';

export const userService = {
  // Récupérer tous les utilisateurs
  getAll: async () => {
    // Récupérer la liste complète des utilisateurs (endpoint admin)
    const response = await api.get('/users');
    console.log('userService.getAll - réponse:', response); // 🔍 Debug
    return response; // Retourner l'objet response pour que le composant puisse gérer différents formats
  },

  // Récupérer un utilisateur par ID
  getById: async (id) => {
    const response = await api.get(`/users/${id}`);
    return response.data;
  },

  // Créer un utilisateur
  create: async (userData) => {
    const response = await api.post('/users', userData);
    return response.data;
  },

  // Mettre à jour un utilisateur
  update: async (id, userData) => {
    const response = await api.put(`/users/${id}`, userData);
    return response.data;
  },
    // Mettre à jour le profil
  updateProfile: async (data) => {
    const response = await api.put('/users/profile', data, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },
    // Changer le mot de passe
  changePassword: async (data) => {
    const response = await api.put('/users/change-password', data);
    return response.data;
  },

  // Changer le rôle d'un utilisateur
  changeRole: async (id, role) => {
    const response = await api.put(`/users/${id}/role`, { role });
    return response.data;
  },

  // Supprimer un utilisateur
  deleteUser: async (id) => {
    const response = await api.delete(`/users/${id}`);
    return response.data;
  },
  // Alias utilisé par l'UI
  delete: async (id) => {
    const response = await api.delete(`/users/${id}`);
    return response.data;
  },

  // Récupérer le profil de l'utilisateur connecté
  getProfile: async () => {
    const response = await api.get('/users/profile');
    return response.data;
  }
};