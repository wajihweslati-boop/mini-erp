// ============================================
// backend/services/paymentLinkService.js
// ============================================
// Service pour générer et gérer les liens de paiement uniques

const crypto = require('crypto');
const QRCode = require('qrcode');

/**
 * Génère un token unique pour lien de paiement
 * Format: base62, 64 caractères, impossible à deviner
 * @param {number} invoiceId - ID de la facture
 * @returns {string} Token unique
 */
function generatePaymentToken(invoiceId) {
  try {
    // Générer 48 bytes aléatoires = 64 chars en base64url
    const random = crypto.randomBytes(48).toString('base64url');
    console.log(`✅ Payment token généré pour facture ${invoiceId}: ${random.substring(0, 16)}...`);
    return random;
  } catch (error) {
    console.error('❌ Erreur génération token:', error);
    throw error;
  }
}

/**
 * Génère un QR code pour paiement mobile
 * @param {string} paymentUrl - URL cible (https://app.com/payment/{token})
 * @returns {Promise<string>} QR code en base64 PNG
 */
async function generateQRCode(paymentUrl) {
  try {
    const qrCodeDataUrl = await QRCode.toDataURL(paymentUrl, {
      errorCorrectionLevel: 'H', // Haute correction d'erreur (30%)
      type: 'image/png',
      quality: 0.95,
      margin: 2,
      width: 300 // 300x300 pixels
    });
    
    console.log(`✅ QR code généré pour URL: ${paymentUrl}`);
    return qrCodeDataUrl; // base64 data:image/png;base64,...
  } catch (error) {
    console.error('❌ Erreur génération QR:', error);
    throw error;
  }
}

/**
 * Valide un token de paiement
 * @param {string} token - Token à valider
 * @param {number} invoiceId - ID de la facture
 * @returns {Promise<boolean>} True si valide
 */
async function validatePaymentToken(token, invoiceId) {
  try {
    const db = require('../config/db');
    
    // Récupérer la facture
    const [rows] = await db.query(
      'SELECT id, status, payment_link_token FROM invoices WHERE id = ? AND payment_link_token = ?',
      [invoiceId, token]
    );

    if (rows.length === 0) {
      console.warn(`⚠️ Token invalide pour facture ${invoiceId}`);
      return false;
    }

    const invoice = rows[0];

    // Vérifier que la facture n'est pas déjà payée
    if (invoice.status === 'paid') {
      console.warn(`⚠️ Facture ${invoiceId} déjà payée`);
      throw new Error('Cette facture est déjà payée');
    }

    console.log(`✅ Token valide pour facture ${invoiceId}`);
    return true;
  } catch (error) {
    console.error('❌ Erreur validation token:', error);
    throw error;
  }
}

/**
 * Récupère une facture par token de paiement (sécurisé)
 * @param {string} token - Token de paiement
 * @returns {Promise<object>} Données facture + client
 */
async function getInvoiceByPaymentToken(token) {
  try {
    const db = require('../config/db');
    
    // Récupérer facture avec client
    const [invoices] = await db.query(
      `SELECT i.*, c.nom, c.prenom, c.email as client_email, c.telephone
       FROM invoices i
       LEFT JOIN clients c ON i.client_id = c.id
       WHERE i.payment_link_token = ? AND i.status = 'pending'`,
      [token]
    );

    if (invoices.length === 0) {
      throw new Error('Lien de paiement invalide ou facture déjà payée');
    }

    console.log(`✅ Facture récupérée par token: ${invoices[0].invoice_number}`);
    return invoices[0];
  } catch (error) {
    console.error('❌ Erreur récupération facture:', error);
    throw error;
  }
}

module.exports = {
  generatePaymentToken,
  generateQRCode,
  validatePaymentToken,
  getInvoiceByPaymentToken
};
