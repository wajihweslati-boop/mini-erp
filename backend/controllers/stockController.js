const db = require('../config/db');
const Stock = require('../models/stockModel');
const NotificationService = require('../services/notificationService');

// Récupérer tous les mouvements de stock d'un produit
exports.getMovements = async (req, res) => {
  try {
    const { productId } = req.params;
    const limit = parseInt(req.query.limit) || 50;
    const movements = await Stock.getMovements(productId, req.user.companyId, limit);
    res.json({ success: true, data: movements });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Ajouter une entrée de stock
exports.addEntry = async (req, res) => {
  if (req.user.role !== 'admin' && req.user.role !== 'manager') {
    return res.status(403).json({ success: false, message: 'Accès refusé' });
  }
  try {
    const { product_id, quantity, reason, notes } = req.body;
    const result = await Stock.addEntry({ product_id, quantity, reason, notes, companyId: req.user.companyId, userId: req.user.id });
    res.json({ success: true, data: result, message: 'Entrée de stock enregistrée' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Ajouter une sortie de stock
exports.addExit = async (req, res) => {
  if (req.user.role !== 'admin' && req.user.role !== 'manager') {
    return res.status(403).json({ success: false, message: 'Accès refusé' });
  }
  try {
    const { product_id, quantity, reason, notes } = req.body;
    const result = await Stock.addExit({ product_id, quantity, reason, notes, companyId: req.user.companyId, userId: req.user.id });

    const [productRows] = await db.query(
      'SELECT id, nom, stock FROM products WHERE id = ? AND companyId = ?',
      [product_id, req.user.companyId]
    );
    const product = productRows[0];
    if (product && Number(product.stock) <= 5) {
      const io = req.app.get('io');
      const notificationService = new NotificationService(io);
      await notificationService.notifyLowStock({
        companyId: req.user.companyId,
        productId: product.id,
        productName: product.nom,
        currentStock: Number(product.stock),
        threshold: 5,
        triggeredBy: req.user.id
      });
    }

    res.json({ success: true, data: result, message: 'Sortie de stock enregistrée' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Récupérer les alertes stock faible
exports.getLowStockAlerts = async (req, res) => {
  try {
    const threshold = parseInt(req.query.threshold) || 5;
    const alerts = await Stock.getLowStockAlerts(req.user.companyId, threshold);
    res.json({ success: true, data: alerts });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
