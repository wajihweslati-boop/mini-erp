const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { protect } = require('../middleware/authMiddleware');
const { checkRBAC } = require('../middleware/rbacMiddleware');

// Toutes les routes nécessitent une authentification
router.use(protect);

// Routes accessibles à tous
router.get('/', checkRBAC('read', 'project'), productController.getProducts);
router.get('/stats', checkRBAC('read', 'project'), productController.getProductStats);
router.get('/low-stock', checkRBAC('read', 'project'), productController.getLowStockProducts);
router.get('/:id', checkRBAC('read', 'project'), productController.getProduct);


// Routes nécessitant des droits spécifiques (vérifiées dans le contrôleur)
router.post('/import', checkRBAC('create', 'project'), productController.importProducts);
router.post('/stock-movement', checkRBAC('update', 'project'), productController.addStockMovement);
router.post('/', checkRBAC('create', 'project'), productController.createProduct);
router.put('/:id', checkRBAC('update', 'project'), productController.updateProduct);
router.put('/:id/stock', checkRBAC('update', 'project'), productController.updateStock);
router.delete('/:id', checkRBAC('delete', 'project'), productController.deleteProduct);

module.exports = router;