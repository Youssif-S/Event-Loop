import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://localhost:4000/api';

// Helper function to get token from localStorage or sessionStorage
const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function VendorLoyaltyApply() {
  const navigate = useNavigate();
  
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [discountRate, setDiscountRate] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [termsAndConditions, setTermsAndConditions] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');

    // Validate discount rate
    const rate = parseFloat(discountRate);
    if (isNaN(rate) || rate <= 0 || rate > 100) {
      setError('Discount rate must be between 0 and 100');
      setSubmitting(false);
      return;
    }

    if (!promoCode.trim()) {
      setError('Promo code is required');
      setSubmitting(false);
      return;
    }

    if (!termsAndConditions.trim()) {
      setError('Terms and conditions are required');
      setSubmitting(false);
      return;
    }

    try {
      const token = getToken();
      
      const applicationData = {
        discountRate: rate,
        promoCode: promoCode.trim(),
        termsAndConditions: termsAndConditions.trim()
      };

      const response = await fetch(`${API_BASE}/loyalty-program/applications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(applicationData)
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        navigate('/login');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to submit application');
      }

      setSuccess('Loyalty program application submitted successfully!');
      setTimeout(() => {
        navigate('/vendor/dashboard');
      }, 2000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-purple-50 overflow-auto">
      <div className="container mx-auto px-6 py-8 max-w-4xl min-h-screen">
        <button onClick={() => navigate('/vendor/dashboard')} className="btn btn-ghost mb-4 h-12 min-h-12 px-6">
          ← Back to Dashboard
        </button>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Apply for GUC Loyalty Program</h1>
          <p className="text-gray-600 mb-6 text-lg">
            Join the GUC Loyalty Program and offer exclusive discounts to GUC community members. Fill out the form below to submit your application.
          </p>

          {error && (
            <div className="alert alert-error mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="alert alert-success mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{success}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Discount Rate */}
            <div className="form-control mb-6">
              <label className="label">
                <span className="label-text font-semibold text-gray-900 text-base">Discount Rate (%) *</span>
                <span className="label-text-alt text-gray-500">Enter a value between 1-100</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                className="input input-bordered bg-white h-14 text-base"
                value={discountRate}
                onChange={(e) => setDiscountRate(e.target.value)}
                placeholder="e.g., 10, 15, 20"
                required
              />
              <label className="label">
                <span className="label-text-alt text-gray-500">
                  This is the percentage discount you'll offer to GUC community members
                </span>
              </label>
            </div>

            {/* Promo Code */}
            <div className="form-control mb-6">
              <label className="label">
                <span className="label-text font-semibold text-gray-900 text-base">Promo Code *</span>
                <span className="label-text-alt text-gray-500">Unique code for GUC members</span>
              </label>
              <input
                type="text"
                className="input input-bordered bg-white h-14 text-base"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="e.g., GUC2025, GUCLOYALTY, STUDENT15"
                required
                maxLength={50}
              />
              <label className="label">
                <span className="label-text-alt text-gray-500">
                  This code will be shared with GUC community members to redeem the discount
                </span>
              </label>
            </div>

            {/* Terms and Conditions */}
            <div className="form-control mb-6">
              <label className="label">
                <span className="label-text font-semibold text-gray-900 text-base">Terms and Conditions *</span>
              </label>
              <textarea
                className="textarea textarea-bordered bg-white h-40 text-base leading-relaxed"
                value={termsAndConditions}
                onChange={(e) => setTermsAndConditions(e.target.value)}
                placeholder="Please specify:&#10;- Valid products/services&#10;- Minimum purchase requirements&#10;- Expiration date (if any)&#10;- Usage limitations&#10;- Any exclusions or restrictions&#10;- Redemption instructions"
                required
                maxLength={2000}
              />
              <label className="label">
                <span className="label-text-alt text-gray-500">
                  {termsAndConditions.length}/2000 characters - Be clear and specific about how the discount can be used
                </span>
              </label>
            </div>

            {/* Info Alert */}
            <div className="alert alert-info mb-6">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
              </svg>
              <div>
                <p className="text-sm">
                  <strong>Note:</strong> Your application will be reviewed by administrators. Once approved, your loyalty offer will be visible to all GUC community members.
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4 justify-end">
              <button
                type="button"
                onClick={() => navigate('/vendor/dashboard')}
                className="btn btn-ghost h-12 min-h-12 px-6"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary h-12 min-h-12 px-6"
                disabled={submitting}
              >
                {submitting ? <span className="loading loading-spinner"></span> : 'Submit Application'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
