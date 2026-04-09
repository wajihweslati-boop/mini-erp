const Subscription = require('../models/SubscriptionModel');
const db = require('../config/db');
const InvoiceModel = require('../models/invoiceModel');
const { notificationService } = require('../services/notificationService');

exports.getSubscriptions = async (req, res) => {
  try {
    const { companyId } = req.user;
    const [subscriptions] = await db.query(
      `SELECT s.*, c.nom as client_name, c.prenom as client_firstname, p.nom as product_name
       FROM subscriptions s
       JOIN clients c ON s.client_id = c.id
       LEFT JOIN products p ON s.product_id = p.id
       WHERE s.companyId = ?
       ORDER BY s.next_billing_date ASC`,
      [companyId]
    );
    res.json({ success: true, data: subscriptions });
  } catch (error) {
    console.error('Error fetching subscriptions:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const { companyId } = req.user;
    
    const subscription = await Subscription.getById(id, companyId);
    if (!subscription) {
      return res.status(404).json({ success: false, message: 'Subscription not found' });
    }
    
    res.json({ success: true, data: subscription });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createSubscription = async (req, res) => {
  try {
    const { client_id, product_id, name, description, amount, frequency, start_date, end_date } = req.body;
    const { id: userId, companyId } = req.user;

    // Validation
    if (!client_id || !name || !amount || !frequency || !start_date) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    if (!['weekly', 'monthly', 'quarterly', 'yearly'].includes(frequency)) {
      return res.status(400).json({ success: false, message: 'Invalid frequency' });
    }

    // Create subscription
    const subscription = await Subscription.create({
      client_id,
      product_id,
      name,
      description,
      amount,
      frequency,
      start_date,
      end_date,
      companyId,
      created_by: userId
    });

    // Create audit log
    await db.query(
      `INSERT INTO audit_logs (user_id, company_id, action, entity, entity_id, details)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, companyId, 'CREATE', 'subscription', subscription.id, JSON.stringify({
        client_id,
        name,
        amount,
        frequency
      })]
    );

    res.status(201).json({ success: true, data: subscription, message: 'Subscription created' });
  } catch (error) {
    console.error('Error creating subscription:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, amount, end_date } = req.body;
    const { companyId, id: userId } = req.user;

    const [result] = await db.query(
      `UPDATE subscriptions 
       SET name = ?, description = ?, amount = ?, end_date = ?, updated_at = NOW()
       WHERE id = ? AND companyId = ?`,
      [name, description, amount, end_date, id, companyId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Subscription not found' });
    }

    // Audit log
    await db.query(
      `INSERT INTO audit_logs (user_id, company_id, action, entity, entity_id, details)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, companyId, 'UPDATE', 'subscription', id, JSON.stringify({ name, amount })]
    );

    res.json({ success: true, message: 'Subscription updated' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.pauseSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const { companyId, id: userId } = req.user;

    const [result] = await db.query(
      `UPDATE subscriptions SET status = 'paused', updated_at = NOW() WHERE id = ? AND companyId = ?`,
      [id, companyId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Subscription not found' });
    }

    // Audit log
    await db.query(
      `INSERT INTO audit_logs (user_id, company_id, action, entity, entity_id, details)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, companyId, 'UPDATE', 'subscription', id, JSON.stringify({ status: 'paused' })]
    );

    res.json({ success: true, message: 'Subscription paused' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.resumeSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const { companyId, id: userId } = req.user;

    const [result] = await db.query(
      `UPDATE subscriptions SET status = 'active', updated_at = NOW() WHERE id = ? AND companyId = ?`,
      [id, companyId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Subscription not found' });
    }

    // Audit log
    await db.query(
      `INSERT INTO audit_logs (user_id, company_id, action, entity, entity_id, details)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, companyId, 'UPDATE', 'subscription', id, JSON.stringify({ status: 'active' })]
    );

    res.json({ success: true, message: 'Subscription resumed' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.cancelSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const { companyId, id: userId } = req.user;

    const [result] = await db.query(
      `UPDATE subscriptions SET status = 'cancelled', updated_at = NOW() WHERE id = ? AND companyId = ?`,
      [id, companyId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Subscription not found' });
    }

    // Audit log
    await db.query(
      `INSERT INTO audit_logs (user_id, company_id, action, entity, entity_id, details)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, companyId, 'DELETE', 'subscription', id, JSON.stringify({ status: 'cancelled' })]
    );

    res.json({ success: true, message: 'Subscription cancelled' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getSubscriptionInvoices = async (req, res) => {
  try {
    const { id } = req.params;
    const { companyId } = req.user;

    const [invoices] = await db.query(
      `SELECT i.*, si.billing_date
       FROM subscription_invoices si
       JOIN invoices i ON si.invoice_id = i.id
       WHERE si.subscription_id = ? AND i.companyId = ?
       ORDER BY si.billing_date DESC`,
      [id, companyId]
    );

    res.json({ success: true, data: invoices });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// This function is called by the cron job
exports.processRecurringBillings = async () => {
  try {
    console.log('🔄 Starting recurring billing process...');
    
    // Get all due subscriptions
    const dueSubscriptions = await Subscription.getDueSubscriptions();
    console.log(`Found ${dueSubscriptions.length} subscriptions due for billing`);

    for (const subscription of dueSubscriptions) {
      try {
        // Generate invoice from subscription
        const invoiceNumber = await generateSubscriptionInvoiceNumber(subscription.companyId);
        
        const [invoiceResult] = await db.query(
          `INSERT INTO invoices 
           (invoice_number, client_id, amount, subtotal, tva, status, invoice_date, due_date, companyId, createdBy)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
            subscription.created_by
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
            subscription.name,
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
        await Subscription.updateNextBillingDate(subscription.id, new Date().toISOString().split('T')[0], subscription.frequency);

        // Send notifications
        await notificationService.notifyRecurringInvoiceGenerated(
          subscription.companyId,
          subscription.client_id,
          invoiceNumber,
          subscription.amount
        );

        console.log(`✅ Invoice ${invoiceNumber} generated for subscription ${subscription.id}`);
      } catch (error) {
        console.error(`❌ Error processing subscription ${subscription.id}:`, error);
      }
    }

    console.log('✅ Recurring billing process completed');
  } catch (error) {
    console.error('❌ Error in processRecurringBillings:', error);
  }
};

// Helper function to generate subscription invoice number
async function generateSubscriptionInvoiceNumber(companyId) {
  const year = new Date().getFullYear();
  const [result] = await db.query(
    `SELECT COUNT(*) as count FROM invoices WHERE companyId = ? AND YEAR(invoice_date) = ?`,
    [companyId, year]
  );
  const count = result[0].count + 1;
  return `FACT-${year}-${String(count).padStart(4, '0')}`;
}

module.exports = exports;
