import EventEmitter from 'events';
import { PaymentReceipt } from '../models/PaymentReceipt.js';
import { sendPaymentReceipt as deliverVendorReceiptEmail } from './emailService.js';

const RECEIPT_EVENT = 'vendor-payment:issue-receipt';
const MAX_ATTEMPTS = Number(process.env.RECEIPT_EMAIL_MAX_ATTEMPTS || 3);
const RETRY_DELAY_MS = Number(process.env.RECEIPT_EMAIL_RETRY_DELAY_MS || 5000);

const receiptEmitter = new EventEmitter();
receiptEmitter.setMaxListeners(20);

receiptEmitter.on(RECEIPT_EVENT, (payload) => {
  queueMicrotask(async () => {
    try {
      await attemptReceiptSend(payload.receiptId, payload.reason || 'auto');
    } catch (error) {
      console.error('❌ paymentReceiptService: unhandled error during receipt send:', error);
    }
  });
});

async function attemptReceiptSend(receiptId, reason = 'auto') {
  const record = await PaymentReceipt.findById(receiptId);
  if (!record) {
    console.warn('⚠️ paymentReceiptService: receipt not found for send attempt', { receiptId });
    return;
  }

  if (record.status === 'sent') {
    return;
  }

  const nextAttempt = (record.attempts || 0) + 1;

  try {
    const details = { ...record.paymentDetails };
    details.amount = record.amount;
    details.paymentMethod = record.paymentMethod;
    details.paidAt = record.paidAt?.toISOString?.() || record.paidAt;
    details.receiptNumber = record.receiptNumber;

    await deliverVendorReceiptEmail(record.vendorEmail, record.vendorName, details);

    record.status = 'sent';
    record.sentAt = new Date();
    record.lastAttemptAt = new Date();
    record.attempts = nextAttempt;
    record.error = undefined;
    await record.save();

    console.log('✅ paymentReceiptService: receipt email delivered', {
      receiptId: record._id,
      receiptNumber: record.receiptNumber,
      attempts: record.attempts,
      reason
    });
  } catch (error) {
    record.status = nextAttempt >= MAX_ATTEMPTS ? 'failed' : 'pending';
    record.lastAttemptAt = new Date();
    record.attempts = nextAttempt;
    record.error = error?.message || 'Unknown error sending email';
    await record.save();

    console.error('❌ paymentReceiptService: receipt email failed', {
      receiptId: record._id,
      receiptNumber: record.receiptNumber,
      attempts: record.attempts,
      reason,
      error: record.error
    });

    if (record.status === 'pending') {
      const retryDelay = RETRY_DELAY_MS * nextAttempt;
      setTimeout(() => {
        receiptEmitter.emit(RECEIPT_EVENT, { receiptId: record._id, reason: 'retry' });
      }, retryDelay);
    }
  }
}

export async function queueVendorReceipt(payload, options = {}) {
  const {
    receiptNumber,
    applicationId,
    applicationType,
    vendorId,
    vendorEmail,
    vendorName,
    amount,
    currency = 'EGP',
    paymentMethod = 'Wallet',
    paidAt,
    paymentDetails,
    metadata = {}
  } = payload || {};

  if (!applicationId || !applicationType || !vendorId) {
    throw new Error('applicationId, applicationType and vendorId are required');
  }
  if (!vendorEmail) {
    throw new Error('vendorEmail is required');
  }
  if (!vendorName) {
    throw new Error('vendorName is required');
  }
  if (typeof amount !== 'number') {
    throw new Error('amount must be a number');
  }
  if (!paidAt) {
    throw new Error('paidAt is required');
  }
  if (!paymentDetails) {
    throw new Error('paymentDetails are required');
  }

  const normalizedDetails = {
    ...paymentDetails,
    amount,
    paymentMethod,
    paidAt: paidAt instanceof Date ? paidAt.toISOString() : paidAt,
    receiptNumber
  };

  const existing = await PaymentReceipt.findOne({ applicationId, applicationType });
  if (existing) {
    const alreadySent = existing.status === 'sent' && !options.force;
    if (alreadySent) {
      return { receipt: existing, triggered: false, reason: 'already-sent' };
    }

    existing.amount = amount;
    existing.currency = currency;
    existing.paymentMethod = paymentMethod;
    existing.paidAt = paidAt;
    existing.vendorEmail = vendorEmail.toLowerCase();
    existing.vendorName = vendorName;
    existing.receiptNumber = receiptNumber || existing.receiptNumber;
    existing.paymentDetails = normalizedDetails;
    existing.metadata = metadata;
    existing.status = 'pending';
    existing.error = undefined;
    existing.markModified('paymentDetails');
    existing.markModified('metadata');
    if (options.force) {
      existing.attempts = 0;
    }
    await existing.save();

    receiptEmitter.emit(RECEIPT_EVENT, { receiptId: existing._id, reason: options.force ? 'force-resend' : 'pending-resend' });
    return { receipt: existing, triggered: true, reason: 'updated' };
  }

  const record = await PaymentReceipt.create({
    receiptNumber,
    applicationId,
    applicationType,
    vendorId,
    vendorEmail: vendorEmail.toLowerCase(),
    vendorName,
    amount,
    currency,
    paymentMethod,
    paidAt,
    paymentDetails: normalizedDetails,
    metadata
  });

  receiptEmitter.emit(RECEIPT_EVENT, { receiptId: record._id, reason: 'new' });
  return { receipt: record, triggered: true, reason: 'created' };
}

export async function resendVendorReceiptById(receiptId) {
  const existing = await PaymentReceipt.findById(receiptId);
  if (!existing) {
    throw new Error('Receipt not found');
  }

  existing.status = 'pending';
  existing.error = undefined;
  existing.attempts = 0;
  await existing.save();

  receiptEmitter.emit(RECEIPT_EVENT, { receiptId: existing._id, reason: 'manual-resend' });
  return existing;
}

export async function getReceiptForApplication(applicationId, applicationType) {
  return PaymentReceipt.findOne({ applicationId, applicationType });
}

export const paymentReceiptEvents = receiptEmitter;
