import { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);
console.log('Stripe Key:', import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);
console.log('Stripe Promise:', stripePromise);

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

// Quick amount buttons
const QUICK_AMOUNTS = [50, 100, 200, 500, 1000];

function TopUpForm({ onSuccess, onCancel, token }) {
  const stripe = useStripe();
  const elements = useElements();
  const [amount, setAmount] = useState('');
  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const [newBalance, setNewBalance] = useState(null);

  const handleAmountClick = (value) => {
    setAmount(value.toString());
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements) {
      setError('Stripe has not loaded yet. Please wait.');
      return;
    }

    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum < 10) {
      setError('Minimum top-up amount is 10 EGP');
      return;
    }

    if (amountNum > 10000) {
      setError('Maximum top-up amount is 10,000 EGP');
      return;
    }

    setProcessing(true);
    setError(null);

    try {
      // Step 1: Create Payment Intent
      const intentResponse = await fetch(
        'http://localhost:4000/api/stripe/create-topup-intent',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ amount: amountNum })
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
              name: 'Event Loop User'
            }
          }
        }
      );

      if (stripeError) {
        throw new Error(stripeError.message);
      }

      if (paymentIntent.status === 'succeeded') {
        // Step 3: Confirm top-up on backend
        const confirmResponse = await fetch(
          'http://localhost:4000/api/stripe/confirm-topup',
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              paymentIntentId: paymentIntent.id,
              amount: amountNum
            })
          }
        );

        const confirmData = await confirmResponse.json();

        if (!confirmResponse.ok) {
          throw new Error(confirmData.message || 'Failed to confirm top-up');
        }

        setNewBalance(confirmData.newBalance);
        setSucceeded(true);
        
        // Call success callback after 2 seconds
        setTimeout(() => {
          onSuccess(confirmData);
        }, 2000);
      }

    } catch (err) {
      setError(err.message);
      console.error('Top-up error:', err);
    } finally {
      setProcessing(false);
    }
  };

  if (succeeded) {
    return (
      <div className="text-center py-8">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
          <svg className="w-10 h-10 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="text-2xl font-bold text-gray-900 mb-2">Top-Up Successful!</h3>
        <p className="text-gray-600 mb-4">
          {amount} EGP has been added to your wallet
        </p>
        {newBalance !== null && (
          <div className="bg-indigo-50 rounded-xl p-4 inline-block">
            <p className="text-sm text-gray-600">New Balance</p>
            <p className="text-3xl font-bold text-indigo-600">{newBalance.toFixed(2)} EGP</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-3">
          Top-Up Amount (EGP)
        </label>
        
        {/* Quick Amount Buttons */}
        <div className="grid grid-cols-5 gap-2 mb-4">
          {QUICK_AMOUNTS.map(quickAmount => (
            <button
              key={quickAmount}
              type="button"
              onClick={() => handleAmountClick(quickAmount)}
              className={`py-2.5 px-3 rounded-lg border-2 transition-all font-semibold text-sm ${
                amount === quickAmount.toString()
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-md'
                  : 'border-gray-300 bg-white hover:border-indigo-300 text-gray-700 hover:shadow'
              }`}
            >
              {quickAmount}
            </button>
          ))}
        </div>

        {/* Custom Amount Input */}
        <div className="relative">
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Enter custom amount"
            min="10"
            max="10000"
            step="10"
            className="w-full px-4 py-3 pr-16 border-2 border-gray-300 rounded-xl focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none text-lg text-gray-900 bg-white placeholder-gray-400"
            style={{ color: '#111827' }}
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 font-semibold pointer-events-none">
            EGP
          </span>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          Min: 10 EGP • Max: 10,000 EGP
        </p>
      </div>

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
          disabled={!stripe || processing || !amount}
          className="flex-1 px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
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
            `Add ${amount || '...'} EGP`
          )}
        </button>
      </div>
    </form>
  );
}

export default function WalletTopUp({ onSuccess, onCancel, token }) {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <span className="text-3xl">💳</span>
            <span>Top Up Wallet</span>
          </h2>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600 text-3xl leading-none hover:rotate-90 transition-transform"
          >
            ×
          </button>
        </div>

        <Elements stripe={stripePromise}>
          <TopUpForm
            onSuccess={onSuccess}
            onCancel={onCancel}
            token={token}
          />
        </Elements>
      </div>
    </div>
  );
}