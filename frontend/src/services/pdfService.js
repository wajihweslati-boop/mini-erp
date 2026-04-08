// frontend/src/services/pdfService.js
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export const pdfService = {
  generateInvoicePDF: async (invoice, company, callback) => {
    try {
      console.log('📄 Génération PDF - Facture:', invoice);
      console.log('🏢 Entreprise:', company);

      // Vérification des données
      if (!invoice) {
        throw new Error('Données de facture manquantes');
      }

      // Créer un nouveau document PDF
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // === COULEURS ===
      const primaryColor = [99, 102, 241]; // #6366f1
      const grayColor = [100, 116, 139];
      
      // === EN-TÊTE ===
      doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.rect(0, 0, 210, 45, 'F');
      
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(28);
      doc.setFont('helvetica', 'bold');
      doc.text('FACTURE', 20, 28);
      
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      doc.text(invoice.invoice_number || 'FACTURE', 20, 38);
      
      // === INFOS ENTREPRISE ===
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text(company?.name || 'Mini ERP', 140, 20);
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(company?.email || 'contact@minierp.com', 140, 27);
      doc.text(company?.phone || '01 23 45 67 89', 140, 34);
      doc.text(company?.address || '', 140, 41);
      
      // === INFOS CLIENT ===
      const client = invoice.client || {};
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.text('Facturé à :', 20, 58);
      
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`${client.nom || ''} ${client.prenom || ''}`, 20, 66);
      doc.text(client.email || '', 20, 73);
      doc.text(client.telephone || '', 20, 80);
      
      const address = client.rue ? `${client.rue}` : '';
      doc.text(address, 20, 87);
      doc.text(`${client.ville || ''} ${client.codePostal || ''}`, 20, 94);
      
      // === DÉTAILS FACTURE ===
      doc.setFontSize(9);
      doc.text('Date :', 140, 58);
      const invoiceDate = invoice.invoice_date ? new Date(invoice.invoice_date).toLocaleDateString('fr-FR') : new Date().toLocaleDateString('fr-FR');
      doc.text(invoiceDate, 160, 58);
      
      doc.text('Échéance :', 140, 65);
      const dueDate = invoice.due_date ? new Date(invoice.due_date).toLocaleDateString('fr-FR') : '30 jours';
      doc.text(dueDate, 160, 65);
      
      if (invoice.status === 'paid') {
        doc.setTextColor(16, 185, 129);
        doc.text('PAYÉE', 140, 72);
        doc.setTextColor(0, 0, 0);
      }
      
      // === TABLEAU DES ARTICLES ===
      const items = invoice.items || [];
      const tableData = items.map(item => {
        const quantity = typeof item.quantity === 'number' ? item.quantity : parseFloat(String(item.quantity).replace(',', '.')) || 0;
        const price = typeof item.price === 'number' ? item.price : parseFloat(String(item.price).replace(',', '.')) || 0;

        const lineTotal = quantity * price;

        return [
          item.description || '-',
          quantity || 0,
          price.toFixed(2) + ' €',
          lineTotal.toFixed(2) + ' €'
        ];
      });
      
      // Si pas d'articles, ajouter une ligne vide
      if (tableData.length === 0) {
        tableData.push(['Aucun article', '0', '0 €', '0 €']);
      }
      
      autoTable(doc, {
        startY: 105,
        head: [['Description', 'Quantité', 'Prix unitaire', 'Total']],
        body: tableData,
        theme: 'striped',
        headStyles: {
          fillColor: primaryColor,
          textColor: [255, 255, 255],
          fontSize: 10,
          fontStyle: 'bold'
        },
        styles: {
          fontSize: 9,
          cellPadding: 5,
          valign: 'middle'
        },
        columnStyles: {
          0: { cellWidth: 80 },
          1: { cellWidth: 30, halign: 'center' },
          2: { cellWidth: 40, halign: 'right' },
          3: { cellWidth: 40, halign: 'right' }
        },
        margin: { left: 20, right: 20 }
      });
      
      // === TOTAL ===
      const finalY = doc.lastAutoTable.finalY || 150;
      const total = typeof invoice.amount === 'number'
        ? invoice.amount
        : parseFloat(String(invoice.amount || '0').replace(',', '.')) || 0;
      
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.text('Total TTC :', 130, finalY + 15);
      doc.text(total.toFixed(2) + ' €', 180, finalY + 15, { align: 'right' });
      
      // === PIED DE PAGE ===
      doc.setFontSize(8);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(grayColor[0], grayColor[1], grayColor[2]);
      doc.text('Merci de votre confiance', 105, finalY + 35, { align: 'center' });
      
      // === NUMÉRO DE PAGE ===
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        doc.text(`Page ${i} / ${pageCount}`, 105, 285, { align: 'center' });
      }
      
      // Sauvegarder le PDF
      const fileName = `facture_${invoice.invoice_number || 'export'}.pdf`;
      doc.save(fileName);
      
      console.log('✅ PDF généré avec succès:', fileName);
      if (callback) callback(true);
      
    } catch (error) {
      console.error('❌ Erreur génération PDF:', error);
      if (callback) callback(false);
    }
  }
};