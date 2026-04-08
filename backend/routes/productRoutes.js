const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const { protect } = require('../middleware/authMiddleware');

// Toutes les routes nécessitent une authentification
router.use(protect);

// Routes accessibles à tous
router.get('/', productController.getProducts);
router.get('/stats', productController.getProductStats);
router.get('/low-stock', productController.getLowStockProducts);
router.get('/:id', productController.getProduct);
router.get('/low-stock', protect, productController.getLowStock);


// Routes nécessitant des droits spécifiques (vérifiées dans le contrôleur)
router.post('/import', protect, productController.importProducts);
router.post('/stock-movement', protect, productController.addStockMovement);
router.post('/', productController.createProduct);
router.put('/:id', productController.updateProduct);
router.put('/:id/stock', productController.updateStock);
router.delete('/:id', productController.deleteProduct);

module.exports = router;