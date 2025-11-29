import mongoose from 'mongoose';

const paymentReceiptSchema = new mongoose.Schema(
  {
    receiptNumber: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    applicationType: {
      type: String,
      enum: ['bazaar', 'platform'],
      required: true
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    vendorEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true
    },
    vendorName: {
      type: String,
      required: true
    },
    amount: {
      type: Number,
      required: true
    },
    currency: {
      type: String,
      default: 'EGP'
    },
    paymentMethod: {
      type: String,
      default: 'Wallet'
    },
    paidAt: {
      type: Date,
      required: true
    },
    status: {
      type: String,
      enum: ['pending', 'sent', 'failed'],
      default: 'pending'
    },
    sentAt: {
      type: Date
    },
    attempts: {
      type: Number,
      default: 0
    },
    lastAttemptAt: {
      type: Date
    },
    error: {
      type: String
    },
    paymentDetails: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed
    }
  },
  {
    timestamps: true
  }
);

paymentReceiptSchema.index(
  {
    applicationId: 1,
    applicationType: 1
  },
  {
    unique: true,
    name: 'unique_application_receipt'
  }
);

export const PaymentReceipt = mongoose.model('PaymentReceipt', paymentReceiptSchema);

export default PaymentReceipt;
