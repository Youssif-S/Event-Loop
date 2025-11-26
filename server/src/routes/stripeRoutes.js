import express from 'express';
import { 
  createTopUpIntent, 
  confirmTopUp, 
  getWalletInfo 
} from '../controllers/stripeController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Create payment intent for wallet top-up
router.post('/create-topup-intent', requireAuth, createTopUpIntent);

// Confirm top-up and add funds to wallet
router.post('/confirm-topup', requireAuth, confirmTopUp);

// Get wallet balance and transactions
router.get('/wallet', requireAuth, getWalletInfo);

export default router;