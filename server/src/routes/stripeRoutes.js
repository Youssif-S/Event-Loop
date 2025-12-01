import express from 'express';
import { 
  createTopUpIntent, 
  confirmTopUp, 
  getWalletInfo,
  createVendorPaymentIntent,
  confirmVendorPayment
} from '../controllers/stripeController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Create payment intent for wallet top-up
router.post('/create-topup-intent', requireAuth, createTopUpIntent);

// Confirm top-up and add funds to wallet
router.post('/confirm-topup', requireAuth, confirmTopUp);

// Get wallet balance and transactions
router.get('/wallet', requireAuth, getWalletInfo);

// Create payment intent for vendor payment (booth applications)
router.post('/create-vendor-payment-intent', requireAuth, createVendorPaymentIntent);

// Confirm vendor payment and update application
router.post('/confirm-vendor-payment', requireAuth, confirmVendorPayment);

export default router;