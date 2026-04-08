/**
 * Script de test - Vérifier la connexion API
 * 
 * Exécutez : node test-login-api.js
 * 
 * Ce script teste le endpoint /auth/login avec les identifiants admin
 */

const axios = require('axios');

const API_URL = 'http://localhost:5000/api';
const TEST_EMAIL = 'admin@erp.com';
const TEST_PASSWORD = 'admin123';

console.log('\n🔐 Test d\'authentification API\n');
console.log('━'.repeat(50));
console.log(`API URL: ${API_URL}`);
console.log(`Email: ${TEST_EMAIL}`);
console.log(`Mot de passe: ${TEST_PASSWORD}`);
console.log('━'.repeat(50) + '\n');

const testLogin = async () => {
  try {
    console.log('📤 Envoi de la requête POST /auth/login...\n');

    const response = await axios.post(`${API_URL}/auth/login`, {
      email: TEST_EMAIL,
      password: TEST_PASSWORD
    }, {
      timeout: 5000
    });

    console.log('✅ SUCCÈS ! Réponse reçue:\n');
    console.log('Status:', response.status);
    console.log('Data:');
    console.log(JSON.stringify(response.data, null, 2));

    if (response.data?.data?.token) {
      console.log('\n✅ TOKEN REÇU:');
      console.log('Longueur:', response.data.data.token.length, 'caractères');
      console.log('Début:', response.data.data.token.substring(0, 20) + '...\n');
      
      console.log('━'.repeat(50));
      console.log('🎉 LA CONNEXION FONCTIONNE !');
      console.log('━'.repeat(50));
    } else {
      console.log('\n❌ Pas de token dans la réponse');
    }

  } catch (error) {
    console.log('❌ ERREUR DÉTECTÉE:\n');
    
    if (error.code === 'ECONNREFUSED') {
      console.log('🔴 ERREUR DE CONNEXION');
      console.log('   Le serveur n\'est pas accessible sur http://localhost:5000');
      console.log('\n   ➡️  Assurez-vous que le backend est en cours d\'exécution:');
      console.log('       cd backend');
      console.log('       npm run dev');
      
    } else if (error.response) {
      console.log('📌 Status HTTP:', error.response.status);
      console.log('📌 Message:', error.response.data?.message);
      console.log('📌 Data:', JSON.stringify(error.response.data, null, 2));
      
      if (error.response.status === 401) {
        console.log('\n   ➡️  Les identifiants sont invalides');
        console.log('   ➡️  Vérifiez que admin@erp.com existe en base de données');
        console.log('   ➡️  Réexécutez database.sql pour réinitialiser');
        
      } else if (error.response.status === 400) {
        console.log('\n   ➡️  Les données envoyées sont invalides');
        console.log('   ➡️  Vérifiez que email et password sont remplis');
      }
      
    } else if (error.message) {
      console.log('Erreur:', error.message);
      console.log('\n➡️  Assurez-vous que Node.js et npm sont installés');
      console.log('➡️  Assurez-vous que vous avez exécuté: npm install');
    }
  }
};

testLogin();

console.log('\n💡 Autres tests disponibles:\n');
console.log('   1. Tester l\'enregistrement:');
console.log('      node test-register-api.js\n');
console.log('   2. Vérifier la base de données:');
console.log('      mysql -u root -p -D mini_erp -e "SELECT * FROM users;"\n');
console.log('   3. Vérifier le hash bcrypt:');
console.log('      node backend/verify-password-hash.js\n');
