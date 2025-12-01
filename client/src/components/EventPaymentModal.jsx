import { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  useStripe,
  useElements
} from '@stripe/react-stripe-js';
import { FaCreditCard, FaCalendar, FaMapMarkerAlt, FaCheckCircle, FaTicketAlt, FaWallet } from 'react-icons/fa';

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

function PaymentForm({ event, user, onSuccess, onCancel, token }) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('card'); // 'card' or 'wallet'
  const [walletBalance, setWalletBalance] = useState(0);
  const [loadingBalance, setLoadingBalance] = useState(true);

  useEffect(() => {
    fetchWalletBalance();
  }, []);

  const fetchWalletBalance = async () => {
    try {
      const response = await fetch('http://localhost:4000/api/users/wallet', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setWalletBalance(data.balance || 0);
      }
    } catch (err) {
      console.error('Failed to fetch wallet balance:', err);
    } finally {
      setLoadingBalance(false);
    }
  };

  const handleWalletPayment = async () => {
    setProcessing(true);
    setError(null);

    try {
      const response = await fetch(`http://localhost:4000/api/registrations/event/${event._id}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
           name: `${user.firstName} ${user.lastName}`,
           email: user.email,
           universityId: user.uniId || user.gucId || 'N/A',
           role: user.role
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Wallet payment failed');
      }

      setSucceeded(true);
      setTimeout(() => {
        onSuccess(data);
      }, 2000);

    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (paymentMethod === 'wallet') {
      handleWalletPayment();
      return;
    }

    if (!stripe || !elements) {
      setError('Stripe has not loaded yet. Please wait.');
      return;
    }

    setProcessing(true);
    setError(null);

    try {
      // Step 1: Create Payment Intent for event registration
      const intentResponse = await fetch(
        'http://localhost:4000/api/stripe/create-event-payment-intent',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            eventId: event._id,
            amount: event.price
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
              name: `${user.firstName} ${user.lastName}`,
              email: user.email
            }
          }
        }
      );

      if (stripeError) {
        throw new Error(stripeError.message);
      }

      if (paymentIntent.status === 'succeeded') {
        // Step 3: Confirm payment and complete registration on backend
        const confirmResponse = await fetch(
          'http://localhost:4000/api/stripe/confirm-event-payment',
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              paymentIntentId: paymentIntent.id,
              eventId: event._id,
              amount: event.price,
              registrationData: {
                name: `${user.firstName} ${user.lastName}`,
                email: user.email,
                universityId: user.uniId || user.gucId || 'N/A',
                role: user.role
              }
            })
          }
        );

        const confirmData = await confirmResponse.json();

        if (!confirmResponse.ok) {
          throw new Error(confirmData.message || 'Failed to confirm registration');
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

  const formatDate = (dateString) => {
    if (!dateString) return 'TBA';
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (succeeded) {
    return (
      <div className="text-center py-8">
        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
          <FaCheckCircle className="w-10 h-10 text-green-500" />
        </div>
        <h3 className="text-2xl font-bold text-gray-900 mb-2">Registration Successful!</h3>
        <p className="text-gray-600 mb-4">
          Your payment of {event.price} EGP has been processed via {paymentMethod === 'wallet' ? 'Wallet' : 'Credit Card'}.
        </p>
        <p className="text-sm text-gray-500">
          You are now registered for {event.title}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Event Summary */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100">
        <div className="flex items-center gap-2 mb-3">
          <FaTicketAlt className="text-indigo-600" />
          <span className="font-bold text-gray-800 text-lg">
            {event.title}
          </span>
        </div>
        
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 text-gray-600">
            <FaCalendar className="text-indigo-400" />
            <span>{formatDate(event.startAt)}</span>
          </div>
          {event.location && (
            <div className="flex items-center gap-2 text-gray-600">
              <FaMapMarkerAlt className="text-indigo-400" />
              <span>{event.location}</span>
            </div>
          )}
          <div className="border-t border-blue-200 my-2 pt-2 flex justify-between items-center">
            <span className="font-bold text-gray-800">Registration Fee</span>
            <span className="text-xl font-black text-indigo-600">{event.price} EGP</span>
          </div>
        </div>
      </div>

      {/* Payment Method Selection */}
      <div className="grid grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => setPaymentMethod('card')}
          className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
            paymentMethod === 'card'
              ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
              : 'border-gray-200 hover:border-gray-300 text-gray-600'
          }`}
        >
          <FaCreditCard size={24} />
          <span className="font-bold text-sm">Credit Card</span>
        </button>
        <button
          type="button"
          onClick={() => setPaymentMethod('wallet')}
          className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${
            paymentMethod === 'wallet'
              ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
              : 'border-gray-200 hover:border-gray-300 text-gray-600'
          }`}
        >
          <FaWallet size={24} />
          <span className="font-bold text-sm">My Wallet</span>
        </button>
      </div>

      {/* Payment Method Content */}
      {paymentMethod === 'card' ? (
        <div className="space-y-2 animate-fadeIn">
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
      ) : (
        <div className="space-y-4 animate-fadeIn">
          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
            <div className="flex justify-between items-center mb-2">
              <span className="text-gray-600 font-medium">Current Balance</span>
              {loadingBalance ? (
                <span className="loading loading-spinner loading-sm"></span>
              ) : (
                <span className="text-xl font-bold text-gray-900">{walletBalance.toFixed(2)} EGP</span>
              )}
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-gray-200">
              <span className="text-gray-600 font-medium">After Payment</span>
              <span className={`text-lg font-bold ${walletBalance >= event.price ? 'text-green-600' : 'text-red-600'}`}>
                {(walletBalance - event.price).toFixed(2)} EGP
              </span>
            </div>
          </div>
          
          {walletBalance < event.price && (
            <div className="bg-red-50 text-red-700 p-3 rounded-lg text-sm flex items-center gap-2">
              <FaCheckCircle className="text-red-500" />
              Insufficient balance. Please top up your wallet or use a card.
            </div>
          )}
        </div>
      )}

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
          disabled={
            processing || 
            (!stripe && paymentMethod === 'card') || 
            (paymentMethod === 'wallet' && walletBalance < event.price)
          }
          className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg flex items-center justify-center gap-2"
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
              {paymentMethod === 'card' ? <FaCreditCard /> : <FaWallet />}
              Pay {event.price} EGP
            </>
          )}
        </button>
      </div>
    </form>
  );
}

export default function EventPaymentModal({ event, user, onSuccess, onCancel, token }) {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <span className="text-3xl">🎟️</span>
            <span>Event Registration</span>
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
            event={event}
            user={user}
            onSuccess={onSuccess}
            onCancel={onCancel}
            token={token}
          />
        </Elements>
      </div>
    </div>
  );
}
