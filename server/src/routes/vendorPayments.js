import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { simulateVendorPayment, resendVendorReceipt } from '../controllers/vendorPaymentController.js';

const router = express.Router();

// POST /api/vendor/payment/simulate
router.post('/simulate', requireAuth, simulateVendorPayment);

// POST /api/vendor/payment/:applicationId/resend
router.post('/:applicationId/resend', requireAuth, resendVendorReceipt);

export default router;
