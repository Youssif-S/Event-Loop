import { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js';
import { FaCreditCard, FaStore, FaBuilding, FaCheckCircle } from 'react-icons/fa';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

const CARD_ELEMENT_OPTIONS = {
  style: {
    base: {
      color: '#1f2937',
      fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
      fontSmoothing: 'antialiased',
      fontSize: '16px',
      lineHeight: '24px',
      '::placeholder': {
        color: '#9ca3af'
      },
      iconColor: '#6366f1'
    },
    invalid: {
      color: '#ef4444',
      iconColor: '#ef4444'
    },
    complete: {
      color: '#10b981',
      iconColor: '#10b981'
    }
  },
  hidePostalCode: true
};

function PaymentForm({ application, breakdown, onSuccess, onCancel, token }) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [succeeded, setSucceeded] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements) {
      setError('Stripe has not loaded yet. Please wait.');
      return;
    }

    setProcessing(true);
    setError(null);

    try {
      // Step 1: Create Payment Intent
      const intentResponse = await fetch(
        'http://localhost:4000/api/stripe/create-vendor-payment-intent',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            applicationId: application._id,
            applicationType: application.type,
            amount: breakdown.total
          })
        }
      );

      const intentData = await intentResponse.json();

      if (!intentResponse.ok) {
        throw new Error(intentData.message || 'Failed to create payment intent');
      }

      // Step 2: Confirm payment with Stripe
      const cardElement = elements.getElement(CardElement);
      
      const { error: stripeError, paymentIntent } = await stripe.confirmCardPayment(
        intentData.clientSecret,
        {
          payment_method: {
            card: cardElement,
            billing_details: {
              name: 'Vendor Payment'
            }
          }
        }
      );

      if (stripeError) {
        throw new Error(stripeError.message);
      }

      if (paymentIntent.status === 'succeeded') {
        // Step 3: Confirm payment on backend
        const confirmResponse = await fetch(
          'http://localhost:4000/api/stripe/confirm-vendor-payment',
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              paymentIntentId: paymentIntent.id,
              applicationId: application._id,
              applicationType: application.type,
              amount: breakdown.total
            })
          }
        );

        const confirmData = await confirmResponse.json();

        if (!confirmResponse.ok) {
          throw new Error(confirmData.message || 'Failed to confirm payment');
        }

        setSucceeded(true);
        
        // Call success callback after 2 seconds
        setTimeout(() => {
          onSuccess(confirmData);
        }, 2000);
      }

    } catch (err) {
      setError(err.message);
      console.error('Payment error:', err);
    } finally {
      setProcessing(false);
    }
  };

  if (succeeded) {
    return (
      <div className="text-center py-8">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
          <FaCheckCircle className="w-10 h-10 text-green-500" />
        </div>
        <h3 className="text-2xl font-bold text-gray-900 mb-2">Payment Successful!</h3>
        <p className="text-gray-600 mb-4">
          Your payment of {breakdown.total} EGP has been processed.
        </p>
        <p className="text-sm text-gray-500">
          A receipt has been sent to your email.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Payment Summary */}
      <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl p-4 border border-purple-100">
        <div className="flex items-center gap-2 mb-3">
          {application.type === 'bazaar' ? (
            <FaStore className="text-purple-600" />
          ) : (
            <FaBuilding className="text-indigo-600" />
          )}
          <span className="font-bold text-gray-800">
            {application.type === 'bazaar' 
              ? (application.bazaarId?.title || 'Bazaar Booth') 
              : 'Platform Booth'}
          </span>
        </div>
        
        <div className="space-y-2 text-sm">
          {breakdown.breakdown.map((item, idx) => (
            <div key={idx} className="flex justify-between items-center">
              <span className="text-gray-600">{item.label} ({item.value})</span>
              <span className="font-semibold text-gray-800">{item.amount} EGP</span>
            </div>
          ))}
          <div className="border-t border-purple-200 my-2 pt-2 flex justify-between items-center">
            <span className="font-bold text-gray-800">Total</span>
            <span className="text-xl font-black text-purple-600">{breakdown.total} EGP</span>
          </div>
        </div>
      </div>

      {/* Card Input */}
      <div className="space-y-2">
        <label className="block text-sm font-semibold text-gray-700">
          Card Details
        </label>
        {!stripe ? (
          <div className="bg-gray-100 p-4 rounded-xl border-2 border-gray-300 text-center">
            <p className="text-gray-500">Loading Stripe...</p>
          </div>
        ) : (
          <div className="bg-white p-4 rounded-xl border-2 border-gray-300 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-200 transition-all">
            <CardElement options={CARD_ELEMENT_OPTIONS} />
          </div>
        )}
        <p className="text-xs text-gray-500">
          Your card details are secure and encrypted by Stripe
        </p>
      </div>

      {/* Test Card Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
        <p className="text-sm text-blue-800 font-semibold mb-1">🧪 Test Mode</p>
        <p className="text-xs text-blue-600">
          Use test card: <code className="bg-blue-100 px-1 rounded">4242 4242 4242 4242</code>
        </p>
        <p className="text-xs text-blue-600">
          Any future date, any 3-digit CVC
        </p>
        <p className="text-xs text-blue-600 mt-1">
          To test decline: <code className="bg-blue-100 px-1 rounded">4000 0000 0000 0002</code>
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4">
          <p className="text-red-600 text-sm font-semibold flex items-center gap-2">
            <span>⚠️</span>
            {error}
          </p>
        </div>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={processing}
          className="flex-1 px-6 py-3 border-2 border-gray-300 rounded-xl text-gray-700 font-semibold hover:bg-gray-50 transition-colors disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!stripe || processing}
          className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-semibold rounded-xl hover:from-purple-700 hover:to-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg flex items-center justify-center gap-2"
        >
          {processing ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Processing...
            </span>
          ) : (
            <>
              <FaCreditCard />
              Pay {breakdown.total} EGP
            </>
          )}
        </button>
      </div>
    </form>
  );
}

export default function VendorPaymentModal({ application, breakdown, onSuccess, onCancel, token }) {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <span className="text-3xl">💳</span>
            <span>Pay for Booth</span>
          </h2>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600 text-3xl leading-none hover:rotate-90 transition-transform"
          >
            ×
          </button>
        </div>

        <Elements stripe={stripePromise}>
          <PaymentForm
            application={application}
            breakdown={breakdown}
            onSuccess={onSuccess}
            onCancel={onCancel}
            token={token}
          />
        </Elements>
      </div>
    </div>
  );
}
