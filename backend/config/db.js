// backend/config/db.js
const mysql = require('mysql2/promise');
require('dotenv').config();

// Création du pool de connexions
const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'wajih123',
  database: process.env.DB_NAME || 'mini_erp',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Fonction de test de la connexion
const testConnection = async () => {
  try {
    const connection = await db.getConnection();
    console.log('✅ MySQL connecté avec succès');
    connection.release();
  } catch (error) {
    console.error('❌ Erreur de connexion MySQL:', error.message);
    // On ne quitte pas forcément le processus ici pour permettre un éventuel fallback
    process.exit(1);
  }
};

// Exécution immédiate du test
testConnection();

module.exports = db;