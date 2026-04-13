const db = require('../config/db');
const Avoir = require('../models/avoirModel');
const { withTransaction } = require('../utils/withTransaction');

const ALLOWED_MOTIFS = new Set(['retour_produit', 'erreur', 'remise', 'annulation']);
const ALLOWED_MODES = new Set(['deduction', 'remboursement_cash']);
const ALLOWED_CREATION_STATUSES = new Set(['draft', 'en_attente']);
const ALLOWED_STATUSES = new Set(['draft', 'en_attente', 'approuve', 'rembourse', 'deduit', 'annule']);

const STATUS_TRANSITIONS = {
  draft: new Set(['en_attente', 'annule']),
  en_attente: new Set(['approuve', 'annule']),
  approuve: new Set(['rembourse', 'deduit', 'annule']),
  rembourse: new Set(),
  deduit: new Set(),
  annule: new Set()
};

function toNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toLineTotalTtc(quantity, unitPrice, tva) {
  const totalHt = quantity * unitPrice;
  const totalTtc = totalHt * (1 + tva / 100);

  return {
    totalHt: Number(totalHt.toFixed(2)),
    totalTtc: Number(totalTtc.toFixed(2))
  };
}

function assertValidTransition(currentStatus, nextStatus) {
  if (!ALLOWED_STATUSES.has(nextStatus)) {
    throw new Error('Statut invalide');
  }

  if (currentStatus === nextStatus) {
    return;
  }

  const allowedTargets = STATUS_TRANSITIONS[currentStatus] || new Set();
  if (!allowedTargets.has(nextStatus)) {
    throw new Error(`Transition invalide: ${currentStatus} -> ${nextStatus}`);
  }
}

async function getAvoirWithItems(avoirId, companyId) {
  const avoir = await Avoir.getById(avoirId, companyId);
  if (!avoir) {
    return null;
  }

  const items = await Avoir.getItems(avoirId, companyId);
  return { ...avoir, items };
}

async function getEligibleInvoices(companyId) {
  const [rows] = await db.query(
    `SELECT i.id, i.invoice_number, i.amount, i.status, i.invoice_date,
            c.id AS client_id, c.nom, c.prenom, c.email AS client_email
     FROM invoices i
     JOIN clients c ON c.id = i.client_id
     WHERE i.companyId = ?
       AND i.status IN ('pending', 'paid')
     ORDER BY i.createdAt DESC`,
    [companyId]
  );

  return rows;
}

async function getInvoiceItemsPreview(invoiceId, companyId) {
  const [invoiceRows] = await db.query(
    `SELECT i.id, i.invoice_number, i.client_id,
            c.nom, c.prenom, c.email AS client_email
     FROM invoices i
     JOIN clients c ON c.id = i.client_id
     WHERE i.id = ? AND i.companyId = ?
     LIMIT 1`,
    [invoiceId, companyId]
  );

  if (invoiceRows.length === 0) {
    throw new Error('Facture non trouvee');
  }

  const [items] = await db.query(
    `SELECT ii.id, ii.invoice_id, ii.product_id, ii.description,
            ii.quantity, ii.price, ii.tva, ii.total,
            p.nom AS product_name
     FROM invoice_items ii
     LEFT JOIN products p ON p.id = ii.product_id
     WHERE ii.invoice_id = ? AND ii.companyId = ?
     ORDER BY ii.id ASC`,
    [invoiceId, companyId]
  );

  const previewItems = [];

  for (const item of items) {
    const [creditRows] = await db.query(
      `SELECT COALESCE(SUM(ai.quantity), 0) AS credited_quantity
       FROM avoir_items ai
       JOIN avoirs a ON a.id = ai.avoir_id
       WHERE ai.invoice_item_id = ?
         AND a.companyId = ?
         AND a.statut <> 'annule'`,
      [item.id, companyId]
    );

    const creditedQuantity = toNumber(creditRows[0]?.credited_quantity, 0);
    const availableQuantity = Math.max(toNumber(item.quantity, 0) - creditedQuantity, 0);

    previewItems.push({
      ...item,
      credited_quantity: creditedQuantity,
      available_quantity: availableQuantity
    });
  }

  return {
    invoice: invoiceRows[0],
    items: previewItems
  };
}

async function createAvoir(payload) {
  const {
    companyId,
    userId,
    factureLiee,
    motif,
    modeReglement,
    note,
    statut,
    items
  } = payload;

  if (!factureLiee) {
    throw new Error('Facture liee requise');
  }

  if (!ALLOWED_MOTIFS.has(motif)) {
    throw new Error('Motif invalide');
  }

  if (!ALLOWED_MODES.has(modeReglement)) {
    throw new Error('Mode de reglement invalide');
  }

  const creationStatus = statut || 'en_attente';
  if (!ALLOWED_CREATION_STATUSES.has(creationStatus)) {
    throw new Error('Statut de creation invalide');
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Au moins une ligne est requise');
  }

  const result = await withTransaction(async (connection) => {
    const [invoiceRows] = await connection.query(
      `SELECT i.id, i.invoice_number, i.client_id,
              c.nom, c.prenom, c.email AS client_email
       FROM invoices i
       JOIN clients c ON c.id = i.client_id
       WHERE i.id = ? AND i.companyId = ?
       LIMIT 1`,
      [factureLiee, companyId]
    );

    if (invoiceRows.length === 0) {
      throw new Error('Facture non trouvee');
    }

    const invoice = invoiceRows[0];

    const [invoiceItems] = await connection.query(
      `SELECT id, product_id, description, quantity, price, tva
       FROM invoice_items
       WHERE invoice_id = ? AND companyId = ?
       ORDER BY id ASC`,
      [factureLiee, companyId]
    );

    if (!invoiceItems.length) {
      throw new Error('Aucune ligne disponible sur cette facture');
    }

    const invoiceItemsById = new Map(
      invoiceItems.map((item) => [Number(item.id), item])
    );

    const requestedByInvoiceItem = new Map();

    for (const rawItem of items) {
      const invoiceItemId = Number(rawItem.invoice_item_id || rawItem.invoiceItemId || 0);
      const quantity = Math.floor(toNumber(rawItem.quantity, 0));

      if (!invoiceItemId || quantity <= 0) {
        throw new Error('Chaque ligne doit contenir invoice_item_id et une quantite > 0');
      }

      const previous = requestedByInvoiceItem.get(invoiceItemId) || 0;
      requestedByInvoiceItem.set(invoiceItemId, previous + quantity);
    }

    let totalTtc = 0;
    const normalizedItems = [];

    for (const [invoiceItemId, requestedQty] of requestedByInvoiceItem.entries()) {
      const invoiceItem = invoiceItemsById.get(invoiceItemId);
      if (!invoiceItem) {
        throw new Error(`Ligne facture introuvable: ${invoiceItemId}`);
      }

      const [creditedRows] = await connection.query(
        `SELECT COALESCE(SUM(ai.quantity), 0) AS credited_quantity
         FROM avoir_items ai
         JOIN avoirs a ON a.id = ai.avoir_id
         WHERE ai.invoice_item_id = ?
           AND a.companyId = ?
           AND a.statut <> 'annule'`,
        [invoiceItemId, companyId]
      );

      const creditedQuantity = toNumber(creditedRows[0]?.credited_quantity, 0);
      const maxQuantity = Math.max(toNumber(invoiceItem.quantity, 0) - creditedQuantity, 0);

      if (requestedQty > maxQuantity) {
        throw new Error(`Quantite trop elevee pour la ligne ${invoiceItem.description}`);
      }

      const quantity = Math.floor(requestedQty);
      const unitPrice = Number(toNumber(invoiceItem.price, 0).toFixed(2));
      const tva = Number(toNumber(invoiceItem.tva, 0).toFixed(2));

      const { totalHt, totalTtc: lineTotalTtc } = toLineTotalTtc(quantity, unitPrice, tva);
      totalTtc += lineTotalTtc;

      normalizedItems.push({
        invoice_item_id: invoiceItemId,
        product_id: invoiceItem.product_id || null,
        description: invoiceItem.description,
        quantity,
        unit_price: unitPrice,
        tva,
        total_ht: totalHt,
        total_ttc: lineTotalTtc,
        companyId
      });
    }

    const roundedTotalTtc = Number(totalTtc.toFixed(2));

    const [insertResult] = await connection.query(
      `INSERT INTO avoirs
       (facture_liee, client_id, motif, montant_ttc, mode_reglement, statut, note, companyId, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        factureLiee,
        invoice.client_id,
        motif,
        roundedTotalTtc,
        modeReglement,
        creationStatus,
        note || null,
        companyId,
        userId || null
      ]
    );

    const avoirId = insertResult.insertId;

    for (const item of normalizedItems) {
      await connection.query(
        `INSERT INTO avoir_items
         (avoir_id, invoice_item_id, product_id, description, quantity, unit_price, tva, total_ht, total_ttc, companyId)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          avoirId,
          item.invoice_item_id,
          item.product_id,
          item.description,
          item.quantity,
          item.unit_price,
          item.tva,
          item.total_ht,
          item.total_ttc,
          companyId
        ]
      );
    }

    return {
      avoirId,
      invoice,
      roundedTotalTtc,
      statut: creationStatus
    };
  });

  const created = await getAvoirWithItems(result.avoirId, companyId);

  return {
    ...created,
    eventSummary: {
      invoiceId: created.facture_liee,
      invoiceNumber: created.invoice_number,
      clientId: created.client_id,
      clientName: `${created.nom || ''} ${created.prenom || ''}`.trim(),
      amount: created.montant_ttc,
      motif: created.motif,
      modeReglement: created.mode_reglement,
      status: created.statut,
      items: created.items.map((item) => ({
        invoice_item_id: item.invoice_item_id,
        product_id: item.product_id,
        description: item.description,
        quantity: Number(item.quantity || 0)
      }))
    }
  };
}

async function updateAvoirStatus({ companyId, userId, avoirId, statut }) {
  if (!statut || !ALLOWED_STATUSES.has(statut)) {
    throw new Error('Statut invalide');
  }

  await withTransaction(async (connection) => {
    const [rows] = await connection.query(
      'SELECT id, statut FROM avoirs WHERE id = ? AND companyId = ? LIMIT 1 FOR UPDATE',
      [avoirId, companyId]
    );

    if (!rows.length) {
      throw new Error('Avoir non trouve');
    }

    const current = rows[0];
    assertValidTransition(current.statut, statut);

    if (statut === 'approuve') {
      await connection.query(
        `UPDATE avoirs
         SET statut = ?, approved_by = ?, approved_at = NOW()
         WHERE id = ? AND companyId = ?`,
        [statut, userId || null, avoirId, companyId]
      );
      return;
    }

    await connection.query(
      'UPDATE avoirs SET statut = ? WHERE id = ? AND companyId = ?',
      [statut, avoirId, companyId]
    );
  });

  const updated = await getAvoirWithItems(avoirId, companyId);

  return {
    ...updated,
    eventSummary: {
      invoiceId: updated.facture_liee,
      invoiceNumber: updated.invoice_number,
      clientId: updated.client_id,
      clientName: `${updated.nom || ''} ${updated.prenom || ''}`.trim(),
      amount: updated.montant_ttc,
      motif: updated.motif,
      modeReglement: updated.mode_reglement,
      status: updated.statut,
      items: updated.items.map((item) => ({
        invoice_item_id: item.invoice_item_id,
        product_id: item.product_id,
        description: item.description,
        quantity: Number(item.quantity || 0)
      }))
    }
  };
}

module.exports = {
  getAvoirWithItems,
  getEligibleInvoices,
  getInvoiceItemsPreview,
  createAvoir,
  updateAvoirStatus
};
