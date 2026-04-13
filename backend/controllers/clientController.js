const Client = require('../models/clientModel');
const db = require('../config/db');
const { publishFromRequest } = require('../events/publishers');
const { DOMAIN_EVENTS } = require('../events/eventTypes');

// GET tous les clients (accessible à tous)
exports.getClients = async (req, res) => {
  try {
    const clients = await Client.getAll(req.user.companyId);
    res.json({ success: true, data: clients });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET un client (accessible à tous)
exports.getClient = async (req, res) => {
  try {
    const client = await Client.getById(req.params.id, req.user.companyId);
    if (!client) {
      return res.status(404).json({ success: false, message: 'Client non trouvé' });
    }
    res.json({ success: true, data: client });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST créer un client (admin/manager seulement)
exports.createClient = async (req, res) => {
  try {
    const client = await Client.create(req.body, req.user.companyId);

    try {
      await publishFromRequest(req, DOMAIN_EVENTS.CLIENT_CREE, {
        companyId: req.user.companyId,
        clientId: client.id,
        clientName: `${client.nom || ''} ${client.prenom || ''}`.trim(),
        clientEmail: client.email || null,
        entityType: 'client'
      });
    } catch (eventError) {
      console.warn('⚠️ Event client_cree non publié:', eventError.message);
    }

    res.status(201).json({ 
      success: true, 
      data: client, 
      message: 'Client créé avec succès' 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// PUT modifier un client (admin/manager seulement)
exports.updateClient = async (req, res) => {
  try {
    const client = await Client.getById(req.params.id, req.user.companyId);
    if (!client) {
      return res.status(404).json({ success: false, message: 'Client non trouvé' });
    }

    await Client.update(req.params.id, req.body, req.user.companyId);

    const updatedClient = await Client.getById(req.params.id, req.user.companyId);

    try {
      await publishFromRequest(req, DOMAIN_EVENTS.CLIENT_MODIFIE, {
        companyId: req.user.companyId,
        clientId: Number(req.params.id),
        clientName: `${updatedClient?.nom || client.nom || ''} ${updatedClient?.prenom || client.prenom || ''}`.trim(),
        clientEmail: updatedClient?.email || client.email || null,
        entityType: 'client'
      });
    } catch (eventError) {
      console.warn('⚠️ Event client_modifie non publié:', eventError.message);
    }

    res.json({ success: true, message: 'Client modifié avec succès' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE supprimer un client (admin seulement)
exports.deleteClient = async (req, res) => {
  try {
    const client = await Client.getById(req.params.id, req.user.companyId);
    if (!client) {
      return res.status(404).json({ success: false, message: 'Client non trouvé' });
    }

    await Client.delete(req.params.id, req.user.companyId);

    try {
      await publishFromRequest(req, DOMAIN_EVENTS.CLIENT_SUPPRIME, {
        companyId: req.user.companyId,
        clientId: Number(req.params.id),
        clientName: `${client.nom || ''} ${client.prenom || ''}`.trim(),
        clientEmail: client.email || null,
        entityType: 'client'
      });
    } catch (eventError) {
      console.warn('⚠️ Event client_supprime non publié:', eventError.message);
    }

    res.json({ success: true, message: 'Client supprimé avec succès' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
// ========== IMPORT CLIENTS DEPUIS EXCEL ==========
exports.importClients = async (req, res) => {
  try {
    const { clients } = req.body; // Tableau d'objets client

    if (!clients || !Array.isArray(clients) || clients.length === 0) {
      return res.status(400).json({ 
        success: false, 
        message: 'Aucune donnée valide à importer' 
      });
    }

    const results = { success: [], errors: [] };

    for (const clientData of clients) {
      try {
        // Validation des champs obligatoires
        if (!clientData.nom || !clientData.prenom || !clientData.email || !clientData.telephone) {
          results.errors.push({ 
            data: clientData, 
            error: 'Champs obligatoires manquants (nom, prénom, email, téléphone)' 
          });
          continue;
        }

        // Vérifier si l'email existe déjà
        const [existing] = await db.query(
          'SELECT id FROM clients WHERE email = ? AND companyId = ?',
          [clientData.email, req.user.companyId]
        );
        if (existing.length > 0) {
          results.errors.push({ 
            data: clientData, 
            error: 'Email déjà utilisé' 
          });
          continue;
        }

        // Insérer le client
        const [result] = await db.query(
          `INSERT INTO clients 
           (nom, prenom, email, telephone, rue, ville, codePostal, pays, societe, actif, companyId) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            clientData.nom,
            clientData.prenom,
            clientData.email,
            clientData.telephone,
            clientData.rue || '',
            clientData.ville || '',
            clientData.codePostal || '',
            clientData.pays || 'France',
            clientData.societe || null,
            clientData.actif !== undefined ? clientData.actif : true,
            req.user.companyId
          ]
        );

        results.success.push({ id: result.insertId, ...clientData });
      } catch (err) {
        results.errors.push({ data: clientData, error: err.message });
      }
    }

    res.status(200).json({
      success: true,
      message: `${results.success.length} clients importés, ${results.errors.length} erreurs`,
      data: results
    });
  } catch (error) {
    console.error('❌ Erreur importClients:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};