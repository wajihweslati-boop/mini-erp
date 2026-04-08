const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// Routes publiques (sans authentification)
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPassword);

router.post('/request-password-reset', authController.requestPasswordReset);
router.post('/verify-otp', authController.verifyOtp);
router.post('/reset-password-with-token', authController.resetPasswordWithToken);
// Routes protégées (nécessitent d'être connecté)
router.post('/create-company', protect, authController.createCompany);
router.post('/join-company', protect, authController.joinCompany);
router.post('/switch-company', protect, authController.switchCompany);
router.get('/profile', protect, authController.getProfile);

module.exports = router;