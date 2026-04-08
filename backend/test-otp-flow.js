// Script de test complet du flux OTP
// Usage: node test-otp-flow.js

require('dotenv').config();
const axios = require('axios');

const API_URL = 'http://localhost:5000/api';
const TEST_EMAIL = 'puma123@gmail.com'; // Utilisez un email existant dans votre base

console.log('🧪 TEST COMPLET DU FLUX OTP\n');
console.log('='.repeat(60));

// ========== ÉTAPE 1: Lookup du compte ==========
async function step1_lookup() {
  console.log('\n📋 ÉTAPE 1: Recherche du compte (send=false)...');
  try {
    const res = await axios.post(`${API_URL}/auth/request-password-reset`, {
      identifier: TEST_EMAIL,
      send: false
    });
    console.log('✅ Réponse:', res.data);
    
    if (!res.data.account) {
      console.error('❌ ERREUR: Pas de compte retourné');
      return null;
    }
    
    console.log(`   Compte trouvé: ${res.data.account.name}`);
    console.log(`   Email masqué: ${res.data.account.email}`);
    console.log(`   Téléphone masqué: ${res.data.account.phone}`);
    
    return res.data;
  } catch (error) {
    console.error('❌ ERREUR:', error.response?.data || error.message);
    return null;
  }
}

// ========== ÉTAPE 2: Envoi du code OTP ==========
async function step2_sendOtp() {
  console.log('\n📧 ÉTAPE 2: Envoi du code OTP (send=true)...');
  try {
    const res = await axios.post(`${API_URL}/auth/request-password-reset`, {
      identifier: TEST_EMAIL,
      send: true
    });
    console.log('✅ Réponse:', res.data);
    
    if (!res.data.success) {
      console.error('❌ ERREUR: Envoi non confirmé');
      return null;
    }
    
    console.log(`   📌 Message: ${res.data.message}`);
    console.log(`   📌 Vérifiez votre email ou la console du backend pour le code OTP`);
    
    return res.data;
  } catch (error) {
    console.error('❌ ERREUR:', error.response?.data || error.message);
    console.error('   Détails:', error.response?.status, error.response?.statusText);
    return null;
  }
}

// ========== ÉTAPE 3: Vérifier la configuration ==========
function step3_checkConfig() {
  console.log('\n🔧 CONFIGURATION SMTP/SMS:');
  console.log('   EMAIL_USER:', process.env.EMAIL_USER ? '✅ Configuré' : '❌ Manquant');
  console.log('   EMAIL_PASS:', process.env.EMAIL_PASS ? '✅ Configuré' : '❌ Manquant');
  console.log('   SMTP_HOST:', process.env.SMTP_HOST || 'N/A');
  console.log('   SMTP_PORT:', process.env.SMTP_PORT || 'N/A');
  console.log('   TEXTBEE_DEVICE_ID:', process.env.TEXTBEE_DEVICE_ID ? '✅ Configuré' : '⚠️ Non configuré (SMS optionnel)');
}

// ========== MAIN ==========
async function main() {
  console.log(`\n🔍 Test OTP pour: ${TEST_EMAIL}\n`);
  
  step3_checkConfig();
  
  const lookup = await step1_lookup();
  if (!lookup) {
    console.error('\n❌ Le compte n\'existe pas ou le serveur ne répond pas');
    console.error('   → Assurez-vous que le backend tourne sur port 5000');
    console.error('   → Vérifiez que l\'email existe en base de données');
    process.exit(1);
  }
  
  const sendOtp = await step2_sendOtp();
  if (!sendOtp) {
    console.error('\n❌ Erreur lors de l\'envoi du code OTP');
    console.error('   → Vérifiez les logs du backend pour plus de détails');
    process.exit(1);
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('✅ TEST COMPLET! Flux OTP fonctionne correctement.');
  console.log('\n📝 Prochaines étapes:');
  console.log('   1. Récupérez le code OTP (email ou console du backend)');
  console.log('   2. Allez sur http://localhost:3000/request-reset');
  console.log('   3. Entrez l\'email et cliquez "Trouver mon compte"');
  console.log('   4. Cliquez "Envoyer le code"');
  console.log('   5. Entrez le code OTP sur /verify-otp');
  console.log('   6. Définissez votre nouveau mot de passe');
}

main().catch(console.error);