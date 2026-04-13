const db = require('../config/db');
const Stock = require('../models/stockModel');
const { publishFromRequest } = require('../events/publishers');
const { DOMAIN_EVENTS } = require('../events/eventTypes');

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
  try {
    const { product_id, quantity, reason, notes } = req.body;
    const parsedQuantity = Number(quantity);

    if (!product_id || !Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      return res.status(400).json({ success: false, message: 'product_id et quantity valides sont requis' });
    }

    const [productRows] = await db.query(
      'SELECT id, nom, stock FROM products WHERE id = ? AND companyId = ?',
      [product_id, req.user.companyId]
    );

    if (productRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Produit non trouvé' });
    }

    const product = productRows[0];
    const isReturn = /retour/i.test(String(reason || ''));

    if (isReturn) {
      await publishFromRequest(req, DOMAIN_EVENTS.RETOUR_PRODUIT, {
        companyId: req.user.companyId,
        productId: Number(product_id),
        productName: product.nom,
        quantity: parsedQuantity,
        reason: reason || 'Retour produit',
        notes: notes || null
      });
    } else {
      await publishFromRequest(req, DOMAIN_EVENTS.AJUSTEMENT_STOCK, {
        companyId: req.user.companyId,
        productId: Number(product_id),
        productName: product.nom,
        deltaQuantity: parsedQuantity,
        reason: reason || 'Entrée de stock',
        notes: notes || null
      });
    }

    const [updatedRows] = await db.query(
      'SELECT stock FROM products WHERE id = ? AND companyId = ?',
      [product_id, req.user.companyId]
    );

    res.json({
      success: true,
      data: { stock: Number(updatedRows[0]?.stock || 0) },
      message: 'Entrée de stock enregistrée'
    });
  } catch (error) {
    if (error.message && error.message.includes('Stock insuffisant')) {
      return res.status(400).json({ success: false, message: error.message });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// Ajouter une sortie de stock
exports.addExit = async (req, res) => {
  try {
    const { product_id, quantity, reason, notes } = req.body;
    const parsedQuantity = Number(quantity);

    if (!product_id || !Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      return res.status(400).json({ success: false, message: 'product_id et quantity valides sont requis' });
    }

    const [productRows] = await db.query(
      'SELECT id, nom FROM products WHERE id = ? AND companyId = ?',
      [product_id, req.user.companyId]
    );

    if (productRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Produit non trouvé' });
    }

    await publishFromRequest(req, DOMAIN_EVENTS.AJUSTEMENT_STOCK, {
      companyId: req.user.companyId,
      productId: Number(product_id),
      productName: productRows[0].nom,
      deltaQuantity: -parsedQuantity,
      reason: reason || 'Sortie de stock',
      notes: notes || null
    });

    const [updatedRows] = await db.query(
      'SELECT stock FROM products WHERE id = ? AND companyId = ?',
      [product_id, req.user.companyId]
    );

    res.json({
      success: true,
      data: { stock: Number(updatedRows[0]?.stock || 0) },
      message: 'Sortie de stock enregistrée'
    });
  } catch (error) {
    if (error.message && error.message.includes('Stock insuffisant')) {
      return res.status(400).json({ success: false, message: error.message });
    }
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
