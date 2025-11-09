import mongoose from 'mongoose';

const loyaltyProgramApplicationSchema = new mongoose.Schema({
  vendor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  companyName: {
    type: String,
    required: true
  },
  discountRate: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  promoCode: {
    type: String,
    required: true,
    trim: true,
    maxlength: 50
  },
  termsAndConditions: {
    type: String,
    required: true,
    maxlength: 2000
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedAt: {
    type: Date
  },
  rejectionReason: {
    type: String
  }
}, {
  timestamps: true
});

// Index for faster queries
loyaltyProgramApplicationSchema.index({ vendor: 1, status: 1 });
loyaltyProgramApplicationSchema.index({ status: 1, createdAt: -1 });

const LoyaltyProgramApplication = mongoose.model('LoyaltyProgramApplication', loyaltyProgramApplicationSchema);

export default LoyaltyProgramApplication;
