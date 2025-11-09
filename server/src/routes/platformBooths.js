import express from 'express';
import {
  applyForPlatformBooth,
  getMyPlatformApplications,
  getAllPlatformApplications,
  updatePlatformApplicationStatus,
  cancelPlatformApplication,
  confirmPlatformPayment
} from '../controllers/platformBoothController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Middleware to check if user is admin or event_office
const requireEventOfficeOrAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  if (req.user.role !== 'admin' && req.user.role !== 'event_office') {
    return res.status(403).json({ message: 'Forbidden: Requires admin or event office role' });
  }
  next();
};

// More specific routes FIRST (before /apply and generic routes)
router.get('/applications/my', requireAuth, getMyPlatformApplications);

// --- Alias routes for Events Office frontend (fix 404) ---
// POST /api/events-office/platform-applications/:applicationId/confirm-payment
router.post(
  '/events-office/platform-applications/:applicationId/confirm-payment',
  requireAuth,
  requireEventOfficeOrAdmin,
  confirmPlatformPayment
);

// POST /api/events-office/platform-applications  { applicationId }
router.post(
  '/events-office/platform-applications',
  requireAuth,
  requireEventOfficeOrAdmin,
  (req, res, next) => {
    // Support calls that send applicationId in body
    const applicationId = req.body?.applicationId || req.body?.id;
    if (!applicationId) {
      return res.status(400).json({ message: 'applicationId is required in request body' });
    }
    // attach to params and forward to controller
    req.params = req.params || {};
    req.params.applicationId = applicationId;
    return confirmPlatformPayment(req, res, next);
  }
);

// Existing platform routes
router.post('/applications/:applicationId/confirm-payment', requireAuth, requireEventOfficeOrAdmin, confirmPlatformPayment);
router.get('/applications', requireAuth, requireEventOfficeOrAdmin, getAllPlatformApplications);
router.patch('/applications/:applicationId', requireAuth, requireEventOfficeOrAdmin, updatePlatformApplicationStatus);
router.delete('/applications/:applicationId', requireAuth, cancelPlatformApplication);

// Generic routes LAST
router.post('/apply', requireAuth, applyForPlatformBooth);

export default router;