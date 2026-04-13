// ============================================
// backend/services/emailTemplates.js
// ============================================
// Templates d'emails en français avec lien paiement et QR code

/**
 * Template: Email initial avec lien paiement et QR
 */
function getInvoiceEmailTemplate(invoice, client, company, checkoutUrl, qrCodeBase64) {
  const invoiceDate = new Date(invoice.invoice_date).toLocaleDateString('fr-FR');
  const dueDate = new Date(invoice.due_date).toLocaleDateString('fr-FR');
  
  return {
    subject: `📄 Facture ${invoice.invoice_number} - Paiement en ligne`,
    html: `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f5f5f5; }
    .container { max-width: 600px; margin: 0 auto; background: white; padding: 0; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px 20px; text-align: center; }
    .header h1 { font-size: 32px; margin-bottom: 10px; }
    .content { padding: 40px 20px; }
    .section { margin-bottom: 30px; }
    .section-title { font-size: 18px; font-weight: 600; color: #333; margin-bottom: 15px; border-bottom: 2px solid #667eea; padding-bottom: 10px; }
    .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
    .detail-item { background: #f9f9f9; padding: 15px; border-radius: 8px; }
    .detail-label { font-size: 12px; color: #999; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 5px; }
    .detail-value { font-size: 16px; font-weight: 600; color: #333; }
    .button { display: inline-block; background: #667eea; color: white; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 600; font-size: 16px; text-align: center; margin: 20px 0; }
    .button:hover { background: #5568d3; }
    .qr-section { text-align: center; margin: 30px 0; }
    .qr-code { max-width: 200px; height: auto; display: inline-block; border: 2px solid #eee; padding: 10px; border-radius: 8px; }
    .fallback-link { background: #f0f0f0; padding: 15px; border-radius: 6px; word-break: break-all; font-size: 12px; color: #666; text-align: center; margin: 15px 0; }
    .footer { background: #f9f9f9; padding: 20px; text-align: center; font-size: 12px; color: #999; border-top: 1px solid #eee; }
    .amount-highlight { font-size: 28px; color: #667eea; font-weight: 700; }
    .security-badge { display: inline-block; background: #e8f5e9; color: #2e7d32; padding: 8px 12px; border-radius: 4px; font-size: 12px; margin: 5px; }
  </style>
</head>
<body>
  <div class="container">
    <!-- Header -->
    <div class="header">
      <h1>💳 Paiement de Facture</h1>
      <p>Facture ${invoice.invoice_number}</p>
    </div>

    <!-- Content -->
    <div class="content">
      <!-- Greeting -->
      <p style="margin-bottom: 20px;">
        Bonjour <strong>${client.prenom} ${client.nom}</strong>,
      </p>
      <p style="color: #666; margin-bottom: 30px;">
        Veuillez trouver ci-dessous les détails de votre facture. Vous pouvez payer en ligne de manière sécurisée via le bouton ci-dessous.
      </p>

      <!-- Invoice Details Section -->
      <div class="section">
        <h2 class="section-title">📋 Détails de la Facture</h2>
        <div class="details-grid">
          <div class="detail-item">
            <div class="detail-label">Numéro</div>
            <div class="detail-value">${invoice.invoice_number}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Date d'émission</div>
            <div class="detail-value">${invoiceDate}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Date d'échéance</div>
            <div class="detail-value">${dueDate}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Entreprise</div>
            <div class="detail-value">${company.name}</div>
          </div>
        </div>
      </div>

      <!-- Amount Section -->
      <div class="section">
        <h2 class="section-title">💰 Montant à Payer</h2>
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 8px; text-align: center;">
          <div style="font-size: 18px; margin-bottom: 10px; opacity: 0.9;">Montant TTC</div>
          <div style="font-size: 42px; font-weight: 700;">${invoice.amount.toFixed(2)} €</div>
        </div>
      </div>

      <!-- Payment Button Section -->
      <div class="section">
        <h2 class="section-title">🔐 Payer en Ligne</h2>
        <p style="text-align: center; color: #666; margin-bottom: 20px;">
          Cliquez sur le bouton ci-dessous pour être redirigé vers une page de paiement sécurisée.
        </p>
        <div style="text-align: center;">
          <a href="${checkoutUrl}" class="button">💳 Payer ma Facture</a>
        </div>
        <p style="text-align: center; font-size: 12px; color: #999; margin-top: 10px;">
          Vous serez redirigé vers notre partenaire de paiement Stripe - 100% sécurisé
        </p>
      </div>

      <!-- QR Code Section -->
      <div class="qr-section">
        <h3 class="section-title">📱 Paiement Mobile</h3>
        <p style="color: #666; margin-bottom: 15px; font-size: 14px;">
          Scannez le code QR ci-dessous avec votre téléphone pour payer directement
        </p>
        <img src="${qrCodeBase64}" alt="QR Code Paiement" class="qr-code">
      </div>

      <!-- Fallback Link Section -->
      <div class="section">
        <h3 class="section-title">🔗 Lien Direct</h3>
        <p style="color: #666; margin-bottom: 10px; font-size: 14px;">
          Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur:
        </p>
        <div class="fallback-link">
          ${checkoutUrl}
        </div>
      </div>

      <!-- Security Section -->
      <div class="section" style="background: #f0f8ff; padding: 20px; border-radius: 8px; border-left: 4px solid #667eea;">
        <h3 style="color: #333; margin-bottom: 10px;">🛡️ Sécurité</h3>
        <p style="color: #666; font-size: 14px; margin-bottom: 10px;">
          Vos données bancaires sont traitées de manière totalement sécurisée par notre partenaire Stripe.
        </p>
        <div>
          <span class="security-badge">✓ Chiffrage SSL 256-bit</span>
          <span class="security-badge">✓ Conforme PCI DSS</span>
        </div>
      </div>

      <!-- Company Info Section -->
      <div class="section" style="background: #f9f9f9; padding: 20px; border-radius: 8px;">
        <h3 style="color: #333; margin-bottom: 10px;">📞 Besoin d'Aide?</h3>
        <p style="color: #666; font-size: 14px;">
          <strong>Entreprise:</strong> ${company.name}<br>
          <strong>Email:</strong> <a href="mailto:${company.email}" style="color: #667eea; text-decoration: none;">${company.email}</a><br>
          <strong>Téléphone:</strong> ${company.phone}
        </p>
      </div>
    </div>

    <!-- Footer -->
    <div class="footer">
      <p>
        Cet email a été envoyé automatiquement. Merci de ne pas y répondre directement.
      </p>
      <p style="margin-top: 10px;">
        © ${new Date().getFullYear()} ${company.name}. Tous droits réservés.
      </p>
    </div>
  </div>
</body>
</html>
    `
  };
}

/**
 * Template: Email de rappel (facture en retard)
 */
function getReminderEmailTemplate(invoice, client, company, checkoutUrl, qrCodeBase64, daysOverdue) {
  const invoiceDate = new Date(invoice.invoice_date).toLocaleDateString('fr-FR');
  const dueDate = new Date(invoice.due_date).toLocaleDateString('fr-FR');
  
  return {
    subject: `⏰ RAPPEL: Facture ${invoice.invoice_number} en retard - ${daysOverdue} jours`,
    html: `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f5f5f5; }
    .container { max-width: 600px; margin: 0 auto; background: white; padding: 0; }
    .header { background: linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%); color: white; padding: 40px 20px; text-align: center; }
    .header h1 { font-size: 32px; margin-bottom: 10px; }
    .content { padding: 40px 20px; }
    .section { margin-bottom: 30px; }
    .section-title { font-size: 18px; font-weight: 600; color: #333; margin-bottom: 15px; border-bottom: 2px solid #ff6b6b; padding-bottom: 10px; }
    .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
    .detail-item { background: #f9f9f9; padding: 15px; border-radius: 8px; }
    .detail-label { font-size: 12px; color: #999; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 5px; }
    .detail-value { font-size: 16px; font-weight: 600; color: #333; }
    .button { display: inline-block; background: #ff6b6b; color: white; padding: 14px 32px; border-radius: 6px; text-decoration: none; font-weight: 600; font-size: 16px; text-align: center; margin: 20px 0; }
    .button:hover { background: #ee5a52; }
    .alert-box { background: #fff3cd; border-left: 4px solid #ffc107; padding: 20px; border-radius: 6px; margin-bottom: 20px; }
    .alert-box p { color: #856404; font-size: 15px; margin-bottom: 10px; }
    .alert-box strong { color: #721c24; }
    .qr-section { text-align: center; margin: 30px 0; }
    .qr-code { max-width: 150px; height: auto; display: inline-block; border: 2px solid #eee; padding: 10px; border-radius: 8px; }
    .footer { background: #f9f9f9; padding: 20px; text-align: center; font-size: 12px; color: #999; border-top: 1px solid #eee; }
  </style>
</head>
<body>
  <div class="container">
    <!-- Header avec alerte -->
    <div class="header">
      <h1>⏰ Rappel Paiement</h1>
      <p>Facture en retard depuis ${daysOverdue} jours</p>
    </div>

    <!-- Content -->
    <div class="content">
      <!-- Alert Box -->
      <div class="alert-box">
        <p>
          <strong>⚠️ Action Requise!</strong><br>
          Votre facture <strong>${invoice.invoice_number}</strong> n'a pas encore été payée. 
          Elle est maintenant en retard depuis <strong>${daysOverdue} jours</strong>.
        </p>
      </div>

      <!-- Greeting -->
      <p style="margin-bottom: 20px; color: #333;">
        Bonjour <strong>${client.prenom} ${client.nom}</strong>,
      </p>

      <!-- Invoice Details -->
      <div class="section">
        <h2 class="section-title">📋 Détails de la Facture</h2>
        <div class="details-grid">
          <div class="detail-item">
            <div class="detail-label">Numéro</div>
            <div class="detail-value">${invoice.invoice_number}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Montant</div>
            <div class="detail-value" style="color: #ff6b6b;">${invoice.amount.toFixed(2)} €</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Date d'échéance</div>
            <div class="detail-value">${dueDate}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">En retard depuis</div>
            <div class="detail-value" style="color: #ff6b6b;">${daysOverdue} jours</div>
          </div>
        </div>
      </div>

      <!-- Call to Action -->
      <div class="section" style="text-align: center;">
        <p style="color: #666; margin-bottom: 20px; font-size: 16px;">
          Veuillez procéder au paiement dès que possible pour éviter des frais supplémentaires.
        </p>
        <a href="${checkoutUrl}" class="button">💳 Payer Maintenant</a>
      </div>

      <!-- QR Code -->
      <div class="qr-section">
        <h3 class="section-title">📱 Paiement Mobile</h3>
        <img src="${qrCodeBase64}" alt="QR Code Paiement" class="qr-code">
      </div>

      <!-- Help Section -->
      <div class="section" style="background: #f0f8ff; padding: 15px; border-radius: 6px;">
        <p style="color: #666; font-size: 14px;">
          <strong>📞 Questions?</strong> Contactez-nous à <a href="mailto:${company.email}" style="color: #ff6b6b; text-decoration: none;">${company.email}</a>
        </p>
      </div>
    </div>

    <!-- Footer -->
    <div class="footer">
      <p>
        Cet email a été envoyé automatiquement le ${new Date().toLocaleDateString('fr-FR')}.
      </p>
    </div>
  </div>
</body>
</html>
    `
  };
}

/**
 * Template: Email de confirmation paiement réussi
 */
function getPaymentConfirmationTemplate(invoice, client, company) {
  const invoiceDate = new Date(invoice.invoice_date).toLocaleDateString('fr-FR');
  const paidDate = new Date(invoice.paid_at).toLocaleDateString('fr-FR');
  
  return {
    subject: `✅ Facture ${invoice.invoice_number} - Paiement Confirmé`,
    html: `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f5f5f5; }
    .container { max-width: 600px; margin: 0 auto; background: white; padding: 0; }
    .header { background: linear-gradient(135deg, #2ecc71 0%, #27ae60 100%); color: white; padding: 40px 20px; text-align: center; }
    .header h1 { font-size: 32px; margin-bottom: 10px; }
    .content { padding: 40px 20px; }
    .success-box { background: #d4edda; border-left: 4px solid #28a745; padding: 20px; border-radius: 6px; margin-bottom: 20px; text-align: center; }
    .success-box h2 { color: #155724; font-size: 24px; margin-bottom: 5px; }
    .success-box p { color: #155724; font-size: 16px; }
    .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
    .detail-item { background: #f9f9f9; padding: 15px; border-radius: 8px; }
    .detail-label { font-size: 12px; color: #999; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 5px; }
    .detail-value { font-size: 16px; font-weight: 600; color: #333; }
    .footer { background: #f9f9f9; padding: 20px; text-align: center; font-size: 12px; color: #999; border-top: 1px solid #eee; }
  </style>
</head>
<body>
  <div class="container">
    <!-- Header -->
    <div class="header">
      <h1>✅ Paiement Confirmé</h1>
      <p>Merci pour votre paiement</p>
    </div>

    <!-- Content -->
    <div class="content">
      <!-- Success Box -->
      <div class="success-box">
        <h2>✓ Paiement Reçu!</h2>
        <p>Votre facture a été marquée comme payée</p>
      </div>

      <!-- Greeting -->
      <p style="margin-bottom: 20px; color: #333;">
        Bonjour <strong>${client.prenom} ${client.nom}</strong>,
      </p>
      <p style="color: #666; margin-bottom: 30px;">
        Nous confirmons la réception de votre paiement. Veuillez trouver ci-dessous les détails de la transaction.
      </p>

      <!-- Details -->
      <div style="margin-bottom: 30px;">
        <h3 style="color: #333; margin-bottom: 15px; font-size: 16px;">📋 Détails Facture</h3>
        <div class="details-grid">
          <div class="detail-item">
            <div class="detail-label">Numéro de Facture</div>
            <div class="detail-value">${invoice.invoice_number}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Date d'Émission</div>
            <div class="detail-value">${invoiceDate}</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Montant Payé</div>
            <div class="detail-value" style="color: #28a745; font-size: 18px;">${invoice.amount.toFixed(2)} €</div>
          </div>
          <div class="detail-item">
            <div class="detail-label">Date de Paiement</div>
            <div class="detail-value">${paidDate}</div>
          </div>
        </div>
      </div>

      <!-- Next Steps -->
      <div style="background: #f0f8ff; padding: 20px; border-radius: 6px; margin-bottom: 20px;">
        <h3 style="color: #333; margin-bottom: 10px;">📄 Facture Acquittée</h3>
        <p style="color: #666; font-size: 14px;">
          Votre facture acquittée est en pièce jointe à cet email pour vos dossiers.
        </p>
      </div>

      <!-- Thank You -->
      <div style="background: linear-gradient(135deg, #e8f5e9 0%, #f0fdf4 100%); padding: 20px; border-radius: 6px; text-align: center;">
        <p style="color: #27ae60; font-size: 16px; font-weight: 600;">
          Merci pour votre confiance! 🙏
        </p>
      </div>
    </div>

    <!-- Footer -->
    <div class="footer">
      <p>
        © ${new Date().getFullYear()} ${company.name}. Tous droits réservés.
      </p>
    </div>
  </div>
</body>
</html>
    `
  };
}

module.exports = {
  getInvoiceEmailTemplate,
  getReminderEmailTemplate,
  getPaymentConfirmationTemplate
};
