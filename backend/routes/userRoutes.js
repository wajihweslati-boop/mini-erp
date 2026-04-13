const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { checkRBAC } = require('../middleware/rbacMiddleware');
const { checkABAC, resolveUserAttributes } = require('../middleware/abacMiddleware');

// Toutes les routes nécessitent une authentification
router.use(protect);

// Routes profil
router.get('/profile', userController.getProfile);
router.put('/profile', userController.updateProfile);
router.put('/change-password', userController.changePassword);

// Routes pour les entreprises de l'utilisateur
router.get('/companies', userController.getUserCompanies);

// Routes utilisateurs protégées par RBAC + ABAC
router.get('/', checkRBAC('read', 'user'), userController.getUsers);
router.post('/', checkRBAC('create', 'user'), checkABAC('create', 'user'), userController.createUser);
router.put('/:id/role', checkRBAC('update', 'user'), checkABAC('update', 'user', { resolveResource: resolveUserAttributes }), userController.changeRole);
router.delete('/:id', checkRBAC('delete', 'user'), checkABAC('delete', 'user', { resolveResource: resolveUserAttributes }), userController.deleteUser);
router.get('/:id', checkRBAC('read', 'user'), checkABAC('read', 'user', { resolveResource: resolveUserAttributes }), userController.getUser);
router.put('/:id', checkRBAC('update', 'user'), checkABAC('update', 'user', { resolveResource: resolveUserAttributes }), userController.updateUser);

module.exports = router;