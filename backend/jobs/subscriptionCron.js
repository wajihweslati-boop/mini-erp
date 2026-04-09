const cron = require('node-cron');
const db = require('../config/db');

// Calculate next billing date based on frequency
function calculateNextBillingDate(currentDate, frequency) {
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
}

// Get all subscriptions due for billing
async function getDueSubscriptions() {
  const today = new Date().toISOString().split('T')[0];
  const [rows] = await db.query(
    `SELECT s.*, c.nom as client_name, c.prenom as client_firstname, c.email as client_email,
            p.nom as product_name, u.email as creator_email
     FROM subscriptions s
     JOIN clients c ON s.client_id = c.id
     LEFT JOIN products p ON s.product_id = p.id
     LEFT JOIN users u ON s.created_by = u.id
     WHERE s.status = 'active' 
       AND s.next_billing_date <= ?
       AND (s.end_date IS NULL OR s.end_date >= ?)`,
    [today, today]
  );
  return rows;
}

// Generate invoice number
async function generateSubscriptionInvoiceNumber(companyId) {
  const year = new Date().getFullYear();
  const [result] = await db.query(
    `SELECT COUNT(*) as count FROM invoices WHERE companyId = ? AND YEAR(invoice_date) = ?`,
    [companyId, year]
  );
  const count = result[0].count + 1;
  return `FACT-${year}-${String(count).padStart(4, '0')}`;
}

// Main processing function
async function processRecurringBillings() {
  try {
    console.log('🔄 [' + new Date().toISOString() + '] Starting recurring billing process...');
    
    const dueSubscriptions = await getDueSubscriptions();
    console.log(`📊 Found ${dueSubscriptions.length} subscription(s) due for billing`);

    if (dueSubscriptions.length === 0) {
      console.log('✨ No subscriptions due for billing at this time');
      return;
    }

    for (const subscription of dueSubscriptions) {
      try {
        // Generate invoice number
        const invoiceNumber = await generateSubscriptionInvoiceNumber(subscription.companyId);
        
        // Create invoice
        const [invoiceResult] = await db.query(
          `INSERT INTO invoices 
           (invoice_number, client_id, amount, subtotal, tva, status, invoice_date, due_date, companyId, createdBy, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            invoiceNumber,
            subscription.client_id,
            subscription.amount,
            subscription.amount / 1.19,
            (subscription.amount / 1.19) * 0.19,
            'pending',
            new Date().toISOString().split('T')[0],
            new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            subscription.companyId,
            subscription.created_by,
            `Auto-generated from subscription: ${subscription.name}`
          ]
        );

        const invoiceId = invoiceResult.insertId;

        // Add invoice item
        await db.query(
          `INSERT INTO invoice_items 
           (invoice_id, product_id, description, quantity, price, tva, total, companyId)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            invoiceId,
            subscription.product_id,
            subscription.name + (subscription.description ? ': ' + subscription.description : ''),
            1,
            subscription.amount,
            19,
            subscription.amount,
            subscription.companyId
          ]
        );

        // Link subscription to invoice
        await db.query(
          `INSERT INTO subscription_invoices (subscription_id, invoice_id, billing_date)
           VALUES (?, ?, ?)`,
          [subscription.id, invoiceId, new Date().toISOString().split('T')[0]]
        );

        // Update next billing date
        const nextDate = calculateNextBillingDate(new Date().toISOString().split('T')[0], subscription.frequency);
        await db.query(
          'UPDATE subscriptions SET next_billing_date = ?, last_billing_date = ?, updated_at = NOW() WHERE id = ?',
          [nextDate, new Date().toISOString().split('T')[0], subscription.id]
        );

        // Log to audit
        await db.query(
          `INSERT INTO audit_logs (user_id, company_id, action, entity, entity_id, details)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            subscription.created_by,
            subscription.companyId,
            'CREATE',
            'invoice',
            invoiceId,
            JSON.stringify({
              from_subscription: subscription.id,
              subscription_name: subscription.name,
              auto_generated: true
            })
          ]
        );

        console.log(`✅ Invoice ${invoiceNumber} generated for subscription "${subscription.name}" (Client: ${subscription.client_name} ${subscription.client_firstname})`);
      } catch (error) {
        console.error(`❌ Error processing subscription ${subscription.id} (${subscription.name}):`, error.message);
      }
    }

    console.log('✅ Recurring billing process completed at ' + new Date().toISOString());
  } catch (error) {
    console.error('❌ Fatal error in processRecurringBillings:', error);
  }
}

// Schedule the cron job
// Run daily at 2:00 AM
function startSubscriptionCron() {
  console.log('⏰ Scheduling recurring billing job to run daily at 02:00 AM');
  
  cron.schedule('0 2 * * *', processRecurringBillings);

  // For testing: run every 5 minutes
  // cron.schedule('*/5 * * * *', processRecurringBillings);

  // Also run once on server startup to catch any missed billings
  console.log('🚀 Running recurring billing check on server startup...');
  processRecurringBillings();
}

module.exports = {
  startSubscriptionCron,
  processRecurringBillings
};
