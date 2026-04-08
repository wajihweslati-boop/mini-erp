// frontend/src/services/searchService.js
import api from './api';

export const searchService = {
  // Recherche globale
  globalSearch: async (query, limit = 10) => {
    try {
      const [clients, products, invoices] = await Promise.all([
        api.get('/clients'),
        api.get('/products'),
        api.get('/invoices')
      ]);
      
      const searchTerm = query.toLowerCase();
      
      // Rechercher dans les clients
      const clientsResults = clients.data.data.filter(client => 
        client.nom?.toLowerCase().includes(searchTerm) ||
        client.prenom?.toLowerCase().includes(searchTerm) ||
        client.email?.toLowerCase().includes(searchTerm) ||
        client.telephone?.toLowerCase().includes(searchTerm) ||
        client.societe?.toLowerCase().includes(searchTerm)
      ).slice(0, limit);
      
      // Rechercher dans les produits
      const productsResults = products.data.data.filter(product =>
        product.nom?.toLowerCase().includes(searchTerm) ||
        product.reference?.toLowerCase().includes(searchTerm) ||
        product.description?.toLowerCase().includes(searchTerm)
      ).slice(0, limit);
      
      // Rechercher dans les factures
      const invoicesResults = invoices.data.data.filter(invoice =>
        invoice.invoice_number?.toLowerCase().includes(searchTerm) ||
        invoice.amount?.toString().includes(searchTerm) ||
        invoice.status?.toLowerCase().includes(searchTerm)
      ).slice(0, limit);
      
      return {
        clients: clientsResults.map(c => ({ ...c, type: 'client' })),
        products: productsResults.map(p => ({ ...p, type: 'product' })),
        invoices: invoicesResults.map(i => ({ ...i, type: 'invoice' }))
      };
    } catch (error) {
      console.error('Erreur recherche globale:', error);
      return { clients: [], products: [], invoices: [] };
    }
  },
  
  // Recherche avancée avec filtres
  advancedSearch: async (query, filters = {}) => {
    try {
      const { type, status, dateFrom, dateTo } = filters;
      const results = await searchService.globalSearch(query);
      
      let filtered = { ...results };
      
      if (type && type !== 'all') {
        filtered = {
          clients: type === 'client' ? results.clients : [],
          products: type === 'product' ? results.products : [],
          invoices: type === 'invoice' ? results.invoices : []
        };
      }
      
      if (status && filtered.invoices) {
        filtered.invoices = filtered.invoices.filter(i => i.status === status);
      }
      
      return filtered;
    } catch (error) {
      console.error('Erreur recherche avancée:', error);
      return { clients: [], products: [], invoices: [] };
    }
  }
};