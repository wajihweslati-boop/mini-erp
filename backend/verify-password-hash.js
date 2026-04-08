/**
 * Script de test - Vérification du hash bcrypt
 * Certifiez que le hash stocké en BD correspond à "admin123"
 * 
 * Exécutez : node verify-password-hash.js
 */

const bcrypt = require('bcryptjs');

const testPassword = 'admin123';
const dbHash = '$2a$10$k/UWRg6SBNJRPvPBVSpxieGIqCW39aEt.4PmIz/GGhyWjcb7UQHiW';

console.log('🔐 Test de vérification du hash bcrypt\n');
console.log('Mot de passe: admin123');
console.log('Hash en BD:', dbHash);
console.log('');

bcrypt.compare(testPassword, dbHash).then(isMatch => {
  if (isMatch) {
    console.log('✅ ✅ ✅  LE HASH EST CORRECT ! ✅ ✅ ✅');
    console.log('');
    console.log('Le mot de passe "admin123" correspond bien au hash stocké.');
    console.log('Vous pouvez vous connecter avec:');
    console.log('  Email: admin@erp.com');
    console.log('  Mot de passe: admin123');
  } else {
    console.log('❌ LE HASH NE CORRESPOND PAS');
    console.log('');
    console.log('Générez un nouveau hash avec generate-admin-hash.js');
  }
  
  // Générer un nouveau hash à titre informatif
  console.log('\n📋 Pour référence, voici comment vérifier manuellement:');
  console.log('');
  console.log('Exécutez ce Python code:');
  console.log('```python');
  console.log('import bcrypt');
  console.log(`password = "admin123".encode("utf-8")`);
  console.log(`hash_to_check = "${dbHash}".encode("utf-8")`);
  console.log('result = bcrypt.checkpw(password, hash_to_check)');
  console.log('print("Résultat:", result)  # Devrait afficher True');
  console.log('```');
  console.log('');
}).catch(err => {
  console.error('❌ Erreur:', err);
});
