// backend/services/smsService.js
const axios = require('axios');

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
const TEXTBEE_DEVICE_ID = process.env.TEXTBEE_DEVICE_ID;
const TEXTBEE_API_KEY = process.env.TEXTBEE_API_KEY;

/**
 * Envoie un SMS de réinitialisation via textbee.dev
 * Utilise le téléphone Android comme passerelle SMS (gratuit, utilise votre forfait)
 * 
 * @param {string} toPhone - Numéro du destinataire (format international, ex: +33612345678)
 * @param {string} token - Token de réinitialisation
 * @returns {Promise<Object>} - Réponse de l'API textbee.dev
 */
async function sendResetSMS(toPhone, token) {
  const resetLink = `${FRONTEND_URL}/reset-password?token=${token}`;
  const message = `MiniERP : Réinitialisez votre mot de passe : ${resetLink}`;

  // Vérification que les identifiants sont configurés
  if (!TEXTBEE_DEVICE_ID || !TEXTBEE_API_KEY) {
    console.warn('⚠️ TextBee non configuré. SMS non envoyé.');
    console.log(`📱 [DEV MODE] SMS à ${toPhone}: ${message}`);
    return Promise.resolve({ message: 'sms_logged (no textbee config)' });
  }

  try {
    const response = await axios.post(
      `https://api.textbee.dev/api/v1/gateway/devices/${TEXTBEE_DEVICE_ID}/send-sms`,
      {
        recipients: [toPhone],
        message: message
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': TEXTBEE_API_KEY
        }
      }
    );

    console.log(`✅ SMS envoyé à ${toPhone} via textbee.dev`);
    return response.data;
  } catch (error) {
    console.error('❌ Erreur lors de l\'envoi SMS via textbee.dev:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Envoie un SMS avec code OTP (6 chiffres) via textbee.dev
 * 
 * @param {string} toPhone - Numéro du destinataire
 * @param {string} otpCode - Code OTP à envoyer
 * @returns {Promise<Object>} - Réponse de l'API textbee.dev
 */
async function sendOtpSms(toPhone, otpCode) {
  const message = `MiniERP : Votre code de réinitialisation est ${otpCode}. Valable 10 minutes.`;

  // Si TextBee n'est pas configuré, juste logger l'OTP
  if (!TEXTBEE_DEVICE_ID || !TEXTBEE_API_KEY) {
    console.warn('⚠️ TextBee non configuré. OTP SMS non envoyé.');
    console.log(`📱 [DEV MODE] SMS OTP à ${toPhone}: ${message}`);
    return Promise.resolve({ message: 'otp_logged (no textbee config)' });
  }

  try {
    const response = await axios.post(
      `https://api.textbee.dev/api/v1/gateway/devices/${TEXTBEE_DEVICE_ID}/send-sms`,
      {
        recipients: [toPhone],
        message: message
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': TEXTBEE_API_KEY
        }
      }
    );

    console.log(`✅ OTP SMS envoyé à ${toPhone}`);
    return response.data;
  } catch (error) {
    console.error('❌ Erreur lors de l\'envoi OTP SMS:', error.response?.data || error.message);
    throw error;
  }
}

module.exports = { sendResetSMS, sendOtpSms };