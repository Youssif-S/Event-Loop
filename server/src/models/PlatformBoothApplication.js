import mongoose from 'mongoose';

const platformBoothApplicationSchema = new mongoose.Schema({
  vendorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  attendees: [
    {
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true, lowercase: true },
    },
  ],
  duration: {
    type: Number, // in weeks
    required: true,
    min: 1,
    max: 4,
  },
  location: {
    area: { type: String, required: true }, // e.g., "North Wing", "South Plaza", "Main Corridor"
    coordinates: {
      x: { type: Number, required: true },
      y: { type: Number, required: true },
    },
  },
  boothSize: {
    type: String,
    enum: ['2x2', '4x4'],
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },
  paymentStatus: {
    type: String,
    enum: ['unpaid', 'paid', 'refunded'],
    default: 'unpaid',
  },
  paymentAmount: {
    type: Number,
    default: 0,
  },
  paidAt: {
    type: Date,
  },
  appliedAt: {
    type: Date,
    default: Date.now,
  },
  reviewedAt: {
    type: Date,
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  rejectionReason: {
    type: String,
  },
  // Approved booth start and end dates
  startDate: {
    type: Date,
  },
  endDate: {
    type: Date,
  },
  paymentDeadline: {
    type: Date
  },
  autoRejectedForPayment: {
    type: Boolean,
    default: false
  }
});

// Validation: attendees must have at least 1 and at most 5
platformBoothApplicationSchema.path('attendees').validate(function (value) {
  return value && value.length >= 1 && value.length <= 5;
}, 'Attendees must contain between 1 and 5 people');

// Index for efficient queries
platformBoothApplicationSchema.index({ vendorId: 1, status: 1 });
platformBoothApplicationSchema.index({ status: 1, appliedAt: 1 });

export const PlatformBoothApplication = mongoose.model(
  'PlatformBoothApplication',
  platformBoothApplicationSchema
);
