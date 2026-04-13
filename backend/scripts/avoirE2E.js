require('dotenv').config();

const axios = require('axios');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const BASE = process.env.API_BASE_URL || 'http://localhost:5000/api';
const USER_ID = Number(process.env.AVOIR_E2E_USER_ID || 1);

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function extractData(payload) {
  if (!payload) return null;
  if (Object.prototype.hasOwnProperty.call(payload, 'data')) {
    return payload.data;
  }
  return payload;
}

async function run() {
  assert(process.env.JWT_SECRET, 'JWT_SECRET missing');

  const token = jwt.sign({ id: USER_ID }, process.env.JWT_SECRET, { expiresIn: '45m' });
  const headers = { Authorization: `Bearer ${token}` };

  const request = async (method, path, body) => {
    const response = await axios({
      method,
      url: `${BASE}${path}`,
      headers,
      data: body,
      validateStatus: () => true
    });

    if (response.status >= 400) {
      throw new Error(`${method.toUpperCase()} ${path} failed (${response.status}): ${JSON.stringify(response.data)}`);
    }

    return response.data;
  };

  const now = Date.now();

  const clientsResponse = await request('get', '/clients');
  const clients = extractData(clientsResponse) || [];
  assert(Array.isArray(clients) && clients.length > 0, 'No clients found for avoir E2E');
  const client = clients[0];

  const productResponse = await request('post', '/products', {
    nom: `Produit Avoir E2E ${now}`,
    description: 'Produit de test pour cycle avoir E2E',
    prix: 59,
    tva: 19,
    stock: 9,
    reference: `AVR-E2E-${now}`,
    actif: true
  });
  const product = extractData(productResponse);
  assert(product && product.id, 'Product creation failed: missing product id');

  const invoiceResponse = await request('post', '/invoices', {
    client_id: client.id,
    items: [
      {
        product_id: product.id,
        description: `Ligne Avoir E2E ${now}`,
        quantity: 2,
        price: 59,
        tva: 19
      }
    ],
    notes: 'Avoir E2E invoice source'
  });

  const invoice = extractData(invoiceResponse);
  assert(invoice && invoice.id, 'Invoice creation failed: missing invoice id');

  const previewResponse = await request('get', `/avoirs/invoice/${invoice.id}/items`);
  const preview = extractData(previewResponse);
  const previewItems = Array.isArray(preview?.items) ? preview.items : [];
  const targetItem = previewItems.find((item) => Number(item.available_quantity || 0) > 0);
  assert(targetItem, 'No available invoice item for avoir creation');

  const createAvoirResponse = await request('post', '/avoirs', {
    facture_liee: Number(invoice.id),
    motif: 'retour_produit',
    mode_reglement: 'deduction',
    statut: 'en_attente',
    note: 'Avoir E2E scenario',
    items: [
      {
        invoice_item_id: Number(targetItem.id),
        quantity: 1
      }
    ]
  });

  const avoir = extractData(createAvoirResponse);
  assert(avoir && avoir.id, 'Avoir creation failed: missing avoir id');

  const approveResponse = await request('patch', `/avoirs/${avoir.id}/status`, {
    statut: 'approuve'
  });
  const approved = extractData(approveResponse);
  assert(approved?.statut === 'approuve', 'Avoir approval failed');

  const deductResponse = await request('patch', `/avoirs/${avoir.id}/status`, {
    statut: 'deduit'
  });
  const deduced = extractData(deductResponse);
  assert(deduced?.statut === 'deduit', 'Avoir deduit transition failed');

  const [movements] = await db.query(
    'SELECT id, product_id, quantity, type, reason FROM stock_movements WHERE reason = ? ORDER BY id DESC LIMIT 1',
    [`Retour via avoir #${avoir.id}`]
  );
  const [audits] = await db.query(
    `SELECT id, JSON_EXTRACT(details, '$.event') AS event_name
     FROM audit_logs
     WHERE JSON_EXTRACT(details, '$.payload.avoirId') = ?
     ORDER BY id DESC
     LIMIT 10`,
    [avoir.id]
  );
  const [notifications] = await db.query(
    `SELECT id, type, title
     FROM notifications
     WHERE JSON_EXTRACT(metadata, '$.avoirId') = ?
     ORDER BY id DESC
     LIMIT 10`,
    [avoir.id]
  );

  assert(movements.length > 0, 'Missing stock movement for approved avoir retour');
  assert(audits.length > 0, 'Missing audit logs for avoir lifecycle');
  assert(notifications.length > 0, 'Missing notifications for avoir lifecycle');

  const summary = {
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoice_number,
    productId: product.id,
    avoirId: avoir.id,
    finalStatus: deduced.statut,
    stockMovementId: movements[0].id,
    auditEventsCount: audits.length,
    notificationsCount: notifications.length
  };

  console.log(JSON.stringify(summary, null, 2));
  console.log('AVOIR_E2E_OK');
}

run()
  .catch((error) => {
    console.error('AVOIR_E2E_FAILED:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await db.end();
    } catch (_error) {
      // Ignore close errors for one-shot script
    }
  });
