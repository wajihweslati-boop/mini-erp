import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { 
  CreditCard, 
  Lock, 
  CheckCircle, 
  AlertTriangle, 
  DollarSign, 
  FileText, 
  User, 
  Mail,
  Shield,
  ArrowLeft
} from 'lucide-react';
import { paymentService } from '../../services/paymentService';
import { invoiceService } from '../../services/invoiceService';
import Message from '../../components/common/Message';
import Spinner from '../../components/common/Spinner';
import './Payment.css';

// Vérifier que la clé Stripe est configurée
const STRIPE_PUBLIC_KEY = import.meta.env.VITE_STRIPE_PUBLIC_KEY || import.meta.env.REACT_APP_STRIPE_PUBLIC_KEY;

const stripePromise = STRIPE_PUBLIC_KEY 
  ? loadStripe(STRIPE_PUBLIC_KEY)
  : Promise.resolve(null);

const PaymentFormComponent = ({ invoice, onSuccess }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [cardReady, setCardReady] = useState(false);
  const [cardError, setCardError] = useState(null);

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 3000);
  };

  const handleCardChange = (event) => {
    if (event.error) {
      setCardError(event.error.message);
      setCardReady(false);
    } else {
      setCardError(null);
      setCardReady(event.complete);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!stripe || !elements) {
      showMessage('error', 'Stripe non chargé');
      return;
    }

    // Get CardElement to check for errors
    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      showMessage('error', 'Erreur: élément de carte non trouvé');
      return;
    }

    // Validate amount is a valid number
    const amount = parseFloat(invoice.amount);
    if (isNaN(amount) || amount <= 0) {
      showMessage('error', 'Montant invalide');
      return;
    }

    setLoading(true);
    try {
      // 1. Créer le PaymentIntent
      const paymentData = await paymentService.createPaymentIntent(
        amount,
        invoice.id
      );

      // 2. Confirmer le paiement avec la carte
      const { error, paymentIntent } = await stripe.confirmCardPayment(
        paymentData.clientSecret,
        {
          payment_method: {
            card: cardElement,
            billing_details: {
              name: (invoice.client?.nom || '') + ' ' + (invoice.client?.prenom || ''),
              email: invoice.client?.email
            }
          }
        }
      );

      if (error) {
        showMessage('error', error.message || 'Erreur de paiement');
        console.error('Stripe error:', error);
      } else if (paymentIntent.status === 'succeeded') {
        // 3. Mettre à jour le statut de la facture
        await paymentService.updateInvoiceStatus(invoice.id, 'paid');
        showMessage('success', 'Paiement réussi !');
        setTimeout(() => onSuccess(), 1500);
      } else {
        showMessage('error', `Statut du paiement: ${paymentIntent.status}`);
      }
    } catch (error) {
      showMessage('error', error.message || 'Erreur de paiement');
      console.error('❌ Erreur:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="payment-form">
      {message.text && (
        <Message
          type={message.type}
          message={message.text}
          onClose={() => setMessage({ type: '', text: '' })}
        />
      )}

      <div className="form-section">
        <div className="section-header">
          <FileText className="section-icon" size={20} />
          <h2>Détails de la facture</h2>
        </div>
        <div className="invoice-summary">
          <div className="summary-row">
            <div className="summary-label">
              <FileText size={16} />
              <span>Numéro de facture</span>
            </div>
            <strong>{invoice.invoice_number}</strong>
          </div>
          <div className="summary-row">
            <div className="summary-label">
              <User size={16} />
              <span>Client</span>
            </div>
            <strong>{invoice.client?.nom} {invoice.client?.prenom}</strong>
          </div>
          <div className="summary-row">
            <div className="summary-label">
              <Mail size={16} />
              <span>Email</span>
            </div>
            <strong>{invoice.client?.email}</strong>
          </div>
          <div className="summary-row total-row">
            <div className="summary-label">
              <DollarSign size={18} />
              <span>Montant à payer</span>
            </div>
            <strong className="amount">{parseFloat(invoice.amount).toFixed(2)} €</strong>
          </div>
        </div>
      </div>

      <div className="form-section">
        <div className="section-header">
          <CreditCard className="section-icon" size={20} />
          <h2>Informations de paiement</h2>
        </div>
        
        <div className="payment-methods">
          <div className="payment-method-badge active">
            <CreditCard size={18} />
            <span>Carte bancaire</span>
          </div>
        </div>

        <div className="card-element-wrapper">
          <div className="card-icon">
            <CreditCard size={20} />
          </div>
          <div className="card-input-container">
            <CardElement
              onChange={handleCardChange}
              options={{
                style: {
                  base: {
                    fontSize: '16px',
                    color: '#424770',
                    fontFamily: '"Segoe UI", Roboto, "Helvetica Neue", sans-serif',
                    '::placeholder': {
                      color: '#9ca3af',
                    },
                  },
                  invalid: {
                    color: '#fa755a',
                    iconColor: '#fa755a',
                  },
                },
                hidePostalCode: false,
              }}
            />
          </div>
        </div>
        
        {cardError && (
          <div className="card-error" style={{ marginTop: '0.8rem', color: '#fa755a', fontSize: '0.9rem', fontWeight: 500 }}>
            ⚠️ {cardError}
          </div>
        )}

        <div className="security-badges">
          <div className="security-badge">
            <Lock size={16} />
            <span>Connexion sécurisée SSL</span>
          </div>
          <div className="security-badge">
            <Shield size={16} />
            <span>Protection PCI DSS</span>
          </div>
        </div>
      </div>

      <div className="form-actions">
        <button
          type="submit"
          disabled={!stripe || loading || !cardReady}
          className="btn-pay"
        >
          {loading ? (
            <>
              <Spinner size="small" text="" /> 
              <span>Traitement en cours...</span>
            </>
          ) : (
            <>
              <CreditCard size={20} />
              <span>Payer {parseFloat(invoice.amount).toFixed(2)} €</span>
            </>
          )}
        </button>
      </div>

      <div className="payment-info">
        <Lock className="info-icon" size={18} />
        <div className="info-content">
          <p className="info-title">Paiement sécurisé via Stripe</p>
          <p className="info-subtitle">Vos coordonnées bancaires ne sont jamais stockées sur nos serveurs</p>
        </div>
      </div>
    </form>
  );
};

const Payment = () => {
  const { invoiceId } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  const loadInvoice = useCallback(async () => {
    if (!invoiceId) {
      setMessage({ type: 'error', text: 'ID de facture manquant' });
      setLoading(false);
      setTimeout(() => navigate('/invoices'), 2000);
      return;
    }
    
    try {
      const response = await invoiceService.getById(invoiceId);
      const invoiceData = response?.data || response;
      console.log('📋 Payment - Invoice Data:', invoiceData);
      
      // Backend returns { invoice, items, client } structure
      // Merge client info into invoice object for easier access
      const completeInvoice = invoiceData?.invoice || invoiceData;
      if (invoiceData?.client) {
        completeInvoice.client = invoiceData.client;
        console.log('👤 Client attached:', completeInvoice.client);
      } else {
        console.warn('⚠️ No client data in response');
      }
      if (invoiceData?.items) {
        completeInvoice.items = invoiceData.items;
      }
      console.log('✅ Complete Invoice:', completeInvoice);
      setInvoice(completeInvoice);
    } catch (error) {
      console.error('❌ Error loading invoice:', error);
      setMessage({ type: 'error', text: 'Facture non trouvée' });
      setTimeout(() => navigate('/invoices'), 2000);
    } finally {
      setLoading(false);
    }
  }, [invoiceId, navigate]);

  useEffect(() => {
    loadInvoice();
  }, [loadInvoice]);

  if (loading) {
    return (
      <div className="payment-redesign-page payment-container payment-loading-state">
        <Spinner size="large" text="Chargement de la facture..." />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="payment-redesign-page payment-container">
        <Message
          type="error"
          message={message.text || 'Erreur lors du chargement'}
          onClose={() => navigate('/invoices')}
        />
      </div>
    );
  }

  return (
    <div className="payment-redesign-page payment-container">
      <div className="page-header">
        <div className="header-content">
          <div className="header-icon">
            <CreditCard size={32} />
          </div>
          <div className="header-text">
            <p className="header-eyebrow">Checkout sécurisé</p>
            <h1>Paiement de Facture</h1>
            <p>Complétez le paiement de votre facture en toute sécurité</p>
          </div>
          <div className="header-actions">
            <button onClick={() => navigate('/invoices')} className="btn-back" type="button">
              <ArrowLeft size={18} />
              <span>Retour</span>
            </button>
          </div>
        </div>
      </div>

      {!STRIPE_PUBLIC_KEY ? (
        <div className="payment-error-container">
          <div className="error-content">
            <div className="error-icon">
              <AlertTriangle size={64} />
            </div>
            <h2>Configuration Stripe manquante</h2>
            <p>La clé publique Stripe n'est pas configurée.</p>
            <p className="small">Veuillez ajouter <code>VITE_STRIPE_PUBLIC_KEY</code> au fichier <code>.env</code></p>
            <button onClick={() => navigate('/invoices')} className="btn-back" type="button">
              <ArrowLeft size={18} />
              <span>Retour aux factures</span>
            </button>
          </div>
        </div>
      ) : invoice.status === 'paid' ? (
        <div className="payment-success">
          <div className="success-content">
            <div className="success-icon">
              <CheckCircle size={64} />
            </div>
            <h2>Facture déjà payée</h2>
            <p>Cette facture a déjà été payée le {new Date(invoice.paid_date).toLocaleDateString('fr-FR')}</p>
            <button onClick={() => navigate('/invoices')} className="btn-back" type="button">
              <ArrowLeft size={18} />
              <span>Retour aux factures</span>
            </button>
          </div>
        </div>
      ) : (
        <Elements stripe={stripePromise}>
          <PaymentFormComponent
            invoice={invoice}
            onSuccess={() => navigate('/invoices')}
          />
        </Elements>
      )}
    </div>
  );
};

export default Payment;
