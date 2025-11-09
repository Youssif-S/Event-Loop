import mongoose from 'mongoose';

const AttendeeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true }
}, { _id: false });

const BazaarApplicationSchema = new mongoose.Schema({
  bazaarId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Event', 
    required: true 
  },
  vendorId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true 
  },
  attendees: {
    type: [AttendeeSchema],
    validate: {
      validator: function(v) {
        return v.length > 0 && v.length <= 5;
      },
      message: 'Must have between 1 and 5 attendees'
    },
    required: true
  },
  boothSize: {
    type: String,
    enum: ['2x2', '4x4'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  paymentStatus: {
    type: String,
    enum: ['unpaid', 'paid', 'refunded'],
    default: 'unpaid'
  },
  paymentAmount: {
    type: Number,
    default: 0
  },
  paidAt: {
    type: Date
  },
  appliedAt: { 
    type: Date, 
    default: () => new Date() 
  },
  reviewedAt: { type: Date },
  reviewedBy: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User' 
  },
  rejectionReason: { type: String },
  paymentDeadline: {
    type: Date
  },
  autoRejectedForPayment: {
    type: Boolean,
    default: false
  }
});

// Compound index to prevent duplicate applications
BazaarApplicationSchema.index({ bazaarId: 1, vendorId: 1 }, { unique: true });

export const BazaarApplication = mongoose.model('BazaarApplication', BazaarApplicationSchema);
