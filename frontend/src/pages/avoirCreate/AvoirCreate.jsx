import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calculator, FileText, Save } from 'lucide-react';
import { avoirService } from '../../services/avoirService';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Input, { Select, Textarea } from '../../components/ui/Input';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import './AvoirCreate.css';

const MOTIFS = [
  { value: 'retour_produit', label: 'Retour produit' },
  { value: 'erreur', label: 'Erreur de facturation' },
  { value: 'remise', label: 'Remise commerciale' },
  { value: 'annulation', label: 'Annulation partielle' }
];

const MODES = [
  { value: 'deduction', label: 'Deduction prochaine facture' },
  { value: 'remboursement_cash', label: 'Remboursement cash' }
];

const STATUTS_CREATION = [
  { value: 'en_attente', label: 'En attente' },
  { value: 'draft', label: 'Brouillon' }
];

const AvoirCreate = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [invoices, setInvoices] = useState([]);
  const [invoicePreview, setInvoicePreview] = useState(null);
  const [formData, setFormData] = useState({
    facture_liee: '',
    motif: 'retour_produit',
    mode_reglement: 'deduction',
    statut: 'en_attente',
    note: ''
  });

  const [lineQuantities, setLineQuantities] = useState({});

  useEffect(() => {
    loadInvoices();
  }, []);

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3500);
  };

  const loadInvoices = async () => {
    try {
      setLoading(true);
      const response = await avoirService.getEligibleInvoices();
      setInvoices(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Erreur chargement factures');
    } finally {
      setLoading(false);
    }
  };

  const loadInvoiceItems = async (invoiceId) => {
    if (!invoiceId) {
      setInvoicePreview(null);
      setLineQuantities({});
      return;
    }

    try {
      const response = await avoirService.getInvoiceItems(invoiceId);
      const preview = response.data;
      setInvoicePreview(preview);

      const defaults = {};
      for (const item of preview.items || []) {
        defaults[item.id] = 0;
      }
      setLineQuantities(defaults);
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Erreur chargement lignes facture');
      setInvoicePreview(null);
      setLineQuantities({});
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    const nextData = { ...formData, [name]: value };
    setFormData(nextData);

    if (name === 'facture_liee') {
      loadInvoiceItems(value);
    }
  };

  const handleLineQuantity = (invoiceItemId, value) => {
    const numeric = Math.max(0, Math.floor(Number(value) || 0));
    setLineQuantities((prev) => ({
      ...prev,
      [invoiceItemId]: numeric
    }));
  };

  const selectedItems = useMemo(() => {
    if (!invoicePreview?.items) {
      return [];
    }

    return invoicePreview.items
      .filter((item) => Number(lineQuantities[item.id] || 0) > 0)
      .map((item) => ({
        invoice_item_id: item.id,
        quantity: Number(lineQuantities[item.id] || 0),
        price: Number(item.price || 0),
        tva: Number(item.tva || 0)
      }));
  }, [invoicePreview, lineQuantities]);

  const totalTtc = useMemo(() => {
    return selectedItems
      .reduce((sum, item) => {
        const ht = item.quantity * item.price;
        const ttc = ht * (1 + item.tva / 100);
        return sum + ttc;
      }, 0)
      .toFixed(2);
  }, [selectedItems]);

  const submit = async (event) => {
    event.preventDefault();

    if (!formData.facture_liee) {
      showMessage('error', 'Veuillez selectionner une facture');
      return;
    }

    if (!selectedItems.length) {
      showMessage('error', 'Selectionnez au moins une ligne avec quantite > 0');
      return;
    }

    try {
      setSubmitting(true);

      await avoirService.create({
        facture_liee: Number(formData.facture_liee),
        motif: formData.motif,
        mode_reglement: formData.mode_reglement,
        statut: formData.statut,
        note: formData.note,
        items: selectedItems.map((item) => ({
          invoice_item_id: item.invoice_item_id,
          quantity: item.quantity
        }))
      });

      showMessage('success', 'Avoir cree avec succes');
      setTimeout(() => navigate('/avoirs'), 800);
    } catch (error) {
      showMessage('error', error.response?.data?.message || 'Creation impossible');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <Spinner size="large" text="Chargement des donnees..." />;
  }

  return (
    <div className="avoir-create-page">
      <header className="avoir-create-header">
        <div>
          <h1>Nouvel Avoir</h1>
          <p>Montant calcule automatiquement depuis les lignes selectionnees.</p>
        </div>
        <Button variant="secondary" onClick={() => navigate('/avoirs')}>
          Retour
        </Button>
      </header>

      {message.text && (
        <Message type={message.type} message={message.text} onClose={() => setMessage({ type: '', text: '' })} />
      )}

      <form onSubmit={submit} className="avoir-create-layout">
        <Card className="avoir-create-card">
          <h2>
            <FileText size={18} />
            Informations Avoir
          </h2>

          <Select
            label="Facture liee"
            name="facture_liee"
            value={formData.facture_liee}
            onChange={handleChange}
            required
            fullWidth
          >
            <option value="">Selectionner une facture</option>
            {invoices.map((invoice) => (
              <option key={invoice.id} value={invoice.id}>
                {invoice.invoice_number} - {invoice.nom} {invoice.prenom} ({Number(invoice.amount || 0).toFixed(2)} EUR)
              </option>
            ))}
          </Select>

          <div className="avoir-create-grid">
            <Select
              label="Motif"
              name="motif"
              value={formData.motif}
              onChange={handleChange}
              fullWidth
            >
              {MOTIFS.map((motif) => (
                <option key={motif.value} value={motif.value}>
                  {motif.label}
                </option>
              ))}
            </Select>

            <Select
              label="Mode de reglement"
              name="mode_reglement"
              value={formData.mode_reglement}
              onChange={handleChange}
              fullWidth
            >
              {MODES.map((mode) => (
                <option key={mode.value} value={mode.value}>
                  {mode.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="avoir-create-grid">
            <Select
              label="Statut initial"
              name="statut"
              value={formData.statut}
              onChange={handleChange}
              fullWidth
            >
              {STATUTS_CREATION.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </Select>

            <Input
              label="Montant TTC calcule"
              value={`${totalTtc} EUR`}
              readOnly
              leftIcon={Calculator}
              fullWidth
            />
          </div>

          <Textarea
            label="Note"
            name="note"
            value={formData.note}
            onChange={handleChange}
            placeholder="Commentaires internes"
            rows={3}
            fullWidth
          />
        </Card>

        <Card className="avoir-create-card">
          <h2>Lignes facture a crediter</h2>

          {!invoicePreview && (
            <p className="empty-state">Selectionnez une facture pour afficher ses lignes.</p>
          )}

          {invoicePreview && (
            <div className="avoir-lines">
              {(invoicePreview.items || []).map((item) => (
                <article key={item.id} className="avoir-line">
                  <div className="avoir-line__main">
                    <strong>{item.description}</strong>
                    <span>
                      Quantite facturee: {item.quantity} | Deja credite: {item.credited_quantity} | Disponible:{' '}
                      {item.available_quantity}
                    </span>
                    <span>
                      Prix: {Number(item.price || 0).toFixed(2)} EUR | TVA: {Number(item.tva || 0).toFixed(2)}%
                    </span>
                  </div>
                  <div className="avoir-line__input">
                    <Input
                      type="number"
                      min="0"
                      max={item.available_quantity}
                      value={lineQuantities[item.id] || 0}
                      onChange={(event) => handleLineQuantity(item.id, event.target.value)}
                    />
                  </div>
                </article>
              ))}
            </div>
          )}
        </Card>

        <div className="avoir-create-actions">
          <Button type="submit" variant="primary" leftIcon={<Save />} loading={submitting}>
            Enregistrer l'avoir
          </Button>
        </div>
      </form>
    </div>
  );
};

export default AvoirCreate;
