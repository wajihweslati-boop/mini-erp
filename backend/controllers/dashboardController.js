const Client = require('../models/clientModel');
const Company = require('../models/companyModel');
const Product = require('../models/productModel');
const Invoice = require('../models/invoiceModel');

exports.getStats = async (req, res) => {
  try {
    const [clients, companies, products, invoices] = await Promise.all([
      Client.getAll(),
      Company.getAll(),
      Product.getAll(),
      Invoice.getAll()
    ]);

    const invoiceStats = await Invoice.getStats();

    const stats = {
      clients: clients.length,
      companies: companies.length,
      products: products.length,
      invoices: invoices.length,
      paidInvoices: invoiceStats.paid,
      pendingInvoices: invoiceStats.pending,
      totalRevenue: invoiceStats.totalAmount
    };

    res.json({ success: true, data: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMonthlyInvoices = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        MONTH(invoice_date) as month,
        COUNT(*) as count,
        SUM(amount) as total
      FROM invoices 
      WHERE YEAR(invoice_date) = YEAR(CURDATE())
      GROUP BY MONTH(invoice_date)
      ORDER BY month
    `);
    
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};