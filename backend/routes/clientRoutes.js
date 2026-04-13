const express = require('express');
const router = express.Router();
const clientController = require('../controllers/clientController');
const { protect } = require('../middleware/authMiddleware');
const { checkRBAC } = require('../middleware/rbacMiddleware');

// Toutes les routes clients nécessitent une authentification
router.use(protect);

router.get('/', checkRBAC('read', 'project'), clientController.getClients);
router.get('/:id', checkRBAC('read', 'project'), clientController.getClient);
router.post('/', checkRBAC('create', 'project'), clientController.createClient);
router.put('/:id', checkRBAC('update', 'project'), clientController.updateClient);
router.delete('/:id', checkRBAC('delete', 'project'), clientController.deleteClient);
router.post('/import', checkRBAC('create', 'project'), clientController.importClients);

module.exports = router;