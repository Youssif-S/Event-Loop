import React from 'react';
import { FaTicketAlt, FaUser, FaClock, FaShoppingCart } from 'react-icons/fa';

/**
 * Card component for displaying a resale ticket listing
 */
const ResaleTicketCard = ({ 
  listing, 
  onPurchase, 
  isPurchasing = false,
  userBalance = 0,
  isOwnListing = false
}) => {
  const { _id, askingPrice, originalPrice, sellerName, listedAt } = listing;
  
  const discount = originalPrice > 0 
    ? Math.round((1 - askingPrice / originalPrice) * 100) 
    : 0;

  const canAfford = userBalance >= askingPrice;
  const formattedDate = new Date(listedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });

  return (
    <div className="bg-white border-2 border-gray-100 rounded-xl p-4 hover:border-amber-200 hover:shadow-md transition-all">
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-amber-100 rounded-lg">
            <FaTicketAlt className="text-amber-600" size={16} />
          </div>
          <div>
            <p className="font-bold text-lg text-gray-800">
              {askingPrice} EGP
            </p>
            {discount > 0 && (
              <p className="text-xs text-green-600 font-medium">
                {discount}% off original price
              </p>
            )}
          </div>
        </div>
        
        {discount > 0 && (
          <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-full">
            SAVE {originalPrice - askingPrice} EGP
          </span>
        )}
      </div>

      <div className="space-y-2 mb-4 text-sm text-gray-600">
        <div className="flex items-center gap-2">
          <FaUser className="text-gray-400" size={12} />
          <span>Sold by: {sellerName?.split(' ')[0] || 'User'}***</span>
        </div>
        <div className="flex items-center gap-2">
          <FaClock className="text-gray-400" size={12} />
          <span>Listed: {formattedDate}</span>
        </div>
      </div>

      {isOwnListing ? (
        <div className="py-2 px-4 bg-gray-100 text-gray-500 rounded-lg text-center text-sm font-medium">
          This is your listing
        </div>
      ) : (
        <button
          onClick={() => onPurchase(_id)}
          disabled={isPurchasing || !canAfford}
          className={`w-full py-2.5 px-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all ${
            canAfford
              ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:shadow-lg hover:-translate-y-0.5'
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
        >
          {isPurchasing ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Processing...
            </>
          ) : !canAfford ? (
            <>
              Insufficient Balance
            </>
          ) : (
            <>
              <FaShoppingCart size={14} />
              Buy Now
            </>
          )}
        </button>
      )}

      {!canAfford && !isOwnListing && (
        <p className="text-xs text-center text-gray-500 mt-2">
          Need {askingPrice - userBalance} EGP more
        </p>
      )}
    </div>
  );
};

export default ResaleTicketCard;
