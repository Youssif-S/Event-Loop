import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { simulateVendorPayment } from '../controllers/vendorPaymentController.js';

const router = express.Router();

// POST /api/vendor/payment/simulate
router.post('/simulate', requireAuth, simulateVendorPayment);

export default router;
