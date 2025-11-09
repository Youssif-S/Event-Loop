import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaGift, FaCheckCircle, FaExclamationTriangle } from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

// Helper function to get token
const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function VendorLoyaltyStatus() {
  const navigate = useNavigate();
  const [loyaltyProgram, setLoyaltyProgram] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    loadLoyaltyProgram();
  }, []);

  const loadLoyaltyProgram = async () => {
    setIsLoading(true);
    setError('');

    const token = getToken();
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/loyalty-program/applications/my`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        navigate('/login');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load loyalty program');
      }

      // Find the approved application
      const approved = data.applications?.find(app => app.status === 'approved');
      
      if (!approved) {
        // No approved program, redirect to dashboard
        navigate('/vendor/dashboard');
        return;
      }

      setLoyaltyProgram(approved);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelProgram = async () => {
    if (!window.confirm('Are you sure you want to cancel your participation in the GUC Loyalty Program? This action cannot be undone and you will need to reapply if you wish to rejoin.')) {
      return;
    }

    setCancelling(true);
    const token = getToken();

    try {
      const response = await fetch(`${API_BASE}/loyalty-program/applications/${loyaltyProgram._id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        navigate('/login');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to cancel program');
      }

      alert('You have successfully cancelled your participation in the GUC Loyalty Program.');
      navigate('/vendor/dashboard');
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setCancelling(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-purple-50 overflow-auto flex items-center justify-center">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-purple-600"></div>
          <p className="mt-4 text-gray-600">Loading your loyalty program...</p>
        </div>
      </div>
    );
  }

  if (error || !loyaltyProgram) {
    return (
      <div className="fixed inset-0 bg-purple-50 overflow-auto">
        <div className="container mx-auto px-6 py-8 max-w-4xl min-h-screen">
          <button onClick={() => navigate('/vendor/dashboard')} className="btn btn-ghost mb-4 h-12 min-h-12 px-6">
            ← Back to Dashboard
          </button>
          <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
            <FaExclamationTriangle className="text-6xl text-yellow-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">No Active Loyalty Program</h2>
            <p className="text-gray-600 mb-6">{error || 'You do not have an active loyalty program.'}</p>
            <button onClick={() => navigate('/vendor/dashboard')} className="btn btn-primary h-12 min-h-12 px-6">
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-purple-50 overflow-auto">
      <div className="container mx-auto px-6 py-8 max-w-4xl min-h-screen">
        <button onClick={() => navigate('/vendor/dashboard')} className="btn btn-ghost mb-4 h-12 min-h-12 px-6">
          ← Back to Dashboard
        </button>

        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-8 text-white">
            <div className="flex items-center gap-4 mb-4">
              <FaGift className="text-5xl" />
              <div>
                <h1 className="text-4xl font-bold">GUC Loyalty Program</h1>
                <p className="text-green-100 text-lg">Active Member</p>
              </div>
            </div>
            <div className="flex items-center gap-2 bg-white/20 rounded-lg px-4 py-2 inline-block">
              <FaCheckCircle className="text-2xl" />
              <span className="font-semibold text-lg">Status: APPROVED</span>
            </div>
          </div>

          {/* Details */}
          <div className="p-8">
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Program Details</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div className="bg-green-50 p-6 rounded-lg border-2 border-green-200">
                  <label className="text-sm font-semibold text-gray-700 block mb-2">
                    Discount Rate
                  </label>
                  <p className="text-4xl font-bold text-green-600">
                    {loyaltyProgram.discountRate}%
                  </p>
                </div>
                <div className="bg-purple-50 p-6 rounded-lg border-2 border-purple-200">
                  <label className="text-sm font-semibold text-gray-700 block mb-2">
                    Promo Code
                  </label>
                  <p className="text-2xl font-mono font-bold text-gray-900 break-all">
                    {loyaltyProgram.promoCode}
                  </p>
                </div>
              </div>

              <div className="bg-gray-50 p-6 rounded-lg mb-6">
                <label className="text-sm font-semibold text-gray-700 block mb-3">
                  Terms and Conditions
                </label>
                <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                  {loyaltyProgram.termsAndConditions}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                <div>
                  <span className="font-semibold">Approved On:</span> {formatDate(loyaltyProgram.reviewedAt)}
                </div>
                <div>
                  <span className="font-semibold">Applied On:</span> {formatDate(loyaltyProgram.createdAt)}
                </div>
              </div>
            </div>

            {/* Info Alert */}
            <div className="alert alert-info mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              <div>
                <p className="text-sm">
                  <strong>Note:</strong> Your loyalty program discount is now visible to all GUC community members. 
                  Students and staff can use your promo code <strong className="font-mono">{loyaltyProgram.promoCode}</strong> to receive the discount.
                </p>
              </div>
            </div>

            {/* Cancel Program Section */}
            <div className="border-t pt-6 mt-6">
              <h3 className="text-xl font-bold text-gray-900 mb-3">Cancel Program Participation</h3>
              <p className="text-gray-600 mb-4">
                If you wish to discontinue your participation in the GUC Loyalty Program, you can cancel it here. 
                This will remove your discount from the public listing. You may reapply in the future if you change your mind.
              </p>
              <button
                onClick={handleCancelProgram}
                className="btn btn-error gap-2 h-12 min-h-12 px-6"
                disabled={cancelling}
              >
                {cancelling ? (
                  <>
                    <span className="loading loading-spinner"></span>
                    Cancelling...
                  </>
                ) : (
                  <>
                    <FaExclamationTriangle />
                    Cancel Program Participation
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
