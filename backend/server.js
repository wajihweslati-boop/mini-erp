// backend/server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const socketIo = require('socket.io');
const db = require('./config/db');

// Import des routes
const authRoutes = require('./routes/authRoutes');
const clientRoutes = require('./routes/clientRoutes');
const companyRoutes = require('./routes/companyRoutes');
const productRoutes = require('./routes/productRoutes');
const invoiceRoutes = require('./routes/invoiceRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const userRoutes = require('./routes/userRoutes');

// ========== NOUVELLES ROUTES ==========
const quoteRoutes = require('./routes/quoteRoutes');           // Devis
const stockRoutes = require('./routes/stockRoutes');           // Mouvements de stock
const auditRoutes = require('./routes/auditRoutes');           // Journal d'audit
const paymentRoutes = require('./routes/paymentRoutes');       // Paiement en ligne (Stripe)

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:3001'],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rendre io accessible dans les routes et contrôleurs
app.set('io', io);

// Logger simple (affiche les requêtes)
app.use((req, res, next) => {
  console.log(`📝 ${req.method} ${req.url}`);
  next();
});

// ========== SOCKET.IO - GESTION DES CONNEXIONS TEMPS RÉEL ==========
io.on('connection', (socket) => {
  console.log('🟢 Nouveau client connecté:', socket.id);

  // Rejoindre une salle spécifique à l'utilisateur
  socket.on('register-user', (userId) => {
    socket.join(`user_${userId}`);
    console.log(`📱 Utilisateur ${userId} a rejoint sa salle de notifications`);
  });

  socket.on('disconnect', () => {
    console.log('🔴 Client déconnecté:', socket.id);
  });
});

// Test de connexion DB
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

// ========== ROUTES ==========
app.use('/api/auth', authRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/companies', companyRoutes);
app.use('/api/products', productRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/users', userRoutes);

// ========== NOUVELLES ROUTES ==========
app.use('/api/quotes', quoteRoutes);           // Devis
app.use('/api/stock', stockRoutes);            // Mouvements de stock
app.use('/api/audit', auditRoutes);            // Journal d'audit
app.use('/api/payments', paymentRoutes);       // Paiement en ligne

// Route test simple
app.get('/api/test', (req, res) => {
  res.json({ 
    success: true, 
    message: 'API fonctionne',
    timestamp: new Date().toISOString(),
    routes: [
      'POST   /api/auth/register',
      'POST   /api/auth/login',
      'GET    /api/clients',
      'POST   /api/clients',
      'GET    /api/products',
      'POST   /api/products',
      'GET    /api/invoices',
      'POST   /api/invoices',
      'GET    /api/users',
      'GET    /api/quotes',
      'POST   /api/quotes',
      'GET    /api/stock/movements',
      'POST   /api/stock/entry',
      'POST   /api/stock/exit',
      'GET    /api/audit/logs',
      'POST   /api/payments/create-payment-intent'
    ]
  });
});

// Route test racine
app.get('/', (req, res) => {
  res.json({ 
    message: 'API Mini ERP fonctionne',
    version: '2.0.0',
    status: 'online'
  });
});

// Gestion des erreurs 404
app.use((req, res) => {
  res.status(404).json({ 
    success: false, 
    message: `Route ${req.originalUrl} non trouvée`,
    suggestion: 'Vérifiez que l\'URL est correcte'
  });
});

// Gestion globale des erreurs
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
  console.log(`📋 Test API: http://localhost:${PORT}/api/test\n`);
});