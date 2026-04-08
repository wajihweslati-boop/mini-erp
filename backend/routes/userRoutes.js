const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { isAdmin, canAccessUser } = require('../middleware/roleMiddleware');

// Toutes les routes nécessitent une authentification
router.use(protect);

// Routes accessibles à tous les utilisateurs connectés
router.get('/profile', (req, res) => {
  res.json({ success: true, data: req.user });
});

// Entreprises de l'utilisateur connecté
router.get('/companies', userController.getUserCompanies);

// Routes pour les admins uniquement
router.get('/', isAdmin, userController.getUsers);
router.post('/', isAdmin, userController.createUser);
router.put('/:id/role', isAdmin, userController.changeRole);
router.delete('/:id', isAdmin, userController.deleteUser);

// Routes profil
router.get('/profile', userController.getProfile);
router.put('/profile', userController.updateProfile);
router.put('/change-password', userController.changePassword);

// Routes pour les entreprises de l'utilisateur
router.get('/companies', userController.getUserCompanies);

// Routes avec vérification d'accès
router.get('/:id', canAccessUser, userController.getUser);
router.put('/:id', canAccessUser, userController.updateUser);

module.exports = router;