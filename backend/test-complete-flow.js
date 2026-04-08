// ============================================
// DIAGNOSTIC COMPLET DU FLUX OTP
// ============================================
require('dotenv').config();
const axios = require('axios');

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const TEST_EMAIL = 'wajihweslati175@gmail.com'; // Change si besoin

console.log('\n' + '='.repeat(70));
console.log('🧪 TEST COMPLET DU FLUX OTP - Mini ERP');
console.log('='.repeat(70));

// Vérifier la config
console.log('\n📋 CONFIGURATION ACTUELLEMENT CHARGÉE:');
console.log('   API_URL:', API_URL);
console.log('   EMAIL_USER:', process.env.EMAIL_USER ? '✅' : '❌');
console.log('   EMAIL_PASS:', process.env.EMAIL_PASS ? '✅' : '❌');
console.log('   SMTP_HOST:', process.env.SMTP_HOST);
console.log('   SMTP_PORT:', process.env.SMTP_PORT);
console.log('   TEST_EMAIL:', TEST_EMAIL);

async function test() {
  try {
    // ======= ÉTAPE 1: Lookup =======
    console.log('\n\n' + '-'.repeat(70));
    console.log('ÉTAPE 1️⃣: LOOKUP (search without sending)');
    console.log('-'.repeat(70));
    console.log('>>> Envoi requête:', { identifier: TEST_EMAIL, send: false });
    
    const lookup = await axios.post(`${API_URL}/auth/request-password-reset`, {
      identifier: TEST_EMAIL,
      send: false
    });
    
    console.log('<<< Réponse recue:');
    console.log(JSON.stringify(lookup.data, null, 2));
    
    if (!lookup.data.success || !lookup.data.account) {
      console.error('\n❌ ERREUR: Lookup a échoué');
      return;
    }
    
    console.log('\n✅ ÉTAPE 1 RÉUSSIE - Compte trouvé');

    // ======= ÉTAPE 2: Send OTP =======
    console.log('\n\n' + '-'.repeat(70));
    console.log('ÉTAPE 2️⃣: SEND OTP (envoi du code)');
    console.log('-'.repeat(70));
    console.log('>>> Envoi requête:', { identifier: TEST_EMAIL, send: true });
    
    const sendOtp = await axios.post(`${API_URL}/auth/request-password-reset`, {
      identifier: TEST_EMAIL,
      send: true
    });
    
    console.log('<<< Réponse recue:');
    console.log(JSON.stringify(sendOtp.data, null, 2));
    
    if (!sendOtp.data.success) {
      console.error('\n❌ ERREUR: Envoi OTP a échoué');
      console.error('À cause de:', sendOtp.data.message);
      return;
    }
    
    console.log('\n✅ ÉTAPE 2 RÉUSSIE - Code envoyé');

    // ======= RÉSUMÉ FINAL =======
    console.log('\n\n' + '='.repeat(70));
    console.log('✅✅✅ TEST RÉUSSI! ✅✅✅');
    console.log('='.repeat(70));
    console.log('\n📝 Prochaines étapes:');
    console.log('   1. Vérifiez votre email:', TEST_EMAIL);
    console.log('   2. Notez le code OTP (6 chiffres)');
    console.log('   3. Ouvrez: http://localhost:3000/request-reset');
    console.log('   4. Entrez l\'email et cliquez "Trouver mon compte"');
    console.log('   5. Cliquez "Envoyer le code"');
    console.log('   6. Vous serez redirigé à /verify-otp');
    console.log('   7. Entrez le code OTP');
    console.log('   8. Définissez un nouveau mot de passe');
    
  } catch (error) {
    console.error('\n\n' + '='.repeat(70));
    console.error('❌ ERREUR DÉTECTÉE');
    console.error('='.repeat(70));
    console.error('\nType d\'erreur:', error.code || error.message);
    
    if (error.response) {
      console.error('\nStatus code:', error.response.status);
      console.error('Réponse du serveur:', JSON.stringify(error.response.data, null, 2));
    } else if (error.request) {
      console.error('\nLe serveur ne répond pas');
      console.error('Assurez-vous que:');
      console.error('   • Le backend tourne sur port 5000');
      console.error('   • Node.js est lancé (npm run dev depuis le dossier backend)');
    } else {
      console.error('\nErreur locale:', error.message);
    }
    
    console.error('\n💡 SOLUTIONS:');
    console.error('   1. Vérifiez que le backend tourne: npm run dev');
    console.error('   2. Vérifiez que l\'email existe en base de données');
    console.error('   3. Vérifiez votre configuration .env');
    console.error('   4. Vérifiez les logs du terminal backend');
  }
}

test().then(() => console.log('\n'));
