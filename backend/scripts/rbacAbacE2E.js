require('dotenv').config();

const axios = require('axios');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const base = 'http://localhost:5000/api';
const SECRET = process.env.JWT_SECRET;

if (!SECRET) {
  console.error('JWT_SECRET missing');
  process.exit(1);
}

async function persistUser(record, id) {
  try {
    if (id) {
      await db.query(
        'UPDATE users SET name=?, role=?, companyId=?, department=?, password=? WHERE id=?',
        [record.name, record.role, record.companyId, record.department, record.password, id]
      );
      return id;
    }

    const [res] = await db.query(
      'INSERT INTO users (name,email,password,role,companyId,department,actif,createdAt) VALUES (?,?,?,?,?,?,1,NOW())',
      [record.name, record.email, record.password, record.role, record.companyId, record.department]
    );
    return res.insertId;
  } catch (_error) {
    const fallbackRole = record.role === 'user' ? 'commercial' : record.role;

    if (id) {
      try {
        await db.query(
          'UPDATE users SET name=?, role=?, companyId=?, department=?, password=? WHERE id=?',
          [record.name, fallbackRole, record.companyId, record.department, record.password, id]
        );
      } catch (_e2) {
        await db.query(
          'UPDATE users SET name=?, role=?, companyId=?, password=? WHERE id=?',
          [record.name, fallbackRole, record.companyId, record.password, id]
        );
      }
      return id;
    }

    try {
      const [res] = await db.query(
        'INSERT INTO users (name,email,password,role,companyId,department,actif,createdAt) VALUES (?,?,?,?,?,?,1,NOW())',
        [record.name, record.email, record.password, fallbackRole, record.companyId, record.department]
      );
      return res.insertId;
    } catch (_e3) {
      const [res] = await db.query(
        'INSERT INTO users (name,email,password,role,companyId,actif,createdAt) VALUES (?,?,?,?,?,1,NOW())',
        [record.name, record.email, record.password, fallbackRole, record.companyId]
      );
      return res.insertId;
    }
  }
}

async function ensureUser({ email, name, role, companyId, department }) {
  const [rows] = await db.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
  const hash = await bcrypt.hash('test1234', 10);
  const record = { email, name, role, companyId, department, password: hash };

  if (rows[0]) {
    return persistUser(record, rows[0].id);
  }

  return persistUser(record, null);
}

async function call(label, method, url, token, data) {
  const response = await axios({
    method,
    url: base + url,
    data,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    validateStatus: () => true
  });

  console.log(`${label} => ${response.status}`);
  return { status: response.status, data: response.data };
}

async function run() {
  const ts = Date.now();
  const [companies] = await db.query('SELECT id FROM companies ORDER BY id ASC LIMIT 1');

  if (!companies[0]) {
    throw new Error('No company in DB');
  }

  const companyId = companies[0].id;
  const adminId = await ensureUser({
    email: 'e2e.admin@erp.com',
    name: 'E2E Admin',
    role: 'admin',
    companyId,
    department: 'ops'
  });

  const managerId = await ensureUser({
    email: 'e2e.manager@erp.com',
    name: 'E2E Manager',
    role: 'manager',
    companyId,
    department: 'sales'
  });

  const userId = await ensureUser({
    email: 'e2e.user@erp.com',
    name: 'E2E User',
    role: 'user',
    companyId,
    department: 'sales'
  });

  const adminT = jwt.sign({ id: adminId }, SECRET, { expiresIn: '30m' });
  const managerT = jwt.sign({ id: managerId }, SECRET, { expiresIn: '30m' });
  const userT = jwt.sign({ id: userId }, SECRET, { expiresIn: '30m' });

  const clientEmail = `e2e.client.${ts}@mail.local`;
  const clientBody = {
    nom: 'Client',
    prenom: 'E2E',
    email: clientEmail,
    telephone: '11111111',
    rue: 'Rue Test',
    ville: 'Tunis',
    codePostal: '1000',
    pays: 'Tunisie',
    societe: 'E2E'
  };

  const r1 = await call('admin GET /users', 'get', '/users', adminT);
  const r2 = await call('admin POST /clients', 'post', '/clients', adminT, clientBody);
  const r3 = await call('manager DELETE /invoices/99999', 'delete', '/invoices/99999', managerT);
  const r4 = await call('manager POST /clients', 'post', '/clients', managerT, { ...clientBody, email: `m.${clientEmail}` });
  const r5 = await call('user POST /clients', 'post', '/clients', userT, { ...clientBody, email: `u.${clientEmail}` });
  const r6 = await call('user GET own /users/:id', 'get', `/users/${userId}`, userT);
  const r7 = await call('user GET other /users/:id', 'get', `/users/${managerId}`, userT);
  const r8 = await call('manager PUT /quotes/99999/status', 'put', '/quotes/99999/status', managerT, { status: 'sent' });

  const expected = [
    ['admin GET /users', r1.status, 200],
    ['admin POST /clients', r2.status, 201],
    ['manager DELETE /invoices/99999', r3.status, 403],
    ['manager POST /clients', r4.status, 201],
    ['user POST /clients', r5.status, 403],
    ['user GET own /users/:id', r6.status, 200],
    ['user GET other /users/:id', r7.status, 403],
    ['manager PUT /quotes/99999/status', r8.status, 404]
  ];

  console.log('--- Assertions ---');
  let ok = true;

  for (const [name, got, exp] of expected) {
    const pass = got === exp;
    if (!pass) ok = false;
    console.log(`${name}: got ${got} expected ${exp} -> ${pass ? 'OK' : 'FAIL'}`);
  }

  if (!ok) {
    process.exitCode = 1;
    return;
  }

  console.log('E2E-RBAC-ABAC-OK');
}

run()
  .catch((error) => {
    console.error('E2E script failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await db.end();
    } catch (_error) {
      // Ignore close errors in one-off script.
    }
  });
