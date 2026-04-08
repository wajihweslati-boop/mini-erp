const express = require('express');
const router = express.Router();
const companyController = require('../controllers/companyController');
const { protect } = require('../middleware/authMiddleware');

router.get('/', companyController.getCompanies);
router.get('/:id', companyController.getCompany);

// Création / modification / suppression nécessitent un utilisateur authentifié
router.post('/', protect, companyController.createCompany);
router.put('/:id', protect, companyController.updateCompany);
router.delete('/:id', protect, companyController.deleteCompany);

module.exports = router;