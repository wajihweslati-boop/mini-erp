const db = require('../config/db');

class VatService {
  /**
   * Get VAT rate for a country
   * @param {string} country - Country name or code (e.g., 'Tunisie' or 'TN')
   * @param {string} rateType - Type of rate: 'standard', 'reduced', 'super_reduced'
   * @returns {number} VAT rate as percentage
   */
  static async getVatRate(country, rateType = 'standard') {
    if (!country) {
      return 19.00; // Default to Tunisia standard rate
    }

    try {
      // Try to find by country name or code
      const [rows] = await db.query(
        `SELECT standard_rate, reduced_rate, super_reduced_rate 
         FROM vat_rates 
         WHERE active = TRUE AND (country_code = ? OR country_name = ?)
         LIMIT 1`,
        [country.toUpperCase(), country.charAt(0).toUpperCase() + country.slice(1).toLowerCase()]
      );

      if (rows.length === 0) {
        console.warn(`VAT rate not found for country: ${country}, using default 19%`);
        return 19.00;
      }

      const rate = rows[0];
      let selectedRate = rate.standard_rate;

      if (rateType === 'reduced' && rate.reduced_rate) {
        selectedRate = rate.reduced_rate;
      } else if (rateType === 'super_reduced' && rate.super_reduced_rate) {
        selectedRate = rate.super_reduced_rate;
      }

      return parseFloat(selectedRate);
    } catch (error) {
      console.error('Error fetching VAT rate:', error);
      return 19.00; // Default fallback
    }
  }

  /**
   * Calculate VAT amount
   * @param {number} subtotal - Amount before VAT
   * @param {number} vatRate - VAT percentage
   * @returns {number} VAT amount
   */
  static calculateVat(subtotal, vatRate = 19.00) {
    if (!subtotal || subtotal <= 0) return 0;
    return parseFloat(((subtotal * vatRate) / 100).toFixed(2));
  }

  /**
   * Calculate total amount including VAT
   * @param {number} subtotal - Amount before VAT
   * @param {number} vatRate - VAT percentage
   * @returns {number} Total amount with VAT
   */
  static calculateTotal(subtotal, vatRate = 19.00) {
    const vat = VatService.calculateVat(subtotal, vatRate);
    return parseFloat((subtotal + vat).toFixed(2));
  }

  /**
   * Get all available VAT rates
   * @returns {Array} List of all VAT rates
   */
  static async getAllVatRates() {
    try {
      const [rows] = await db.query(
        `SELECT id, country_code, country_name, standard_rate, reduced_rate, super_reduced_rate, notes 
         FROM vat_rates 
         WHERE active = TRUE
         ORDER BY country_name ASC`
      );
      return rows;
    } catch (error) {
      console.error('Error fetching all VAT rates:', error);
      return [];
    }
  }

  /**
   * Get VAT breakdown for an invoice
   * @param {number} subtotal - Invoice subtotal
   * @param {number} vatRate - VAT rate percentage
   * @param {number} discount - Optional discount amount
   * @returns {object} VAT breakdown
   */
  static getVatBreakdown(subtotal, vatRate = 19.00, discount = 0) {
    const subtotalAfterDiscount = Math.max(0, subtotal - discount);
    const vat = VatService.calculateVat(subtotalAfterDiscount, vatRate);
    const total = VatService.calculateTotal(subtotalAfterDiscount, vatRate);

    return {
      subtotal: parseFloat(subtotal.toFixed(2)),
      discount: parseFloat(discount.toFixed(2)),
      subtotalAfterDiscount: parseFloat(subtotalAfterDiscount.toFixed(2)),
      vatRate: parseFloat(vatRate.toFixed(2)),
      vat: vat,
      total: total
    };
  }

  /**
   * Update VAT rate for a country
   * @param {string} countryCode - 2-letter country code
   * @param {number} standardRate - New standard rate
   * @param {number} reducedRate - Optional reduced rate
   * @returns {boolean} Success status
   */
  static async updateVatRate(countryCode, standardRate, reducedRate = null) {
    try {
      const [result] = await db.query(
        `UPDATE vat_rates 
         SET standard_rate = ?, reduced_rate = ?, updated_at = NOW()
         WHERE country_code = ? AND active = TRUE`,
        [standardRate, reducedRate, countryCode.toUpperCase()]
      );
      return result.affectedRows > 0;
    } catch (error) {
      console.error('Error updating VAT rate:', error);
      return false;
    }
  }

  /**
   * Add new country VAT rate
   * @param {object} data - { country_code, country_name, standard_rate, reduced_rate, super_reduced_rate, notes }
   * @returns {number|null} Inserted ID or null
   */
  static async addVatRate(data) {
    try {
      const [result] = await db.query(
        `INSERT INTO vat_rates (country_code, country_name, standard_rate, reduced_rate, super_reduced_rate, notes, active)
         VALUES (?, ?, ?, ?, ?, ?, TRUE)`,
        [
          data.country_code.toUpperCase(),
          data.country_name,
          data.standard_rate,
          data.reduced_rate || null,
          data.super_reduced_rate || null,
          data.notes || null
        ]
      );
      return result.insertId;
    } catch (error) {
      console.error('Error adding VAT rate:', error);
      return null;
    }
  }

  /**
   * Get country code from country name
   * @param {string} countryName - Country name
   * @returns {string|null} Country code
   */
  static async getCountryCode(countryName) {
    try {
      const [rows] = await db.query(
        `SELECT country_code FROM vat_rates WHERE country_name = ? LIMIT 1`,
        [countryName]
      );
      return rows.length > 0 ? rows[0].country_code : null;
    } catch (error) {
      console.error('Error getting country code:', error);
      return null;
    }
  }
}

module.exports = VatService;
