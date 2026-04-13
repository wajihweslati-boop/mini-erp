const Product = require('../models/productModel');
const db = require('../config/db');
const { publishFromRequest } = require('../events/publishers');
const { DOMAIN_EVENTS } = require('../events/eventTypes');

// GET tous les produits - Accessible à tous (admin, manager, commercial)
exports.getProducts = async (req, res) => {
  try {
    const products = await Product.getAll(req.user.companyId);
    res.json({ success: true, data: products });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET un produit par ID - Accessible à tous
exports.getProduct = async (req, res) => {
  try {
    const product = await Product.getById(req.params.id, req.user.companyId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Produit non trouvé' });
    }
    res.json({ success: true, data: product });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST créer un produit - Admin et Manager uniquement
exports.createProduct = async (req, res) => {
  try {
    const { reference } = req.body;
    
    // Vérifier si la référence existe déjà (dans la même entreprise)
    if (reference) {
      const existingProduct = await Product.checkReference(reference, req.user.companyId);
      if (existingProduct) {
        return res.status(400).json({ 
          success: false, 
          message: 'Cette référence existe déjà dans votre entreprise' 
        });
      }
    }

    const product = await Product.create(req.body, req.user.companyId);

    try {
      await publishFromRequest(req, DOMAIN_EVENTS.PRODUIT_CREE, {
        companyId: req.user.companyId,
        productId: product.id,
        productName: product.nom,
        initialStock: Number(product.stock || req.body.stock || 0),
        notes: 'Création produit'
      });
    } catch (eventError) {
      console.warn('⚠️ Event produit_cree non publié:', eventError.message);
    }

    res.status(201).json({ 
      success: true, 
      data: product, 
      message: 'Produit créé avec succès' 
    });
  } catch (error) {
    console.error('Erreur création produit:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// PUT modifier un produit - Admin et Manager uniquement
exports.updateProduct = async (req, res) => {
  try {
    // Vérifier que le produit existe et appartient à l'entreprise
    const product = await Product.getById(req.params.id, req.user.companyId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Produit non trouvé' });
    }

    // Vérifier si la référence est modifiée et déjà utilisée
    const { reference } = req.body;
    if (reference && reference !== product.reference) {
      const existingProduct = await Product.checkReference(reference, req.user.companyId, req.params.id);
      if (existingProduct) {
        return res.status(400).json({ 
          success: false, 
          message: 'Cette référence existe déjà dans votre entreprise' 
        });
      }
    }

    await Product.update(req.params.id, req.body, req.user.companyId);
    
    // Récupérer le produit mis à jour
    const updatedProduct = await Product.getById(req.params.id, req.user.companyId);

    try {
      await publishFromRequest(req, DOMAIN_EVENTS.PRODUIT_MODIFIE, {
        companyId: req.user.companyId,
        productId: Number(req.params.id),
        productName: updatedProduct?.nom || product.nom,
        stock: Number(updatedProduct?.stock || 0)
      });
    } catch (eventError) {
      console.warn('⚠️ Event produit_modifie non publié:', eventError.message);
    }
    
    res.json({ 
      success: true, 
      data: updatedProduct,
      message: 'Produit modifié avec succès' 
    });
  } catch (error) {
    console.error('Erreur modification produit:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE supprimer un produit - Admin uniquement
exports.deleteProduct = async (req, res) => {
  try {
    // Vérifier que le produit existe et appartient à l'entreprise
    const product = await Product.getById(req.params.id, req.user.companyId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Produit non trouvé' });
    }

    // Vérifier si le produit est utilisé dans des factures
    const isUsed = await Product.isUsedInInvoices(req.params.id, req.user.companyId);
    if (isUsed) {
      return res.status(400).json({ 
        success: false, 
        message: 'Ce produit est utilisé dans des factures et ne peut pas être supprimé' 
      });
    }

    try {
      await publishFromRequest(req, DOMAIN_EVENTS.PRODUIT_SUPPRIME, {
        companyId: req.user.companyId,
        productId: Number(req.params.id),
        productName: product.nom,
        lastKnownStock: Number(product.stock || 0),
        notes: 'Suppression produit'
      });
    } catch (eventError) {
      console.warn('⚠️ Event produit_supprime non publié:', eventError.message);
    }

    await Product.delete(req.params.id, req.user.companyId);
    res.json({ success: true, message: 'Produit supprimé avec succès' });
  } catch (error) {
    console.error('Erreur suppression produit:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET produits en rupture de stock - Accessible à tous
exports.getLowStockProducts = async (req, res) => {
  try {
    const threshold = req.query.threshold || 5; // Seuil par défaut : 5
    const products = await Product.getLowStock(req.user.companyId, threshold);
    res.json({ success: true, data: products });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// PUT mettre à jour le stock - Admin et Manager uniquement
exports.updateStock = async (req, res) => {
  try {
    const { stock } = req.body;

    if (stock === undefined || isNaN(stock)) {
      return res.status(400).json({ success: false, message: 'Stock invalide' });
    }

    const product = await Product.getById(req.params.id, req.user.companyId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Produit non trouvé' });
    }

    const targetStock = Number(stock);
    if (targetStock < 0) {
      return res.status(400).json({ success: false, message: 'Stock invalide' });
    }

    const currentStock = Number(product.stock || 0);
    const deltaQuantity = targetStock - currentStock;

    if (deltaQuantity !== 0) {
      await publishFromRequest(req, DOMAIN_EVENTS.AJUSTEMENT_STOCK, {
        companyId: req.user.companyId,
        productId: Number(req.params.id),
        productName: product.nom,
        deltaQuantity,
        reason: 'Mise à jour manuelle du stock',
        notes: `Stock cible: ${targetStock}`
      });
    }

    const updatedProduct = await Product.getById(req.params.id, req.user.companyId);
    
    res.json({ 
      success: true, 
      data: updatedProduct,
      message: 'Stock mis à jour avec succès' 
    });
  } catch (error) {
    if (error.message && error.message.includes('Stock insuffisant')) {
      return res.status(400).json({ success: false, message: error.message });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET statistiques des produits - Accessible à tous
exports.getProductStats = async (req, res) => {
  try {
    const stats = await Product.getStats(req.user.companyId);
    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
// ========== IMPORT PRODUITS DEPUIS EXCEL ==========
exports.importProducts = async (req, res) => {
  try {
    const { products } = req.body;

    if (!products || !Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Aucune donnée valide à importer' 
      });
    }

    const results = { success: [], errors: [] };

    for (const productData of products) {
      try {
        if (!productData.nom || productData.prix === undefined) {
          results.errors.push({ data: productData, error: 'Nom et prix requis' });
          continue;
        }

        // Vérifier si la référence existe déjà
        if (productData.reference) {
          const [existing] = await db.query(
            'SELECT id FROM products WHERE reference = ? AND companyId = ?',
            [productData.reference, req.user.companyId]
          );
          if (existing.length > 0) {
            results.errors.push({ data: productData, error: 'Référence déjà utilisée' });
            continue;
          }
        }

        const [result] = await db.query(
          `INSERT INTO products 
           (nom, description, prix, tva, stock, reference, actif, companyId) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            productData.nom,
            productData.description || null,
            productData.prix,
            productData.tva || 20,
            productData.stock || 0,
            productData.reference || null,
            productData.actif !== undefined ? productData.actif : true,
            req.user.companyId
          ]
        );

        results.success.push({ id: result.insertId, ...productData });
      } catch (err) {
        results.errors.push({ data: productData, error: err.message });
      }
    }

    res.status(200).json({
      success: true,
      message: `${results.success.length} produits importés, ${results.errors.length} erreurs`,
      data: results
    });
  } catch (error) {
    console.error('❌ Erreur importProducts:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
// ========== RÉCUPÉRER PRODUITS EN STOCK FAIBLE ==========
exports.getLowStock = async (req, res) => {
  try {
    const threshold = parseInt(req.query.threshold) || 5;
    const [products] = await db.query(
      'SELECT * FROM products WHERE companyId = ? AND stock <= ? ORDER BY stock ASC',
      [req.user.companyId, threshold]
    );
    res.json({ success: true, data: products });
  } catch (error) {
    console.error('❌ Erreur getLowStock:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
// ========== AJOUTER UN MOUVEMENT DE STOCK ==========
exports.addStockMovement = async (req, res) => {
  try {
    const { productId, quantity, type, reason, notes } = req.body;

    if (!productId || !quantity || !type) {
      return res.status(400).json({ 
        success: false, 
        message: 'ProductId, quantity et type requis' 
      });
    }

    if (!['entry', 'exit'].includes(type)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Type doit être "entry" ou "exit"' 
      });
    }

    const parsedQuantity = Number(quantity);
    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Quantity invalide'
      });
    }

    // Vérifier que le produit existe
    const [product] = await db.query(
      'SELECT id, nom, stock FROM products WHERE id = ? AND companyId = ?',
      [productId, req.user.companyId]
    );
    if (product.length === 0) {
      return res.status(404).json({ success: false, message: 'Produit non trouvé' });
    }

    const isReturn = type === 'entry' && /retour/i.test(String(reason || ''));

    if (isReturn) {
      await publishFromRequest(req, DOMAIN_EVENTS.RETOUR_PRODUIT, {
        companyId: req.user.companyId,
        productId: Number(productId),
        productName: product[0].nom,
        quantity: parsedQuantity,
        reason: reason || 'Retour produit',
        notes: notes || null
      });
    } else {
      const deltaQuantity = type === 'entry' ? parsedQuantity : -parsedQuantity;
      await publishFromRequest(req, DOMAIN_EVENTS.AJUSTEMENT_STOCK, {
        companyId: req.user.companyId,
        productId: Number(productId),
        productName: product[0].nom,
        deltaQuantity,
        reason: reason || (type === 'entry' ? 'Entrée de stock' : 'Sortie de stock'),
        notes: notes || null
      });
    }

    const [updatedRows] = await db.query(
      'SELECT stock FROM products WHERE id = ? AND companyId = ?',
      [productId, req.user.companyId]
    );
    const newStock = Number(updatedRows[0]?.stock || 0);

    res.json({ 
      success: true, 
      message: `Mouvement de stock enregistré, nouveau stock: ${newStock}` 
    });
  } catch (error) {
    if (error.message && error.message.includes('Stock insuffisant')) {
      return res.status(400).json({ success: false, message: error.message });
    }
    console.error('❌ Erreur addStockMovement:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};