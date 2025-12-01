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
  const [status, setStatus] = useState('loading'); // loading, approved, pending, rejected, none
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

      const apps = data.applications || [];
      
      // Check for approved first
      const approved = apps.find(app => app.status === 'approved');
      if (approved) {
        setLoyaltyProgram(approved);
        setStatus('approved');
        return;
      }

      // Check for pending
      const pending = apps.find(app => app.status === 'pending');
      if (pending) {
        setLoyaltyProgram(pending);
        setStatus('pending');
        return;
      }

      // Check for rejected (most recent)
      const rejected = apps.filter(app => app.status === 'rejected').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
      if (rejected) {
        setLoyaltyProgram(rejected);
        setStatus('rejected');
        return;
      }

      // No applications found
      setStatus('none');
      navigate('/vendor/loyalty/apply');

    } catch (err) {
      setError(err.message);
      setStatus('error');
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

  if (error) {
    return (
      <div className="fixed inset-0 bg-purple-50 overflow-auto">
        <div className="container mx-auto px-6 py-8 max-w-4xl min-h-screen">
          <button onClick={() => navigate('/vendor/dashboard')} className="btn btn-ghost mb-4 h-12 min-h-12 px-6">
            ← Back to Dashboard
          </button>
          <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
            <FaExclamationTriangle className="text-6xl text-red-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Error Loading Program</h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <button onClick={() => navigate('/vendor/dashboard')} className="btn btn-primary h-12 min-h-12 px-6">
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'pending') {
    return (
      <div className="fixed inset-0 bg-purple-50 overflow-auto">
        <div className="container mx-auto px-6 py-8 max-w-4xl min-h-screen">
          <button onClick={() => navigate('/vendor/dashboard')} className="btn btn-ghost mb-4 h-12 min-h-12 px-6">
            ← Back to Dashboard
          </button>
          <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
            <div className="w-20 h-20 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="loading loading-dots loading-lg text-yellow-600"></span>
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Application Pending</h2>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Your application to the GUC Loyalty Program is currently under review by the Events Office.
            </p>
            
            <div className="bg-gray-50 rounded-xl p-6 max-w-lg mx-auto text-left mb-8">
              <h3 className="font-bold text-gray-800 mb-4 border-b pb-2">Application Details</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-500">Applied On:</span>
                  <span className="font-medium">{formatDate(loyaltyProgram.createdAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Proposed Discount:</span>
                  <span className="font-medium">{loyaltyProgram.discountRate}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Promo Code:</span>
                  <span className="font-mono font-medium">{loyaltyProgram.promoCode}</span>
                </div>
              </div>
            </div>

            <button onClick={() => navigate('/vendor/dashboard')} className="btn btn-outline">
              Return to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'rejected') {
    return (
      <div className="fixed inset-0 bg-purple-50 overflow-auto">
        <div className="container mx-auto px-6 py-8 max-w-4xl min-h-screen">
          <button onClick={() => navigate('/vendor/dashboard')} className="btn btn-ghost mb-4 h-12 min-h-12 px-6">
            ← Back to Dashboard
          </button>
          <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <FaExclamationTriangle className="text-4xl text-red-500" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Application Rejected</h2>
            <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Unfortunately, your application to the GUC Loyalty Program was not approved.
            </p>
            
            {loyaltyProgram.adminFeedback && (
              <div className="bg-red-50 border border-red-100 rounded-xl p-6 max-w-2xl mx-auto text-left mb-8">
                <h3 className="font-bold text-red-800 mb-2">Feedback from Events Office:</h3>
                <p className="text-red-700">{loyaltyProgram.adminFeedback}</p>
              </div>
            )}

            <div className="flex gap-4 justify-center">
              <button onClick={() => navigate('/vendor/dashboard')} className="btn btn-ghost">
                Return to Dashboard
              </button>
              <button onClick={() => navigate('/vendor/loyalty/apply')} className="btn btn-primary">
                Submit New Application
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!loyaltyProgram) return null; // Should have redirected if none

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
