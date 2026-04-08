/**
 * Script de génération de hash bcrypt pour l'admin
 * Exécutez ce script une seule fois pour mettre à jour le mot de passe admin
 * 
 * Commande : node generate-admin-hash.js
 */

const bcrypt = require('bcryptjs');
const db = require('./config/db');

const generateAdminHash = async () => {
  try {
    console.log('🔐 Génération du hash pour admin123...\n');

    // Paramètres de bcrypt
    const password = 'admin123';
    const saltRounds = 10;

    // Générer le hash
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    console.log('✅ Hash généré avec succès:');
    console.log(`   Mot de passe : ${password}`);
    console.log(`   Hash bcrypt : ${hashedPassword}\n`);

    // Mise à jour en base de données
    console.log('📝 Mise à jour en base de données...');
    const [result] = await db.query(
      'UPDATE users SET password = ? WHERE email = ?',
      [hashedPassword, 'admin@erp.com']
    );

    if (result.affectedRows > 0) {
      console.log('✅ Mot de passe admin mis à jour avec succès!\n');
      
      // Vérification
      console.log('🔍 Vérification...');
      const [users] = await db.query(
        'SELECT id, name, email, role FROM users WHERE email = ?',
        ['admin@erp.com']
      );
      
      if (users.length > 0) {
        console.log('✅ Utilisateur admin trouvé:');
        console.log(`   ID: ${users[0].id}`);
        console.log(`   Nom: ${users[0].name}`);
        console.log(`   Email: ${users[0].email}`);
        console.log(`   Rôle: ${users[0].role}\n`);
        
        console.log('🎉 Configuration terminée!');
        console.log('   Vous pouvez maintenant vous connecter avec:');
        console.log('   Email: admin@erp.com');
        console.log('   Mot de passe: admin123\n');
      }
    } else {
      console.log('⚠️  Aucun utilisateur mis à jour. Vérifiez que admin@erp.com existe.');
    }

    await db.end();
  } catch (error) {
    console.error('❌ Erreur:', error.message);
    process.exit(1);
  }
};

generateAdminHash();
