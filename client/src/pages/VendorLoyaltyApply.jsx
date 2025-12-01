import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaArrowLeft, FaGift, FaPercentage, FaTag, 
  FaFileContract, FaPaperPlane, FaExclamationTriangle, FaCheckCircle 
} from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

// Helper function to get token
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
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-green-50 flex flex-col relative overflow-hidden">
      
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-emerald-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
        <div className="absolute bottom-40 right-20 w-96 h-96 bg-teal-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-4xl relative z-10">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4 animate-fadeIn">
          <div>
            <div className="flex items-center gap-3 mb-2">
               <div className="p-2 bg-emerald-100 rounded-xl text-emerald-600">
                  <FaGift size={24} />
               </div>
               <h1 className="text-4xl md:text-5xl font-black text-gray-900 bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 to-teal-600 pb-2">
                 Loyalty Program
               </h1>
            </div>
            <p className="text-lg text-gray-600 font-medium">
              Join the GUC Loyalty Program and offer exclusive discounts
            </p>
          </div>
          <button 
            onClick={() => navigate('/vendor/dashboard')} 
            className="flex items-center gap-2 px-5 py-3 text-gray-700 bg-white/80 backdrop-blur-sm rounded-xl shadow-sm hover:shadow-md hover:bg-white transition-all font-semibold"
          >
            <FaArrowLeft /> Back to Dashboard
          </button>
        </div>

        {/* Main Content Card */}
        <div className="bg-white/80 backdrop-blur rounded-3xl shadow-xl border border-white/50 p-8 animate-slideInUp">
          
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl mb-6 animate-shake text-red-700 font-medium flex items-center gap-3">
              <FaExclamationTriangle /> {error}
            </div>
          )}

          {success && (
            <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-xl mb-6 animate-fadeIn text-green-700 font-medium flex items-center gap-3">
              <FaCheckCircle /> {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Discount Rate */}
                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-bold text-gray-700 flex items-center gap-2">
                        <FaPercentage className="text-emerald-500" /> Discount Rate (%) <span className="text-red-500">*</span>
                    </span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    className="input input-bordered input-accent bg-white h-14 text-lg w-full focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                    value={discountRate}
                    onChange={(e) => setDiscountRate(e.target.value)}
                    placeholder="e.g., 15"
                    required
                  />
                  <label className="label">
                    <span className="label-text-alt text-gray-400">Percentage discount for GUC community</span>
                  </label>
                </div>

                {/* Promo Code */}
                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-bold text-gray-700 flex items-center gap-2">
                        <FaTag className="text-teal-500" /> Promo Code <span className="text-red-500">*</span>
                    </span>
                  </label>
                  <input
                    type="text"
                    className="input input-bordered input-accent bg-white h-14 text-lg w-full focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="e.g., GUC2025"
                    required
                    maxLength={50}
                  />
                  <label className="label">
                    <span className="label-text-alt text-gray-400">The code members will use to redeem</span>
                  </label>
                </div>
            </div>

            {/* Terms and Conditions */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-bold text-gray-700 flex items-center gap-2">
                    <FaFileContract className="text-emerald-600" /> Terms and Conditions <span className="text-red-500">*</span>
                </span>
              </label>
              <textarea
                className="textarea textarea-bordered textarea-accent bg-white min-h-[160px] text-base leading-relaxed w-full focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                value={termsAndConditions}
                onChange={(e) => setTermsAndConditions(e.target.value)}
                placeholder="Please specify:&#10;- Valid products/services&#10;- Minimum purchase requirements&#10;- Expiration date (if any)&#10;- Usage limitations"
                required
                maxLength={2000}
              />
              <label className="label">
                <span className="label-text-alt text-gray-400">
                  {termsAndConditions.length}/2000 characters
                </span>
              </label>
            </div>

            {/* Info Note */}
            <div className="bg-blue-50 text-blue-800 p-4 rounded-xl text-sm border border-blue-100 flex gap-3">
               <FaExclamationTriangle className="mt-1 flex-shrink-0" />
               <p>
                  <strong>Note:</strong> Your application will be reviewed by administrators. Once approved, your loyalty offer will be visible to all GUC community members on the mobile app.
               </p>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate('/vendor/dashboard')}
                className="btn flex-1 h-14 rounded-xl bg-gray-100 border-none text-gray-600 hover:bg-gray-200 text-lg font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn flex-[2] h-14 rounded-xl border-none text-white shadow-lg text-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:shadow-emerald-500/30"
              >
                {submitting ? (
                    <div className="flex items-center justify-center gap-2">
                        <span className="loading loading-spinner"></span> 
                        <span>Submitting...</span>
                    </div>
                ) : (
                    <div className="flex items-center justify-center gap-2">
                        <FaPaperPlane /> 
                        <span>Submit Application</span>
                    </div>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}