const { eventBus, publishEvent } = require('../eventBus');
const { DOMAIN_EVENTS } = require('../eventTypes');
const { withTransaction } = require('../../utils/withTransaction');

const LOW_STOCK_THRESHOLD = 5;

function normalizeMovementType(targetType) {
  return String(targetType || '').toLowerCase();
}

async function insertMovement(connection, movement) {
  const { productId, quantity, type, reason, notes, companyId, userId } = movement;
  const movementType = normalizeMovementType(type);

  try {
    await connection.query(
      `INSERT INTO stock_movements (product_id, quantity, type, reason, notes, companyId, userId)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [productId, quantity, movementType, reason || null, notes || null, companyId, userId || null]
    );
  } catch (error) {
    const fallbackType = quantity >= 0 ? 'entry' : 'exit';
    const fallbackReason = `[${movementType}] ${reason || 'mouvement automatique'}`;

    await connection.query(
      `INSERT INTO stock_movements (product_id, quantity, type, reason, notes, companyId, userId)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [productId, quantity, fallbackType, fallbackReason, notes || null, companyId, userId || null]
    );
  }
}

async function emitLowStockIfNeeded(payload, product) {
  if (!product || Number(product.stock) >= LOW_STOCK_THRESHOLD) {
    return;
  }

  await publishEvent(DOMAIN_EVENTS.STOCK_FAIBLE, {
    context: payload.context,
    companyId: payload.companyId || payload.context?.companyId,
    productId: product.id,
    productName: product.nom,
    currentStock: Number(product.stock || 0),
    threshold: LOW_STOCK_THRESHOLD,
    sourceEvent: payload.eventName || null
  });
}

function registerStockEventListener() {
  eventBus.on(DOMAIN_EVENTS.PRODUIT_CREE, async (payload) => {
    try {
      const initialStock = Number(payload.initialStock || 0);
      if (initialStock <= 0) return;

      await withTransaction(async (connection) => {
        await insertMovement(connection, {
          productId: payload.productId,
          quantity: initialStock,
          type: 'stock_initial',
          reason: 'Stock initial à la création du produit',
          notes: payload.notes || null,
          companyId: payload.companyId || payload.context?.companyId,
          userId: payload.context?.userId || null
        });
      });
    } catch (error) {
      console.error('[EVENT][STOCK] produit_cree failed:', error.message);
    }
  });

  eventBus.on(DOMAIN_EVENTS.PRODUIT_SUPPRIME, async (payload) => {
    try {
      await withTransaction(async (connection) => {
        await insertMovement(connection, {
          productId: payload.productId,
          quantity: 0,
          type: 'suppression',
          reason: 'Suppression produit',
          notes: payload.notes || null,
          companyId: payload.companyId || payload.context?.companyId,
          userId: payload.context?.userId || null
        });
      });
    } catch (error) {
      console.error('[EVENT][STOCK] produit_supprime failed:', error.message);
    }
  });

  eventBus.on(DOMAIN_EVENTS.FACTURE_CREEE, async (payload) => {
    try {
      const items = Array.isArray(payload.items) ? payload.items : [];
      if (items.length === 0) return;

      const companyId = payload.companyId || payload.context?.companyId;
      const requestedByProduct = new Map();
      const descriptionsByProduct = new Map();

      for (const item of items) {
        const productId = Number(item.product_id || item.productId || 0);
        const quantity = Number(item.quantity || 0);
        if (!productId || quantity <= 0) {
          continue;
        }

        requestedByProduct.set(
          productId,
          Number(requestedByProduct.get(productId) || 0) + quantity
        );

        if (!descriptionsByProduct.has(productId) && item.description) {
          descriptionsByProduct.set(productId, item.description);
        }
      }

      const updatedProducts = await withTransaction(async (connection) => {
        const productsAfter = [];

        for (const [productId, totalQuantity] of requestedByProduct.entries()) {
          const [rows] = await connection.query(
            'SELECT id, nom, stock FROM products WHERE id = ? AND companyId = ? FOR UPDATE',
            [productId, companyId]
          );

          if (rows.length === 0) {
            throw new Error(`Produit introuvable (ID: ${productId})`);
          }

          const product = rows[0];
          const currentStock = Number(product.stock || 0);
          const nextStock = currentStock - totalQuantity;

          if (nextStock < 0) {
            throw new Error(`Stock insuffisant pour ${product.nom}`);
          }

          await connection.query(
            'UPDATE products SET stock = ? WHERE id = ? AND companyId = ?',
            [nextStock, productId, companyId]
          );

          await insertMovement(connection, {
            productId,
            quantity: -Math.abs(totalQuantity),
            type: 'vente',
            reason: `Vente facture ${payload.invoiceNumber || payload.invoiceId}`,
            notes: descriptionsByProduct.get(productId) || null,
            companyId,
            userId: payload.context?.userId || null
          });

          productsAfter.push({
            id: product.id,
            nom: product.nom,
            stock: nextStock
          });
        }

        return productsAfter;
      });

      for (const product of updatedProducts) {
        await emitLowStockIfNeeded(payload, product);
      }
    } catch (error) {
      console.error('[EVENT][STOCK] facture_creee failed:', error.message);
      throw error;
    }
  });

  eventBus.on(DOMAIN_EVENTS.AJUSTEMENT_STOCK, async (payload) => {
    try {
      const productId = Number(payload.productId || 0);
      const deltaQuantity = Number(payload.deltaQuantity || 0);
      if (!productId || deltaQuantity === 0) return;

      const productAfter = await withTransaction(async (connection) => {
        const [rows] = await connection.query(
          'SELECT id, nom, stock FROM products WHERE id = ? AND companyId = ? FOR UPDATE',
          [productId, payload.companyId || payload.context?.companyId]
        );

        if (rows.length === 0) {
          throw new Error('Produit introuvable pour ajustement de stock');
        }

        const product = rows[0];
        const nextStock = Number(product.stock || 0) + deltaQuantity;
        if (nextStock < 0) {
          throw new Error(`Stock insuffisant pour ${product.nom}`);
        }

        await connection.query(
          'UPDATE products SET stock = ? WHERE id = ? AND companyId = ?',
          [nextStock, productId, payload.companyId || payload.context?.companyId]
        );

        await insertMovement(connection, {
          productId,
          quantity: deltaQuantity,
          type: 'ajustement',
          reason: payload.reason || 'Ajustement de stock',
          notes: payload.notes || null,
          companyId: payload.companyId || payload.context?.companyId,
          userId: payload.context?.userId || null
        });

        return {
          id: product.id,
          nom: product.nom,
          stock: nextStock
        };
      });

      await emitLowStockIfNeeded(payload, productAfter);
    } catch (error) {
      console.error('[EVENT][STOCK] ajustement_stock failed:', error.message);
      throw error;
    }
  });

  eventBus.on(DOMAIN_EVENTS.RETOUR_PRODUIT, async (payload) => {
    try {
      const quantity = Math.abs(Number(payload.quantity || 0));
      if (!payload.productId || quantity === 0) return;

      const mergedPayload = {
        ...payload,
        deltaQuantity: quantity,
        reason: payload.reason || 'Retour produit client',
        notes: payload.notes || null
      };

      await publishEvent(DOMAIN_EVENTS.AJUSTEMENT_STOCK, mergedPayload);
    } catch (error) {
      console.error('[EVENT][STOCK] retour_produit failed:', error.message);
      throw error;
    }
  });

  eventBus.on(DOMAIN_EVENTS.AVOIR_APPROUVE, async (payload) => {
    try {
      if (payload.motif !== 'retour_produit') {
        return;
      }

      const items = Array.isArray(payload.items) ? payload.items : [];
      if (!items.length) {
        return;
      }

      const companyId = payload.companyId || payload.context?.companyId;

      await withTransaction(async (connection) => {
        for (const item of items) {
          const productId = Number(item.product_id || item.productId || 0);
          const quantity = Math.abs(Number(item.quantity || 0));

          if (!productId || quantity <= 0) {
            continue;
          }

          const [rows] = await connection.query(
            'SELECT id, nom, stock FROM products WHERE id = ? AND companyId = ? FOR UPDATE',
            [productId, companyId]
          );

          if (!rows.length) {
            continue;
          }

          const product = rows[0];
          const nextStock = Number(product.stock || 0) + quantity;

          await connection.query(
            'UPDATE products SET stock = ? WHERE id = ? AND companyId = ?',
            [nextStock, productId, companyId]
          );

          await insertMovement(connection, {
            productId,
            quantity,
            type: 'retour',
            reason: `Retour via avoir #${payload.avoirId || ''}`.trim(),
            notes: item.description || null,
            companyId,
            userId: payload.context?.userId || null
          });
        }
      });
    } catch (error) {
      console.error('[EVENT][STOCK] avoir_approuve failed:', error.message);
      throw error;
    }
  });
}

module.exports = {
  registerStockEventListener
};
