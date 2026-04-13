require('dotenv').config();

const axios = require('axios');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const BASE = process.env.API_BASE_URL || 'http://localhost:5000/api';

async function run() {
  const token = jwt.sign({ id: 1 }, process.env.JWT_SECRET, { expiresIn: '2h' });
  const headers = { Authorization: `Bearer ${token}` };

  const request = async (method, path, data) => {
    const response = await axios({
      method,
      url: `${BASE}${path}`,
      headers,
      data,
      validateStatus: () => true
    });

    if (response.status >= 400) {
      throw new Error(`${method.toUpperCase()} ${path} -> ${response.status} | ${JSON.stringify(response.data)}`);
    }

    return response.data;
  };

  const now = Date.now();
  const reference = `EVT-${now}`;

  const clientsResponse = await request('get', '/clients');
  const clients = Array.isArray(clientsResponse.data) ? clientsResponse.data : [];
  if (!clients.length) {
    throw new Error('No clients found for invoice creation test');
  }

  const productResponse = await request('post', '/products', {
    nom: `Produit Event ${now}`,
    description: 'Produit test event-driven',
    prix: 55,
    tva: 19,
    stock: 14,
    reference,
    actif: true
  });

  const product = productResponse.data;

  const invoiceResponse = await request('post', '/invoices', {
    client_id: clients[0].id,
    items: [
      {
        product_id: product.id,
        description: `Article test ${reference}`,
        quantity: 2,
        price: 55,
        tva: 19
      }
    ],
    notes: 'E2E event validation'
  });

  const invoice = invoiceResponse.data;

  await request('put', `/invoices/${invoice.id}/mark-paid`, {
    paymentIntentId: `pi_test_${now}`
  });

  const [[productAfter]] = await db.query(
    'SELECT id, stock FROM products WHERE id = ?',
    [product.id]
  );

  const [movements] = await db.query(
    `SELECT type, quantity, reason
     FROM stock_movements
     WHERE product_id = ?
     ORDER BY id DESC
     LIMIT 8`,
    [product.id]
  );

  const [notifications] = await db.query(
    `SELECT type, title, message
     FROM notifications
     WHERE created_at >= DATE_SUB(NOW(), INTERVAL 20 MINUTE)
     ORDER BY id DESC
     LIMIT 40`
  );

  const [audits] = await db.query(
    `SELECT details
     FROM audit_logs
     WHERE created_at >= DATE_SUB(NOW(), INTERVAL 20 MINUTE)
     ORDER BY id DESC
     LIMIT 80`
  );

  const relatedNotifications = notifications.filter((row) =>
    String(row.message || '').includes(invoice.invoice_number)
  );

  const eventNames = audits
    .map((row) => {
      try {
        const details = typeof row.details === 'string' ? JSON.parse(row.details) : row.details;
        return details && details.event ? details.event : null;
      } catch (_error) {
        return null;
      }
    })
    .filter(Boolean);

  console.log('--- EVENT E2E RESULT ---');
  console.log(`product_id=${product.id}`);
  console.log(`invoice_id=${invoice.id}`);
  console.log(`invoice_number=${invoice.invoice_number}`);
  console.log(`final_stock=${productAfter ? productAfter.stock : 'n/a'}`);
  console.log(`movement_types=${movements.map((m) => m.type).join(',')}`);
  console.log(`invoice_notifications=${relatedNotifications.length}`);
  console.log(`audit_events=${[...new Set(eventNames)].join(',')}`);
}

run()
  .then(async () => {
    await db.end();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error('EVENT_E2E_FAILED:', error.message);
    try {
      await db.end();
    } catch (_endError) {
      // ignore
    }
    process.exit(1);
  });
