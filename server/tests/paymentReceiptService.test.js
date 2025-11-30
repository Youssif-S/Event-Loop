import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { queueVendorReceipt, paymentReceiptEvents } from '../src/services/paymentReceiptService.js';
import { PaymentReceipt } from '../src/models/PaymentReceipt.js';

const RECEIPT_EVENT = 'vendor-payment:issue-receipt';

let originalListeners = [];
let originalMethods = {};

beforeEach(() => {
  originalListeners = paymentReceiptEvents.listeners(RECEIPT_EVENT);
  paymentReceiptEvents.removeAllListeners(RECEIPT_EVENT);

  originalMethods = {
    findOne: PaymentReceipt.findOne,
    create: PaymentReceipt.create,
    findById: PaymentReceipt.findById
  };
});

afterEach(() => {
  paymentReceiptEvents.removeAllListeners(RECEIPT_EVENT);
  for (const listener of originalListeners) {
    paymentReceiptEvents.on(RECEIPT_EVENT, listener);
  }

  PaymentReceipt.findOne = originalMethods.findOne;
  PaymentReceipt.create = originalMethods.create;
  PaymentReceipt.findById = originalMethods.findById;
});

test('queueVendorReceipt persists new receipt and emits event', async () => {
  const emitted = [];
  paymentReceiptEvents.on(RECEIPT_EVENT, (payload) => emitted.push(payload));

  PaymentReceipt.findOne = async () => null;
  PaymentReceipt.create = async (doc) => ({
    ...doc,
    _id: 'test-receipt-id',
    status: 'pending'
  });

  const result = await queueVendorReceipt({
    receiptNumber: 'REC-TEST-1',
    applicationId: 'app-1',
    applicationType: 'bazaar',
    vendorId: 'vendor-1',
    vendorEmail: 'vendor@example.com',
    vendorName: 'Test Vendor',
    amount: 250,
    currency: 'EGP',
    paymentMethod: 'Simulated Payment',
    paidAt: new Date('2025-01-01T10:00:00.000Z'),
    paymentDetails: {
      applicationType: 'bazaar',
      eventName: 'Winter Bazaar',
      receiptNumber: 'REC-TEST-1'
    }
  });

  assert.equal(result.receipt._id, 'test-receipt-id');
  assert.equal(result.triggered, true);
  assert.equal(emitted.length, 1);
  assert.deepEqual(emitted[0], { receiptId: 'test-receipt-id', reason: 'new' });
});

test('queueVendorReceipt skips send when receipt already sent', async () => {
  const emitted = [];
  paymentReceiptEvents.on(RECEIPT_EVENT, (payload) => emitted.push(payload));

  PaymentReceipt.findOne = async () => ({
    _id: 'existing-id',
    status: 'sent'
  });

  PaymentReceipt.create = async () => {
    throw new Error('create should not be called when receipt exists');
  };

  const result = await queueVendorReceipt({
    receiptNumber: 'REC-TEST-2',
    applicationId: 'app-2',
    applicationType: 'platform',
    vendorId: 'vendor-2',
    vendorEmail: 'vendor2@example.com',
    vendorName: 'Another Vendor',
    amount: 500,
    currency: 'EGP',
    paymentMethod: 'Simulated Payment',
    paidAt: new Date('2025-02-01T12:00:00.000Z'),
    paymentDetails: {
      applicationType: 'platform',
      eventName: 'Platform Booth',
      receiptNumber: 'REC-TEST-2'
    }
  });

  assert.equal(result.triggered, false);
  assert.equal(result.reason, 'already-sent');
  assert.equal(emitted.length, 0);
});
