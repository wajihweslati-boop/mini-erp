import api from './api';
import * as XLSX from 'xlsx';

export const importService = {
  // Importer des clients depuis Excel
  importClients: async (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet);
        
        const results = { success: [], errors: [] };
        
        for (const row of rows) {
          try {
            const clientData = {
              nom: row.Nom || row.nom,
              prenom: row.Prénom || row.prenom,
              email: row.Email || row.email,
              telephone: row.Téléphone || row.telephone,
              rue: row.Rue || row.rue,
              ville: row.Ville || row.ville,
              codePostal: row['Code Postal'] || row.codePostal,
              pays: row.Pays || row.pays || 'France',
              societe: row.Société || row.societe
            };
            
            const response = await api.post('/clients', clientData);
            results.success.push(clientData);
          } catch (error) {
            results.errors.push({ data: row, error: error.response?.data?.message });
          }
        }
        
        resolve(results);
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  },

  // Importer des produits depuis Excel
  importProducts: async (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet);
        
        const results = { success: [], errors: [] };
        
        for (const row of rows) {
          try {
            const productData = {
              nom: row.Nom || row.nom,
              description: row.Description || row.description,
              prix: parseFloat(row.Prix || row.prix),
              tva: parseFloat(row.TVA || row.tva) || 20,
              stock: parseInt(row.Stock || row.stock) || 0,
              reference: row.Référence || row.reference
            };
            
            const response = await api.post('/products', productData);
            results.success.push(productData);
          } catch (error) {
            results.errors.push({ data: row, error: error.response?.data?.message });
          }
        }
        
        resolve(results);
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  },

  // Exporter les clients en Excel
  exportClientsToExcel: (clients) => {
    const data = clients.map(client => ({
      'Nom': client.nom,
      'Prénom': client.prenom,
      'Email': client.email,
      'Téléphone': client.telephone,
      'Adresse': `${client.rue}, ${client.ville} ${client.codePostal}`,
      'Ville': client.ville,
      'Pays': client.pays,
      'Société': client.societe || '-',
      'Statut': client.actif ? 'Actif' : 'Inactif'
    }));
    
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Clients');
    XLSX.writeFile(wb, `clients_${new Date().toISOString().slice(0,19)}.xlsx`);
  }
};