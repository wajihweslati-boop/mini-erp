const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { isAdmin } = require('../middleware/roleMiddleware');
const VatService = require('../services/vatService');

// All routes require authentication
router.use(protect);

/**
 * GET /api/vat/rates
 * Get all available VAT rates
 */
router.get('/rates', async (req, res) => {
  try {
    const rates = await VatService.getAllVatRates();
    res.json({ success: true, data: rates });
  } catch (error) {
    console.error('Error fetching VAT rates:', error);
    res.status(500).json({ success: false, message: 'Error fetching VAT rates' });
  }
});

/**
 * GET /api/vat/rate/:country
 * Get VAT rate for a specific country
 * Query params: rateType (standard|reduced|super_reduced)
 */
router.get('/rate/:country', async (req, res) => {
  try {
    const { country } = req.params;
    const { rateType = 'standard' } = req.query;
    
    const rate = await VatService.getVatRate(country, rateType);
    res.json({ success: true, data: { country, rateType, rate } });
  } catch (error) {
    console.error('Error fetching VAT rate:', error);
    res.status(500).json({ success: false, message: 'Error fetching VAT rate' });
  }
});

/**
 * POST /api/vat/calculate
 * Calculate VAT and total for an amount
 * Body: { subtotal, country, discount?, rateType? }
 */
router.post('/calculate', async (req, res) => {
  try {
    const { subtotal, country, discount = 0, rateType = 'standard' } = req.body;

    if (!subtotal || subtotal <= 0) {
      return res.status(400).json({ success: false, message: 'Invalid subtotal' });
    }

    const vatRate = await VatService.getVatRate(country, rateType);
    const breakdown = VatService.getVatBreakdown(subtotal, vatRate, discount);

    res.json({ 
      success: true, 
      data: {
        country,
        ...breakdown
      }
    });
  } catch (error) {
    console.error('Error calculating VAT:', error);
    res.status(500).json({ success: false, message: 'Error calculating VAT' });
  }
});

/**
 * PUT /api/vat/rate/:countryCode
 * Update VAT rate for a country (Admin only)
 * Body: { standard_rate, reduced_rate? }
 */
router.put('/rate/:countryCode', isAdmin, async (req, res) => {
  try {
    const { countryCode } = req.params;
    const { standard_rate, reduced_rate } = req.body;

    if (!standard_rate || standard_rate < 0) {
      return res.status(400).json({ success: false, message: 'Invalid VAT rate' });
    }

    const updated = await VatService.updateVatRate(countryCode, standard_rate, reduced_rate);
    
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Country not found' });
    }

    res.json({ success: true, message: 'VAT rate updated' });
  } catch (error) {
    console.error('Error updating VAT rate:', error);
    res.status(500).json({ success: false, message: 'Error updating VAT rate' });
  }
});

/**
 * POST /api/vat/rate
 * Add new country VAT rate (Admin only)
 * Body: { country_code, country_name, standard_rate, reduced_rate?, super_reduced_rate?, notes? }
 */
router.post('/rate', isAdmin, async (req, res) => {
  try {
    const { country_code, country_name, standard_rate, reduced_rate, super_reduced_rate, notes } = req.body;

    if (!country_code || !country_name || !standard_rate) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    if (standard_rate < 0) {
      return res.status(400).json({ success: false, message: 'Invalid VAT rate' });
    }

    const id = await VatService.addVatRate({
      country_code,
      country_name,
      standard_rate,
      reduced_rate,
      super_reduced_rate,
      notes
    });

    if (!id) {
      return res.status(400).json({ success: false, message: 'Error adding VAT rate (country code may exist)' });
    }

    res.status(201).json({ success: true, data: { id }, message: 'VAT rate added' });
  } catch (error) {
    console.error('Error adding VAT rate:', error);
    res.status(500).json({ success: false, message: 'Error adding VAT rate' });
  }
});

module.exports = router;
