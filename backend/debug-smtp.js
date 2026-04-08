require('dotenv').config();
const nodemailer = require('nodemailer');

async function testSMTP() {
  console.log('🔍 Test de connexion SMTP...');
  console.log(`Hôte: ${process.env.SMTP_HOST || 'smtp.gmail.com'}`);
  console.log(`Port: ${process.env.SMTP_PORT || 587}`);
  console.log(`Utilisateur: ${process.env.EMAIL_USER}`);
  console.log(`Mot de passe présent: ${process.env.EMAIL_PASS ? '✅ oui' : '❌ non'}`);

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false, // true pour 465, false pour 587
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });

  try {
    await transporter.verify();
    console.log('✅ Connexion SMTP réussie !');
    // Test d'envoi réel
    const info = await transporter.sendMail({
      from: `"Test" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,
      subject: 'Test SMTP',
      text: 'Ceci est un test de votre configuration SMTP.'
    });
    console.log('✅ Email test envoyé !', info.messageId);
  } catch (error) {
    console.error('❌ Erreur SMTP:', error.message);
    if (error.code === 'EAUTH') {
      console.error('   -> Authentification échouée. Vérifiez votre mot de passe.');
      console.error('   -> Si vous avez la double authentification Google, utilisez un "Mot de passe d\'application".');
    } else if (error.code === 'ESOCKET') {
      console.error('   -> Problème réseau. Vérifiez que le port 587 n\'est pas bloqué.');
    }
  }
}

testSMTP();