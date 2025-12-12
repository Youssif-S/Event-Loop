import mongoose from 'mongoose';

/**
 * TicketListing Model
 * Represents a ticket listed for resale on the marketplace
 */
const TicketListingSchema = new mongoose.Schema({
  // The registration being sold
  registrationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'EventRegistration',
    required: true
  },
  
  // The event this ticket is for
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  
  // Seller information
  sellerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  sellerEmail: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  sellerName: {
    type: String,
    required: true,
    trim: true
  },
  
  // Pricing
  originalPrice: {
    type: Number,
    required: true,
    min: 0
  },
  askingPrice: {
    type: Number,
    required: true,
    min: 0,
    validate: {
      validator: function(value) {
        return value <= this.originalPrice;
      },
      message: 'Asking price cannot exceed original ticket price'
    }
  },
  
  // Listing status
  status: {
    type: String,
    enum: ['active', 'sold', 'cancelled', 'expired'],
    default: 'active'
  },
  
  // Buyer information (populated when sold)
  buyerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  buyerEmail: {
    type: String,
    lowercase: true,
    trim: true,
    default: null
  },
  
  // Timestamps
  listedAt: {
    type: Date,
    default: Date.now
  },
  soldAt: {
    type: Date,
    default: null
  },
  cancelledAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Index for finding active listings for an event
TicketListingSchema.index({ eventId: 1, status: 1 });

// Index for finding a user's listings
TicketListingSchema.index({ sellerId: 1, status: 1 });

// Ensure only one active listing per registration
TicketListingSchema.index(
  { registrationId: 1 },
  { 
    unique: true, 
    partialFilterExpression: { status: 'active' },
    name: 'unique_active_listing_per_registration'
  }
);

export const TicketListing = mongoose.model('TicketListing', TicketListingSchema);
