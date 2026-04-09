// backend/scripts/generateRecurringInvoices.js
const db = require('../config/db');
const Invoice = require('../models/InvoiceModel');
const InvoiceItem = require('../models/InvoiceItemModel');

// Calculer la prochaine date de facturation
const calculateNextBillingDate = (currentDate, frequency) => {
  const date = new Date(currentDate);
  switch (frequency) {
    case 'weekly':
      date.setDate(date.getDate() + 7);
      break;
    case 'monthly':
      date.setMonth(date.getMonth() + 1);
      break;
    case 'quarterly':
      date.setMonth(date.getMonth() + 3);
      break;
    case 'yearly':
      date.setFullYear(date.getFullYear() + 1);
      break;
    default:
      date.setMonth(date.getMonth() + 1);
  }
  return date.toISOString().split('T')[0];
};

// Générer un numéro de facture unique
const generateInvoiceNumber = async (companyId) => {
  const year = new Date().getFullYear();
  const [rows] = await db.query(
    'SELECT COUNT(*) as count FROM invoices WHERE companyId = ? AND YEAR(createdAt) = ?',
    [companyId, year]
  );
  const count = rows[0].count + 1;
  return `FACT-${year}-${count.toString().padStart(4, '0')}`;
};

// Envoyer l'email (à adapter avec votre service email)
const sendInvoiceEmail = async (email, invoice, subscription) => {
  console.log(`📧 Email envoyé à ${email} pour la facture ${invoice.invoice_number}`);
  // Implémentez votre logique d'envoi d'email ici
  // await emailService.sendInvoiceEmail(email, invoice, subscription);
};

// Générer les factures pour les abonnements à échéance
const generateRecurringInvoices = async () => {
  console.log('🔄 Début de la génération des factures récurrentes...');
  const today = new Date().toISOString().split('T')[0];
  
  try {
    // Récupérer les abonnements actifs dont la date d'échéance est aujourd'hui ou avant
    const [subscriptions] = await db.query(
      `SELECT s.*, c.nom, c.prenom, c.email, c.companyId,
              p.nom as product_name
       FROM subscriptions s
       JOIN clients c ON s.client_id = c.id
       JOIN products p ON s.product_id = p.id
       WHERE s.status = 'active' 
         AND s.next_billing_date <= ?
         AND (s.end_date IS NULL OR s.end_date >= ?)`,
      [today, today]
    );
    
    console.log(`📋 ${subscriptions.length} abonnement(s) à facturer`);
    
    for (const sub of subscriptions) {
      try {
        // Générer un numéro de facture unique
        const invoiceNumber = await generateInvoiceNumber(sub.companyId);
        
        // Créer la facture
        const [result] = await db.query(
          `INSERT INTO invoices 
           (invoice_number, client_id, amount, subtotal, tva, discount, status, 
            invoice_date, due_date, notes, companyId, createdBy) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            invoiceNumber,
            sub.client_id,
            sub.amount,
            sub.amount,
            0,
            0,
            'pending',
            new Date(),
            new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            `Facture récurrente - ${sub.name} (${sub.frequency})`,
            sub.companyId,
            1 // Système
          ]
        );
        
        const invoiceId = result.insertId;
        
        // Créer la ligne de facture
        const periodStart = sub.last_billing_date || sub.start_date;
        const periodEnd = sub.next_billing_date;
        
        await db.query(
          `INSERT INTO invoice_items 
           (invoice_id, description, quantity, price, total, companyId) 
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            invoiceId,
            `${sub.name} - Période du ${new Date(periodStart).toLocaleDateString('fr-FR')} au ${new Date(periodEnd).toLocaleDateString('fr-FR')}`,
            1,
            sub.amount,
            sub.amount,
            sub.companyId
          ]
        );
        
        // Enregistrer dans l'historique
        await db.query(
          `INSERT INTO subscription_invoices 
           (subscription_id, invoice_id, billing_period_start, billing_period_end) 
           VALUES (?, ?, ?, ?)`,
          [sub.id, invoiceId, periodStart, periodEnd]
        );
        
        // Mettre à jour la prochaine date de facturation
        const nextDate = calculateNextBillingDate(periodEnd, sub.frequency);
        await db.query(
          `UPDATE subscriptions 
           SET next_billing_date = ?, last_billing_date = ? 
           WHERE id = ?`,
          [nextDate, periodEnd, sub.id]
        );
        
        // Envoyer la facture par email
        await sendInvoiceEmail(sub.email, { invoice_number: invoiceNumber, amount: sub.amount }, sub);
        
        console.log(`✅ Facture ${invoiceNumber} générée pour ${sub.nom} ${sub.prenom}`);
        
      } catch (error) {
        console.error(`❌ Erreur pour l'abonnement ${sub.id}:`, error.message);
      }
    }
    
    console.log('🏁 Fin de la génération des factures récurrentes');
    
  } catch (error) {
    console.error('❌ Erreur globale:', error.message);
  }
};

// Exécution directe (pour test)
if (require.main === module) {
  generateRecurringInvoices();
}

module.exports = generateRecurringInvoices;