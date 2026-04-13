const PDFDocument = require('pdfkit');
const Avoir = require('../models/avoirModel');
const {
  getAvoirWithItems,
  getEligibleInvoices,
  getInvoiceItemsPreview,
  createAvoir,
  updateAvoirStatus
} = require('../services/avoirService');
const { publishFromRequest } = require('../events/publishers');
const { DOMAIN_EVENTS } = require('../events/eventTypes');

function buildEventPayload(avoir) {
  return {
    companyId: avoir.companyId,
    avoirId: avoir.id,
    invoiceId: avoir.facture_liee,
    invoiceNumber: avoir.invoice_number,
    clientId: avoir.client_id,
    clientName: `${avoir.nom || ''} ${avoir.prenom || ''}`.trim(),
    amount: Number(avoir.montant_ttc || 0),
    motif: avoir.motif,
    modeReglement: avoir.mode_reglement,
    status: avoir.statut,
    entityType: 'avoir',
    items: Array.isArray(avoir.items)
      ? avoir.items.map((item) => ({
          invoice_item_id: item.invoice_item_id,
          product_id: item.product_id,
          description: item.description,
          quantity: Number(item.quantity || 0)
        }))
      : []
  };
}

function parseStatusEvent(statut) {
  switch (statut) {
    case 'approuve':
      return DOMAIN_EVENTS.AVOIR_APPROUVE;
    case 'rembourse':
      return DOMAIN_EVENTS.AVOIR_REMBOURSE;
    case 'deduit':
      return DOMAIN_EVENTS.AVOIR_DEDUIT;
    case 'annule':
      return DOMAIN_EVENTS.AVOIR_ANNULE;
    default:
      return null;
  }
}

async function generateAvoirPdfBuffer(avoir) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc
      .fillColor('#1A365D')
      .fontSize(24)
      .text('AVOIR', 50, 40);

    doc
      .fillColor('black')
      .fontSize(11)
      .text(`Avoir #${avoir.id}`, 50, 80)
      .text(`Facture liee: ${avoir.invoice_number || avoir.facture_liee}`, 50, 98)
      .text(`Date: ${new Date(avoir.created_at).toLocaleDateString('fr-FR')}`, 50, 116)
      .text(`Statut: ${avoir.statut}`, 50, 134)
      .text(`Mode: ${avoir.mode_reglement}`, 50, 152)
      .text(`Motif: ${avoir.motif}`, 50, 170);

    doc
      .fontSize(10)
      .text('Client', 340, 80)
      .text(`${avoir.nom || ''} ${avoir.prenom || ''}`.trim(), 340, 98)
      .text(avoir.client_email || '', 340, 116)
      .text(avoir.client_phone || '', 340, 134);

    let y = 220;

    doc.fontSize(10).font('Helvetica-Bold');
    doc.text('Description', 50, y);
    doc.text('Qte', 280, y);
    doc.text('PU HT', 340, y);
    doc.text('TVA', 420, y);
    doc.text('Total TTC', 470, y);

    y += 16;
    doc.moveTo(50, y).lineTo(545, y).stroke();
    y += 8;

    doc.font('Helvetica').fontSize(9);

    for (const item of avoir.items || []) {
      if (y > 730) {
        doc.addPage();
        y = 70;
      }

      const lineTotal = Number(item.total_ttc || 0).toFixed(2);
      doc.text(item.description || '-', 50, y, { width: 220 });
      doc.text(String(item.quantity || 0), 280, y);
      doc.text(`${Number(item.unit_price || 0).toFixed(2)} EUR`, 340, y);
      doc.text(`${Number(item.tva || 0).toFixed(2)}%`, 420, y);
      doc.text(`${lineTotal} EUR`, 470, y);
      y += 20;
    }

    y += 10;
    doc.moveTo(340, y).lineTo(545, y).stroke();
    y += 10;

    doc.font('Helvetica-Bold').fontSize(12);
    doc.text('Montant TTC', 380, y);
    doc.text(`${Number(avoir.montant_ttc || 0).toFixed(2)} EUR`, 470, y);

    if (avoir.note) {
      y += 32;
      doc.font('Helvetica-Bold').fontSize(10).text('Note', 50, y);
      y += 16;
      doc.font('Helvetica').fontSize(9).text(avoir.note, 50, y, { width: 495 });
    }

    doc.end();
  });
}

exports.getAvoirs = async (req, res) => {
  try {
    const rows = await Avoir.getAll(req.user.companyId);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getAvoir = async (req, res) => {
  try {
    const data = await getAvoirWithItems(req.params.id, req.user.companyId);
    if (!data) {
      return res.status(404).json({ success: false, message: 'Avoir non trouve' });
    }

    return res.json({ success: true, data });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.getEligibleInvoices = async (req, res) => {
  try {
    const rows = await getEligibleInvoices(req.user.companyId);
    res.json({ success: true, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getInvoiceItems = async (req, res) => {
  try {
    const preview = await getInvoiceItemsPreview(req.params.invoiceId, req.user.companyId);
    res.json({ success: true, data: preview });
  } catch (error) {
    if (error.message.includes('Facture non trouvee')) {
      return res.status(404).json({ success: false, message: error.message });
    }

    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.createAvoir = async (req, res) => {
  try {
    const created = await createAvoir({
      companyId: req.user.companyId,
      userId: req.user.id,
      factureLiee: Number(req.body.facture_liee || req.body.invoice_id || 0),
      motif: req.body.motif,
      modeReglement: req.body.mode_reglement,
      note: req.body.note,
      statut: req.body.statut,
      items: req.body.items
    });

    try {
      await publishFromRequest(req, DOMAIN_EVENTS.AVOIR_CREE, buildEventPayload(created));
    } catch (eventError) {
      console.warn('⚠️ Event avoir_cree non publie:', eventError.message);
    }

    return res.status(201).json({
      success: true,
      data: created,
      message: 'Avoir cree avec succes'
    });
  } catch (error) {
    if (
      error.message.includes('invalide') ||
      error.message.includes('requise') ||
      error.message.includes('non trouvee') ||
      error.message.includes('Quantite trop elevee')
    ) {
      return res.status(400).json({ success: false, message: error.message });
    }

    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateAvoirStatus = async (req, res) => {
  try {
    const updated = await updateAvoirStatus({
      companyId: req.user.companyId,
      userId: req.user.id,
      avoirId: Number(req.params.id),
      statut: req.body.statut
    });

    const statusEvent = parseStatusEvent(updated.statut);
    if (statusEvent) {
      try {
        await publishFromRequest(req, statusEvent, buildEventPayload(updated));
      } catch (eventError) {
        console.warn(`⚠️ Event ${statusEvent} non publie:`, eventError.message);
      }
    }

    return res.json({ success: true, data: updated, message: 'Statut de l\'avoir mis a jour' });
  } catch (error) {
    if (
      error.message.includes('invalide') ||
      error.message.includes('non trouve') ||
      error.message.includes('Transition invalide')
    ) {
      return res.status(400).json({ success: false, message: error.message });
    }

    return res.status(500).json({ success: false, message: error.message });
  }
};

exports.downloadAvoirPdf = async (req, res) => {
  try {
    const avoir = await getAvoirWithItems(req.params.id, req.user.companyId);
    if (!avoir) {
      return res.status(404).json({ success: false, message: 'Avoir non trouve' });
    }

    const pdfBuffer = await generateAvoirPdfBuffer(avoir);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=avoir-${avoir.id}.pdf`);
    return res.send(pdfBuffer);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
