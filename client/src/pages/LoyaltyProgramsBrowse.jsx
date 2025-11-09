import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaGift, FaStore, FaTag, FaPercent } from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

export default function LoyaltyProgramsBrowse() {
  const navigate = useNavigate();
  const [programs, setPrograms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadPrograms();
  }, []);

  const loadPrograms = async () => {
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch(`${API_BASE}/loyalty-program/approved`);

      if (!response.ok) {
        throw new Error('Failed to load loyalty programs');
      }

      const data = await response.json();
      setPrograms(data.programs || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredPrograms = programs.filter(program => {
    const searchLower = searchTerm.toLowerCase();
    return (
      program.companyName?.toLowerCase().includes(searchLower) ||
      program.promoCode?.toLowerCase().includes(searchLower) ||
      program.vendor?.username?.toLowerCase().includes(searchLower)
    );
  });

  const copyPromoCode = (code) => {
    navigator.clipboard.writeText(code);
    alert(`Promo code "${code}" copied to clipboard!`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Back Button */}
        <button 
          onClick={() => navigate(-1)} 
          className="btn btn-ghost mb-6 h-12 min-h-12 px-6"
        >
          ← Back
        </button>

        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center items-center gap-4 mb-4">
            <FaGift className="text-6xl text-amber-600" />
            <h1 className="text-5xl font-bold text-gray-900">
              GUC Loyalty Program
            </h1>
          </div>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Exclusive discounts from our partner vendors for the GUC community. 
            Use the promo codes below to enjoy special offers!
          </p>
        </div>

        {/* Search Bar */}
        <div className="max-w-2xl mx-auto mb-8">
          <div className="form-control">
            <div className="input-group shadow-lg">
              <input
                type="text"
                placeholder="Search by vendor name or promo code..."
                className="input input-bordered w-full h-14 text-base bg-white"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <button className="btn btn-square h-14 w-14 bg-amber-600 border-none hover:bg-amber-700">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex justify-center items-center py-20">
            <div className="text-center">
              <div className="loading loading-spinner loading-lg text-amber-600"></div>
              <p className="mt-4 text-gray-600 text-lg">Loading loyalty programs...</p>
            </div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="alert alert-error shadow-lg mb-8 max-w-2xl mx-auto">
            <div>
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current flex-shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !error && filteredPrograms.length === 0 && (
          <div className="bg-white rounded-2xl shadow-xl p-12 text-center max-w-2xl mx-auto">
            <FaGift className="text-6xl text-gray-300 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-gray-700 mb-2">
              {searchTerm ? 'No matching programs found' : 'No loyalty programs available'}
            </h3>
            <p className="text-gray-500">
              {searchTerm 
                ? 'Try adjusting your search terms.' 
                : 'Check back later for exclusive vendor discounts!'}
            </p>
          </div>
        )}

        {/* Programs Grid */}
        {!isLoading && !error && filteredPrograms.length > 0 && (
          <>
            <div className="text-center mb-6">
              <p className="text-lg text-gray-600">
                <strong>{filteredPrograms.length}</strong> {filteredPrograms.length === 1 ? 'partner' : 'partners'} offering exclusive discounts
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filteredPrograms.map((program) => (
                <div 
                  key={program._id} 
                  className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border-2 border-amber-100 hover:border-amber-300"
                >
                  {/* Card Header */}
                  <div className="bg-gradient-to-r from-amber-500 to-orange-500 p-6 text-white">
                    <div className="flex items-center gap-3 mb-2">
                      <FaStore className="text-3xl" />
                      <h3 className="text-2xl font-bold truncate">
                        {program.companyName || program.vendor?.username || 'Vendor'}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2 bg-white/20 rounded-lg px-3 py-2 inline-block">
                      <FaPercent className="text-xl" />
                      <span className="text-3xl font-bold">{program.discountRate}%</span>
                      <span className="text-sm">OFF</span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-6">
                    {/* Promo Code */}
                    <div className="mb-6">
                      <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                        <FaTag className="text-amber-600" />
                        Promo Code
                      </label>
                      <div className="flex gap-2">
                        <div className="flex-1 bg-amber-50 border-2 border-amber-200 rounded-lg px-4 py-3">
                          <p className="text-xl font-mono font-bold text-gray-900 text-center break-all">
                            {program.promoCode}
                          </p>
                        </div>
                        <button
                          onClick={() => copyPromoCode(program.promoCode)}
                          className="btn btn-square h-auto bg-amber-600 border-none hover:bg-amber-700 text-white"
                          title="Copy promo code"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    {/* Terms and Conditions */}
                    <div>
                      <label className="text-sm font-semibold text-gray-700 block mb-2">
                        Terms & Conditions
                      </label>
                      <div className="bg-gray-50 rounded-lg p-4 max-h-48 overflow-y-auto">
                        <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                          {program.termsAndConditions}
                        </p>
                      </div>
                    </div>

                    {/* Vendor Contact (optional) */}
                    {program.vendor?.email && (
                      <div className="mt-4 pt-4 border-t">
                        <p className="text-xs text-gray-500">
                          Contact: <a href={`mailto:${program.vendor.email}`} className="text-amber-600 hover:underline">{program.vendor.email}</a>
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Footer Note */}
        {!isLoading && !error && programs.length > 0 && (
          <div className="mt-12 text-center">
            <div className="bg-white rounded-xl shadow-md p-6 max-w-3xl mx-auto">
              <h3 className="text-lg font-bold text-gray-900 mb-2">How to Use</h3>
              <p className="text-gray-600">
                Simply copy the promo code and use it when making a purchase from the vendor. 
                Make sure to review the terms and conditions for each offer. Enjoy your exclusive GUC discounts!
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
