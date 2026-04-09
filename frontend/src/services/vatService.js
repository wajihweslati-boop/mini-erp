import api from './api';

export const vatService = {
  /**
   * Get all available VAT rates
   */
  getAllRates: async () => {
    try {
      const response = await api.get('/vat/rates');
      return response.data;
    } catch (error) {
      console.error('Error fetching VAT rates:', error);
      throw error;
    }
  },

  /**
   * Get VAT rate for a specific country
   */
  getRate: async (country, rateType = 'standard') => {
    try {
      const response = await api.get(`/vat/rate/${country}`, {
        params: { rateType }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching VAT rate:', error);
      throw error;
    }
  },

  /**
   * Calculate VAT and total for an amount
   */
  calculate: async (subtotal, country, discount = 0, rateType = 'standard') => {
    try {
      const response = await api.post('/vat/calculate', {
        subtotal,
        country,
        discount,
        rateType
      });
      return response.data;
    } catch (error) {
      console.error('Error calculating VAT:', error);
      throw error;
    }
  },

  /**
   * Update VAT rate for a country (Admin only)
   */
  updateRate: async (countryCode, standardRate, reducedRate = null) => {
    try {
      const response = await api.put(`/vat/rate/${countryCode}`, {
        standard_rate: standardRate,
        reduced_rate: reducedRate
      });
      return response.data;
    } catch (error) {
      console.error('Error updating VAT rate:', error);
      throw error;
    }
  },

  /**
   * Add new country VAT rate (Admin only)
   */
  addRate: async (data) => {
    try {
      const response = await api.post('/vat/rate', data);
      return response.data;
    } catch (error) {
      console.error('Error adding VAT rate:', error);
      throw error;
    }
  }
};
