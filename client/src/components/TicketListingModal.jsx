import React, { useState } from 'react';
import { FaTicketAlt, FaTimes, FaDollarSign, FaExclamationTriangle } from 'react-icons/fa';

/**
 * Modal for listing a ticket for resale
 */
const TicketListingModal = ({ 
  isOpen, 
  onClose, 
  onSubmit, 
  eventTitle, 
  originalPrice, 
  isLoading = false 
}) => {
  const [askingPrice, setAskingPrice] = useState(originalPrice || 0);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const price = parseFloat(askingPrice);
    
    if (isNaN(price) || price < 0) {
      setError('Please enter a valid price');
      return;
    }

    if (price > originalPrice) {
      setError(`Price cannot exceed the original ticket price of ${originalPrice} EGP`);
      return;
    }

    onSubmit(price);
  };

  const handlePriceChange = (e) => {
    const value = e.target.value;
    // Allow empty string for user to type
    if (value === '') {
      setAskingPrice('');
      return;
    }
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue >= 0) {
      setAskingPrice(numValue);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-500 to-orange-500 p-6 text-white">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-white/20 rounded-xl">
                <FaTicketAlt size={24} />
              </div>
              <div>
                <h2 className="text-xl font-bold">Sell Your Ticket</h2>
                <p className="text-white/80 text-sm mt-1">List on the marketplace</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              disabled={isLoading}
            >
              <FaTimes size={20} />
            </button>
          </div>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6">
          {/* Event Info */}
          <div className="mb-6 p-4 bg-gray-50 rounded-xl">
            <p className="text-sm text-gray-500 mb-1">Event</p>
            <p className="font-semibold text-gray-800">{eventTitle}</p>
            <p className="text-sm text-gray-500 mt-2">
              Original Price: <span className="font-medium text-gray-700">{originalPrice} EGP</span>
            </p>
          </div>

          {/* Price Input */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Your Asking Price (EGP)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <FaDollarSign className="text-gray-400" />
              </div>
              <input
                type="number"
                min="0"
                max={originalPrice}
                step="0.01"
                value={askingPrice}
                onChange={handlePriceChange}
                className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-amber-500 focus:ring-2 focus:ring-amber-200 transition-all text-lg font-medium"
                placeholder="Enter price"
                disabled={isLoading}
              />
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Maximum price: {originalPrice} EGP (no markup allowed)
            </p>
          </div>

          {/* Quick Price Buttons */}
          <div className="mb-6">
            <p className="text-sm text-gray-500 mb-2">Quick set:</p>
            <div className="flex gap-2 flex-wrap">
              {[100, 75, 50, 25].map(percent => {
                const price = Math.round(originalPrice * percent / 100);
                return (
                  <button
                    key={percent}
                    type="button"
                    onClick={() => setAskingPrice(price)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                      askingPrice === price 
                        ? 'bg-amber-500 text-white' 
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                    disabled={isLoading}
                  >
                    {percent}% ({price} EGP)
                  </button>
                );
              })}
            </div>
          </div>

          {/* Warning */}
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl flex gap-3">
            <FaExclamationTriangle className="text-amber-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-amber-800">
              <p className="font-medium mb-1">Before listing:</p>
              <ul className="list-disc list-inside space-y-1 text-amber-700">
                <li>Your ticket will be visible to all eligible users</li>
                <li>Once sold, the ticket transfers to the buyer</li>
                <li>Payment goes directly to your wallet</li>
                <li>You can cancel the listing anytime before it sells</li>
              </ul>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 px-4 bg-gray-100 text-gray-700 rounded-xl font-medium hover:bg-gray-200 transition-all"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-3 px-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-bold hover:shadow-lg transition-all disabled:opacity-50"
              disabled={isLoading || askingPrice === '' || parseFloat(askingPrice) < 0}
            >
              {isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Listing...
                </span>
              ) : (
                `List for ${askingPrice || 0} EGP`
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TicketListingModal;
