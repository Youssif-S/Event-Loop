import mongoose from 'mongoose';

const AttendeeSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phoneNumber: {
    type: String,
    required: true,
    trim: true,
    validate: {
      validator: (value) => /^\d{11}$/.test(value),
      message: 'Phone number must be 11 digits'
    }
  },
  idType: { type: String, required: true, enum: ['nationalId', 'passport'] },
  idNumber: {
    type: String,
    required: true,
    trim: true,
    minlength: 8
  },
  notes: { type: String, default: '', trim: true },
  qrToken: { type: String },
  qrCodePath: { type: String },
  qrStatus: {
    type: String,
    enum: ['pending', 'generated', 'emailed'],
    default: 'pending'
  },
  qrGeneratedAt: { type: Date },
  qrEmailedAt: { type: Date }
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
