import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaGift, FaStore, FaTag, FaPercent, FaArrowLeft, FaSearch, FaCopy, FaCheck } from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

export default function LoyaltyProgramsBrowse() {
  const navigate = useNavigate();
  const [programs, setPrograms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [copiedId, setCopiedId] = useState(null);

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

  const copyPromoCode = (code, id) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000); // Reset icon after 2s
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 flex flex-col relative overflow-hidden">
      
      {/* Animated Background Elements (Orange/Warm Theme) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-orange-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
        <div className="absolute bottom-40 right-20 w-96 h-96 bg-yellow-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
        <div className="absolute top-1/2 left-1/2 w-80 h-80 bg-amber-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '4s'}}></div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-7xl relative z-10">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4 animate-fadeIn">
          <div>
            <div className="flex items-center gap-3 mb-2">
               <div className="p-2 bg-orange-100 rounded-xl text-orange-600">
                  <FaGift size={24} />
               </div>
               <h1 className="text-4xl md:text-5xl font-black text-gray-900 bg-clip-text text-transparent bg-gradient-to-r from-orange-600 to-amber-600 pb-2">
                Loyalty Programs
               </h1>
            </div>
            <p className="text-lg text-gray-600 font-medium max-w-2xl">
              Exclusive discounts from our partner vendors for the GUC community.
            </p>
          </div>
          <button 
            onClick={() => navigate(-1)} 
            className="flex items-center gap-2 px-5 py-3 text-gray-700 bg-white/80 backdrop-blur-sm rounded-xl shadow-sm hover:shadow-md hover:bg-white transition-all font-semibold"
          >
            <FaArrowLeft /> Back
          </button>
        </div>

        {/* Search Bar */}
        <div className="max-w-2xl mx-auto mb-12 animate-slideInUp">
          <div className="relative group">
            <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-orange-400 group-focus-within:text-orange-600 transition-colors z-10">
              <FaSearch size={20} />
            </div>
            <input
              type="text"
              placeholder="Search by vendor or promo code..."
              className="w-full pl-12 pr-4 py-5 bg-white/90 backdrop-blur-md border-2 border-orange-100 rounded-2xl focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all duration-300 shadow-lg text-lg text-gray-700 placeholder-gray-400"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="loading loading-spinner loading-lg text-orange-500 mb-4"></div>
            <p className="text-gray-500 font-medium">Fetching best deals...</p>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl mb-8 animate-shake text-red-700 font-medium max-w-2xl mx-auto">
             {error}
          </div>
        )}

        {/* Content */}
        {!isLoading && !error && (
          <div className="space-y-8 animate-fadeIn">
            
            {filteredPrograms.length === 0 ? (
               <div className="text-center py-20 bg-white/60 backdrop-blur-lg rounded-3xl shadow-xl border border-white/40">
                  <FaTag className="mx-auto text-6xl text-orange-200 mb-4" />
                  <h3 className="text-2xl font-bold text-gray-700 mb-2">
                    {searchTerm ? 'No matching deals found' : 'No loyalty programs available'}
                  </h3>
                  <p className="text-gray-500">
                    {searchTerm ? 'Try a different search term.' : 'Check back later for new offers!'}
                  </p>
               </div>
            ) : (
               <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {filteredPrograms.map((program) => (
                    <div 
                      key={program._id} 
                      className="group bg-white rounded-2xl shadow-lg hover:shadow-2xl hover:shadow-orange-500/10 transform hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col border border-orange-100"
                    >
                      {/* Top Orange Strip */}
                      <div className="h-2 bg-gradient-to-r from-orange-400 to-amber-500" />
                      
                      <div className="p-6 flex-1 flex flex-col">
                        {/* Vendor Header */}
                        <div className="flex justify-between items-start mb-6">
                           <div className="flex items-center gap-3">
                              <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600 shadow-sm">
                                 <FaStore size={20} />
                              </div>
                              <div>
                                 <h3 className="font-bold text-gray-900 text-lg leading-tight line-clamp-1">
                                    {program.companyName || program.vendor?.username || 'Vendor'}
                                 </h3>
                                 <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold mt-1">Partner</p>
                              </div>
                           </div>
                           <div className="flex flex-col items-end">
                              <span className="text-3xl font-black text-orange-600">{program.discountRate}%</span>
                              <span className="text-xs font-bold text-orange-400 uppercase tracking-widest">OFF</span>
                           </div>
                        </div>

                        {/* Promo Code Box */}
                        <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-xl p-1 border border-orange-100 mb-6">
                           <div className="border border-dashed border-orange-300 rounded-lg p-3 flex justify-between items-center bg-white/50">
                              <div className="flex flex-col">
                                 <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Promo Code</span>
                                 <span className="font-mono font-bold text-xl text-gray-800 tracking-wide">{program.promoCode}</span>
                              </div>
                              <button
                                 onClick={() => copyPromoCode(program.promoCode, program._id)}
                                 className={`btn btn-sm border-0 transition-all ${
                                    copiedId === program._id 
                                    ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                                    : 'bg-white text-orange-600 hover:bg-orange-100 shadow-sm'
                                 }`}
                                 title="Copy Code"
                              >
                                 {copiedId === program._id ? <FaCheck /> : <FaCopy />}
                              </button>
                           </div>
                        </div>

                        {/* Terms */}
                        <div className="mt-auto">
                           <h4 className="text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
                              <FaTag size={12} className="text-orange-400" /> Offer Details
                           </h4>
                           <div className="bg-gray-50 rounded-xl p-4 text-sm text-gray-600 leading-relaxed max-h-32 overflow-y-auto scrollbar-thin scrollbar-thumb-orange-200">
                              {program.termsAndConditions}
                           </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-12 text-center">
                  <p className="text-gray-500 bg-white/50 backdrop-blur px-6 py-3 rounded-full inline-block text-sm border border-white/50 shadow-sm">
                    ✨ <strong>Tip:</strong> Click the copy button to save the promo code and use it at the store!
                  </p>
                </div>
               </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}