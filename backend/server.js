require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const db = require('./config/db');

const authRoutes = require('./routes/authRoutes');
const clientRoutes = require('./routes/clientRoutes');
const companyRoutes = require('./routes/companyRoutes');
const productRoutes = require('./routes/productRoutes');
const invoiceRoutes = require('./routes/invoiceRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const userRoutes = require('./routes/userRoutes');
const quoteRoutes = require('./routes/quoteRoutes');
const avoirRoutes = require('./routes/avoirRoutes');
const stockRoutes = require('./routes/stockRoutes');
const auditRoutes = require('./routes/auditRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const subscriptionRoutes = require('./routes/subscriptionRoutes');
const vatRoutes = require('./routes/vatRoutes');
const webhookRoutes = require('./routes/webhookRoutes');
const riskRoutes = require('./routes/riskRoutes');
const { eventContextMiddleware } = require('./middleware/eventContextMiddleware');
const { registerDomainEventListeners } = require('./events/registerEventListeners');
const { startSubscriptionCron } = require('./jobs/subscriptionCron');
const { initializeCronJobs } = require('./config/cron');

const app = express();
const server = http.createServer(app);

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:3000,http://localhost:3001')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true
  }
});

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.set('io', io);
app.use(eventContextMiddleware);

// Stripe webhooks require raw body, so this route must be mounted before JSON parsing middleware.
app.use('/api/webhooks', webhookRoutes);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  console.log(`📝 ${req.method} ${req.url}`);
  next();
});

io.use((socket, next) => {
  try {
    const authHeader = socket.handshake.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    const token = socket.handshake.auth?.token || socket.handshake.query?.token || bearerToken;

    if (!token) {
      return next(new Error('AUTH_REQUIRED'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = {
      id: decoded.id,
      role: decoded.role,
      companyId: decoded.companyId
    };

    return next();
  } catch (error) {
    return next(new Error('AUTH_INVALID'));
  }
});

io.on('connection', (socket) => {
  const { id, companyId, role } = socket.user || {};
  console.log(`🟢 Socket connecté: ${socket.id} (user: ${id || 'unknown'})`);

  if (id) {
    socket.join(`user_${id}`);
  }
  if (companyId) {
    socket.join(`company_${companyId}`);
  }
  if (role) {
    socket.join(`role_${role}`);
  }

  socket.on('register-user', (userId) => {
    if (!id || Number(userId) !== Number(id)) {
      return;
    }
    socket.join(`user_${id}`);
  });

  socket.on('join-user-room', (userId) => {
    if (!id || Number(userId) !== Number(id)) {
      return;
    }
    socket.join(`user_${id}`);
  });

  socket.on('disconnect', (reason) => {
    console.log(`🔴 Socket déconnecté: ${socket.id} (${reason})`);
  });
});

const testConnection = async () => {
  try {
    await db.query('SELECT 1');
    console.log('✅ MySQL connecté');
  } catch (error) {
    console.error('❌ Erreur MySQL:', error.message);
    process.exit(1);
  }
};
testConnection();
registerDomainEventListeners();

app.use('/api/auth', authRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/products', productRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/users', userRoutes);
app.use('/api/quotes', quoteRoutes);
app.use('/api/avoirs', avoirRoutes);
app.use('/api/stock', stockRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/subscriptions', subscriptionRoutes);
app.use('/api/vat', vatRoutes);
app.use('/api/risk', riskRoutes);

app.get('/api/test', (req, res) => {
  res.json({
    success: true,
    message: 'API fonctionne',
    timestamp: new Date().toISOString()
  });
});

app.get('/', (req, res) => {
  res.json({
    message: 'API Mini ERP fonctionne',
    version: '2.1.0',
    status: 'online'
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} non trouvée`
  });
});

app.use((err, req, res, next) => {
  console.error('❌ Erreur serveur:', err);
  res.status(500).json({
    success: false,
    message: 'Erreur interne du serveur',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`\n🚀 Serveur démarré sur http://localhost:${PORT}`);
  
  // Start recurring billing cron job
  startSubscriptionCron();
  
  // Initialize payment reminders and other cron jobs
  initializeCronJobs(io);
});
