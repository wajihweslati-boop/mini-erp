import React, { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import api from '../../services/api';

const stripePublicKey = import.meta.env.VITE_STRIPE_PUBLIC_KEY || import.meta.env.REACT_APP_STRIPE_PUBLIC_KEY;
const stripePromise = loadStripe(stripePublicKey);

const PaymentForm = ({ amount, invoiceId, onSuccess }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  console.log('Cle Stripe :', stripePublicKey);
  async function handleSubmit(e) {
        e.preventDefault();
        if (!stripe || !elements) return;

        setLoading(true);
        try {
            const { data } = await api.post('/payments/create-payment-intent', { amount, invoiceId });

            const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(data.clientSecret, {
                payment_method: { card: elements.getElement(CardElement) }
            });

            if (stripeError) {
                setError(stripeError.message);
            } else if (paymentIntent.status === 'succeeded') {
                await api.put(`/invoices/${invoiceId}/status`, { status: 'paid' });
                onSuccess();
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

  return (
    <form onSubmit={handleSubmit} className="payment-form">
      <CardElement className="card-element" />
      {error && <div className="payment-error">{error}</div>}
      <button type="submit" disabled={!stripe || loading} className="btn-pay">
        {loading ? 'Traitement...' : `Payer ${amount} €`}
      </button>
    </form>
  );
};

const PaymentButton = ({ amount, invoiceId, onSuccess }) => {
  return (
    <Elements stripe={stripePromise}>
      <PaymentForm amount={amount} invoiceId={invoiceId} onSuccess={onSuccess} />
    </Elements>
  );
};

export default PaymentButton;