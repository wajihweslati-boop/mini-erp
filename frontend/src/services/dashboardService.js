// frontend/src/services/dashboardService.js
import api from './api';

// Export des fonctions individuellement
export const getStats = async () => {
  try {
    const [clients, companies, products, invoices] = await Promise.all([
      api.get('/clients'),
      api.get('/companies'),
      api.get('/products'),
      api.get('/invoices')
    ]);

    const totalClients = clients.data.data.length;
    const totalCompanies = companies.data.data.length;
    const totalProducts = products.data.data.length;
    const totalInvoices = invoices.data.data.length;
    
    const paidInvoices = invoices.data.data.filter(inv => inv.status === 'Paid');
    const totalRevenue = paidInvoices.reduce((sum, inv) => sum + inv.amount, 0);
    const pendingInvoices = invoices.data.data.filter(inv => inv.status === 'Pending').length;

    return {
      success: true,
      data: {
        clients: totalClients,
        companies: totalCompanies,
        products: totalProducts,
        invoices: totalInvoices,
        paidInvoices: paidInvoices.length,
        pendingInvoices,
        totalRevenue
      }
    };
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

export const getMonthlyStats = async () => {
  try {
    const response = await api.get('/invoices');
    const invoices = response.data.data;

    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 
                    'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'];
    
    const monthlyCount = Array(12).fill(0);
    const monthlyRevenue = Array(12).fill(0);

    invoices.forEach(invoice => {
      const month = new Date(invoice.invoice_date).getMonth();
      monthlyCount[month]++;
      monthlyRevenue[month] += invoice.amount;
    });

    return {
      success: true,
      data: {
        labels: months,
        counts: monthlyCount,
        revenues: monthlyRevenue
      }
    };
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

export const getRecentActivities = async () => {
  try {
    const [clients, invoices] = await Promise.all([
      api.get('/clients'),
      api.get('/invoices')
    ]);

    const activities = [];

    clients.data.data.slice(0, 3).forEach(client => {
      activities.push({
        id: `client-${client.id}`,
        type: 'client',
        text: `Nouveau client: ${client.nom} ${client.prenom}`,
        time: new Date(client.createdAt).toLocaleDateString('fr-FR'),
        icon: '👤'
      });
    });

    invoices.data.data.slice(0, 3).forEach(invoice => {
      let statusIcon = '💰';
      if (invoice.status === 'Paid') statusIcon = '✅';
      if (invoice.status === 'Pending') statusIcon = '⏳';
      if (invoice.status === 'Cancelled') statusIcon = '❌';

      activities.push({
        id: `invoice-${invoice.id}`,
        type: 'invoice',
        text: `Facture ${invoice.invoice_number} - ${invoice.status}`,
        time: new Date(invoice.createdAt).toLocaleDateString('fr-FR'),
        icon: statusIcon
      });
    });

    activities.sort((a, b) => new Date(b.time) - new Date(a.time));

    return {
      success: true,
      data: activities.slice(0, 5)
    };
  } catch (error) {
    throw error.response?.data || error.message;
  }
};

export const getDashboardData = async () => {
  try {
    const [stats, monthly, activities] = await Promise.all([
      getStats(),
      getMonthlyStats(),
      getRecentActivities()
    ]);

    return {
      success: true,
      data: {
        stats: stats.data,
        monthly: monthly.data,
        activities: activities.data
      }
    };
  } catch (error) {
    throw error.response?.data || error.message;
  }
};