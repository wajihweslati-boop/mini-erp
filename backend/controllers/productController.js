const Product = require('../models/productModel');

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
  // Vérification des droits
  if (req.user.role !== 'admin' && req.user.role !== 'manager') {
    return res.status(403).json({ 
      success: false, 
      message: 'Accès refusé. Seuls les administrateurs et managers peuvent créer des produits.' 
    });
  }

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
  // Vérification des droits
  if (req.user.role !== 'admin' && req.user.role !== 'manager') {
    return res.status(403).json({ 
      success: false, 
      message: 'Accès refusé. Seuls les administrateurs et managers peuvent modifier des produits.' 
    });
  }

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
  // Vérification des droits - Seul l'admin peut supprimer
  if (req.user.role !== 'admin') {
    return res.status(403).json({ 
      success: false, 
      message: 'Accès refusé. Seuls les administrateurs peuvent supprimer des produits.' 
    });
  }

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
  // Vérification des droits
  if (req.user.role !== 'admin' && req.user.role !== 'manager') {
    return res.status(403).json({ 
      success: false, 
      message: 'Accès refusé. Seuls les administrateurs et managers peuvent modifier le stock.' 
    });
  }

  try {
    const { stock } = req.body;
    
    if (stock === undefined || isNaN(stock)) {
      return res.status(400).json({ success: false, message: 'Stock invalide' });
    }

    const product = await Product.getById(req.params.id, req.user.companyId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Produit non trouvé' });
    }

    await Product.updateStock(req.params.id, stock, req.user.companyId);
    
    res.json({ 
      success: true, 
      message: 'Stock mis à jour avec succès' 
    });
  } catch (error) {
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

    // Vérifier que le produit existe
    const [product] = await db.query(
      'SELECT stock FROM products WHERE id = ? AND companyId = ?',
      [productId, req.user.companyId]
    );
    if (product.length === 0) {
      return res.status(404).json({ success: false, message: 'Produit non trouvé' });
    }

    // Enregistrer le mouvement
    await db.query(
      `INSERT INTO stock_movements 
       (product_id, quantity, type, reason, notes, companyId, userId) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [productId, quantity, type, reason || null, notes || null, req.user.companyId, req.user.id]
    );

    // Mettre à jour le stock
    const newStock = type === 'entry' 
      ? product[0].stock + quantity 
      : product[0].stock - quantity;

    if (newStock < 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Stock insuffisant pour cette sortie' 
      });
    }

    await db.query(
      'UPDATE products SET stock = ? WHERE id = ? AND companyId = ?',
      [newStock, productId, req.user.companyId]
    );

    res.json({ 
      success: true, 
      message: `Mouvement de stock enregistré, nouveau stock: ${newStock}` 
    });
  } catch (error) {
    console.error('❌ Erreur addStockMovement:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};