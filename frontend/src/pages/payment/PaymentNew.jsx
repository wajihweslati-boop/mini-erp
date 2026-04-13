import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { CreditCard, ArrowLeft, Loader } from 'lucide-react';
import { invoiceService } from '../../services/invoiceService';
import './Payment.css';

/**
 * Page de paiement - Redirect vers Stripe Checkout
 * 
 * Flux:
 * 1. Récupère invoice via payment_token
 * 2. Récupère Stripe session URL
 * 3. Redirige vers Stripe Checkout (hosted)
 */
const Payment = () => {
  const { token } = useParams(); // payment_link_token, pas ID
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [invoice, setInvoice] = useState(null);

  useEffect(() => {
    const initializePayment = async () => {
      try {
        if (!token) {
          setError('Lien de paiement invalide');
          return;
        }

        console.log('💳 Initialisation paiement avec token:', token);

        // Récupérer invoice par token
        const response = await invoiceService.getByPaymentToken(token);
        const invoiceData = response?.data || response;

        console.log('📋 Invoice data:', invoiceData);

        if (!invoiceData || !invoiceData.checkout_url) {
          throw new Error('Lien Stripe non disponible pour cette facture');
        }

        setInvoice(invoiceData);

        // Rediriger vers Stripe Checkout
        const stripeCheckoutUrl = invoiceData.checkout_url;
        if (stripeCheckoutUrl.endsWith(`/pay/${token}`)) {
          throw new Error('Lien de paiement Stripe indisponible pour cette facture');
        }
        console.log('🔀 Redirection vers:', stripeCheckoutUrl);

        window.location.href = stripeCheckoutUrl;

      } catch (err) {
        console.error('❌ Erreur paiement:', err);
        setError(err.message || 'Erreur lors de l\'initialisation du paiement');
        setLoading(false);
      }
    };

    initializePayment();
  }, [token]);

  if (loading) {
    return (
      <div className="payment-page-loading">
        <div className="payment-loading-container">
          <Loader className="payment-spinner" size={48} />
          <h2>Redirection vers paiement sécurisé...</h2>
          <p>Veuillez patienter, vous êtes redirigé vers Stripe Checkout.</p>
          {invoice && (
            <div className="payment-info-loading">
              <p>
                <strong>Facture:</strong> {invoice.invoice_number}
              </p>
              <p>
                <strong>Montant:</strong> {parseFloat(invoice.amount || 0).toFixed(2)} €
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="payment-page-error">
        <div className="payment-error-container">
          <div className="error-icon">❌</div>
          <h2>Erreur de Paiement</h2>
          <p>{error}</p>
          <button 
            onClick={() => navigate('/invoices')}
            className="btn-back"
          >
            <ArrowLeft size={18} />
            Retour aux factures
          </button>
        </div>
      </div>
    );
  }

  return null; // Redirection en cours
};

export default Payment;
