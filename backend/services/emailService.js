// backend/services/emailService.js
const nodemailer = require('nodemailer');

// Récupération des variables d'environnement
const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASS = process.env.EMAIL_PASS;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

// Configuration du transporteur email (si les identifiants sont fournis)
let transporter = null;

if (EMAIL_USER && EMAIL_PASS) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false, // true pour 465, false pour 587
    auth: { user: EMAIL_USER, pass: EMAIL_PASS }
  });

  // Vérification de la connexion (non bloquante)
  const verifyConnection = async () => {
    try {
      await transporter.verify();
      console.log('✅ Serveur email prêt (SMTP configuré)');
    } catch (error) {
      console.error('❌ Erreur configuration email:', error);
      if (error && error.code === 'EAUTH') {
        console.error('   ➜ Vérifiez votre mot de passe d\'application (2FA requis pour Gmail).');
      }
      transporter = null; // Désactive l'envoi réel
    }
  };
  verifyConnection();
} else {
  console.warn('⚠️ Aucune configuration email trouvée. Les emails seront affichés dans la console.');
}

// ========== ENVOI DE FACTURE (inchangé) ==========
const sendInvoiceEmail = async (to, invoiceData, company, pdfBuffer) => {
  try {
    const invoice = invoiceData.invoice;
    const items = invoiceData.items || [];
    const client = invoiceData.client;
    
    console.log('📧 Envoi facture:', invoice?.invoice_number);
    console.log('📧 À:', to);
    
    if (!invoice) throw new Error('Données de facture invalides');
    
    const itemsHtml = items.map(item => {
      const price = parseFloat(item.price) || 0;
      const quantity = parseInt(item.quantity) || 0;
      const total = price * quantity;
      return `
        <tr>
          <td style="padding: 8px; border-bottom: 1px solid #e5e7eb;">${item.description || '-'}</td>
          <td style="padding: 8px; text-align: center;">${quantity}</td>
          <td style="padding: 8px; text-align: right;">${price.toFixed(2)} €</td>
          <td style="padding: 8px; text-align: right;">${total.toFixed(2)} €</td>
        </tr>
      `;
    }).join('');
    
    const itemsHtmlFinal = itemsHtml || '<tr><td colspan="4" style="padding: 8px; text-align: center;">Aucun article</td></tr>';
    const amount = parseFloat(invoice.amount) || 0;
    const invoiceDate = invoice.invoice_date ? new Date(invoice.invoice_date).toLocaleDateString('fr-FR') : 'N/A';
    const dueDate = invoice.due_date ? new Date(invoice.due_date).toLocaleDateString('fr-FR') : 'N/A';
    
    const mailOptions = {
      from: `"${company.name}" <${EMAIL_USER}>`,
      to: to,
      subject: `Facture ${invoice.invoice_number} - ${company.name}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head><meta charset="UTF-8"><title>Facture ${invoice.invoice_number}</title></head>
        <body style="font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px;">
          <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center;">
              <h1 style="color: white; margin: 0;">${company.name}</h1>
              <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0;">${company.email} | ${company.phone}</p>
            </div>
            <div style="padding: 30px;">
              <h2 style="color: #333;">Facture ${invoice.invoice_number}</h2>
              <p><strong>Date :</strong> ${invoiceDate}</p>
              <p><strong>Échéance :</strong> ${dueDate}</p>
              <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Client :</strong> ${client?.nom || ''} ${client?.prenom || ''}</p>
                <p><strong>Email :</strong> ${client?.email || ''}</p>
                <p><strong>Téléphone :</strong> ${client?.telephone || ''}</p>
              </div>
              <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                <thead><tr style="background: #f3f4f6;"><th style="padding: 10px; text-align: left;">Description</th><th>Qté</th><th>Prix</th><th>Total</th></tr></thead>
                <tbody>${itemsHtmlFinal}</tbody>
                <tfoot><tr style="border-top: 2px solid #e5e7eb;"><td colspan="3" style="padding: 10px; text-align: right;"><strong>Total TTC</strong></td><td style="padding: 10px; text-align: right;"><strong>${amount.toFixed(2)} €</strong></td></tr></tfoot>
              </table>
              ${invoice.notes ? `<div style="background: #fef9e3; padding: 15px; border-radius: 8px;"><strong>📝 Notes :</strong> ${invoice.notes}</div>` : ''}
              <hr>
              <p style="color: #6b7280; text-align: center;">Merci de votre confiance.<br>${company.name}</p>
            </div>
          </div>
        </body>
        </html>
      `,
      attachments: [{
        filename: `facture_${invoice.invoice_number}.pdf`,
        content: pdfBuffer,
        contentType: 'application/pdf'
      }]
    };

    if (!transporter) throw new Error('Email non configuré');
    await transporter.sendMail(mailOptions);
    console.log('✅ Email envoyé à', to);
    return true;
  } catch (error) {
    console.error('❌ Erreur envoi email:', error.message);
    throw error;
  }
};

// ========== ENVOI D'OTP (CODE À 6 CHIFFRES) ==========
const sendOtpEmail = async (to, otpCode) => {
  try {
    if (!transporter) {
      console.log(`📱 [DEV MODE - SANS SMTP] OTP envoyé à ${to}: ${otpCode}`);
      return true;
    }
    const mailOptions = {
      from: `"Mini ERP" <${EMAIL_USER}>`,
      to: to,
      subject: '🔐 Code de réinitialisation',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
          <h2 style="color: #333;">🔐 Code de réinitialisation</h2>
          <p>Bonjour,</p>
          <p>Votre code de réinitialisation est :</p>
          <div style="background: #f0f4f8; border-left: 4px solid #4F46E5; padding: 15px; margin: 20px 0; border-radius: 4px;">
            <p style="font-size: 32px; font-weight: bold; color: #4F46E5; margin: 0; text-align: center; letter-spacing: 2px;">${otpCode}</p>
          </div>
          <p><strong>⏱️ Ce code expire dans 10 minutes.</strong></p>
          <p>Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.</p>
          <hr>
          <p style="color: #6b7280; font-size: 12px;">Mini ERP - Système d'identification sécurisé</p>
        </div>
      `
    };
    await transporter.sendMail(mailOptions);
    console.log(`✅ Email OTP envoyé à ${to}`);
    return true;
  } catch (error) {
    console.error(`❌ Erreur envoi email OTP à ${to}:`, error.message);
    throw error;
  }
};

// ========== TEST SIMPLE ==========
const sendTestEmail = async (to) => {
  if (!transporter) {
    console.log(`[DEV MODE] Test email à ${to} (non envoyé car SMTP non configuré)`);
    return false;
  }
  try {
    const mailOptions = {
      from: `"Mini ERP Test" <${EMAIL_USER}>`,
      to: to,
      subject: 'Test - Mini ERP',
      html: '<h1>✅ Test réussi !</h1><p>Votre configuration email fonctionne.</p>'
    };
    await transporter.sendMail(mailOptions);
    console.log('✅ Email test envoyé à', to);
    return true;
  } catch (error) {
    console.error('❌ Erreur test:', error.message);
    return false;
  }
};

// ========== RÉINITIALISATION PAR LIEN LONG (FALLBACK) ==========
const sendResetEmail = async (to, token) => {
  const resetLink = `${FRONTEND_URL}/reset-password?token=${token}`;

  if (!transporter) {
    console.log(`\n🔗 [FALLBACK] Lien de réinitialisation pour ${to} :\n${resetLink}\n`);
    return true;
  }

  try {
    const mailOptions = {
      from: `"Mini ERP" <${EMAIL_USER}>`,
      to: to,
      subject: 'Réinitialisation de votre mot de passe',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
          <h2 style="color: #333;">🔐 Réinitialisation du mot de passe</h2>
          <p>Bonjour,</p>
          <p>Cliquez sur le lien ci-dessous :</p>
          <p style="margin: 20px 0;">
            <a href="${resetLink}" style="background-color: #4F46E5; color: white; padding: 10px 20px; text-decoration: none; border-radius: 8px;">Réinitialiser mon mot de passe</a>
          </p>
          <p>Ou copiez ce lien : <a href="${resetLink}">${resetLink}</a></p>
          <p><strong>⚠️ Lien valable 1 heure.</strong></p>
          <p>Si vous n'êtes pas à l'origine, ignorez cet email.</p>
          <hr>
          <p style="color: #6b7280; font-size: 12px;">Mini ERP</p>
        </div>
      `
    };
    await transporter.sendMail(mailOptions);
    console.log('📧 Email de réinitialisation envoyé à', to);
    return true;
  } catch (error) {
    console.error('❌ Erreur envoi email de réinitialisation:', error.message);
    console.log(`🔗 [FALLBACK] Lien : ${resetLink}`);
    throw error;
  }
};

// ========== ENVOI GÉNÉRIQUE (PAIEMENT + AUTRES) ==========
const sendEmail = async ({ to, subject, html, attachments = [] }) => {
  try {
    if (!transporter) {
      console.log(`📧 [DEV MODE] Email à ${to}:`);
      console.log(`   Subject: ${subject}`);
      console.log(`   (SMTP non configuré - non envoyé)`);
      return true;
    }
    const mailOptions = {
      from: `"Mini ERP" <${EMAIL_USER}>`,
      to,
      subject,
      html,
      ...(attachments.length > 0 ? { attachments } : {})
    };
    await transporter.sendMail(mailOptions);
    console.log(`✅ Email envoyé à ${to}`);
    return true;
  } catch (error) {
    console.error(`❌ Erreur envoi email:`, error.message);
    throw error;
  }
};

module.exports = { sendInvoiceEmail, sendTestEmail, sendResetEmail, sendOtpEmail, sendEmail };
