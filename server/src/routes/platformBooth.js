import express from 'express';
import {
  applyForPlatformBooth,
  getMyPlatformApplications,
  getAllPlatformApplications,
  updatePlatformApplicationStatus,
  cancelPlatformApplication,
  confirmPlatformPayment,
  simulatePlatformPayment
} from '../controllers/platformBoothController.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = express.Router();

// Vendor routes - apply for platform booth
router.post(
  '/platform-booth/applications',
  requireAuth,
  requireRoles('vendor'),
  applyForPlatformBooth
);

// Vendor routes - get my platform booth applications
router.get(
  '/platform-booth/applications/my',
  requireAuth,
  requireRoles('vendor'),
  getMyPlatformApplications
);

// Vendor routes - cancel my platform booth application
router.delete(
  '/platform-booth/applications/:applicationId',
  requireAuth,
  requireRoles('vendor'),
  cancelPlatformApplication
);

// Vendor simulates payment
router.post(
  '/platform-booth/applications/:applicationId/simulate-payment',
  requireAuth,
  requireRoles('vendor'),
  simulatePlatformPayment
);

// Admin/Event Office routes - get all platform booth applications
router.get(
  '/platform-booth/applications',
  requireAuth,
  requireRoles('admin', 'event_office'),
  getAllPlatformApplications
);

// Admin/Event Office routes - update platform booth application status
router.patch(
  '/platform-booth/applications/:applicationId',
  requireAuth,
  requireRoles('admin', 'event_office'),
  updatePlatformApplicationStatus
);

// Admin/Event Office routes - confirm payment
router.post(
  '/platform-booth/applications/:applicationId/confirm-payment',
  requireAuth,
  requireRoles('admin', 'event_office'),
  confirmPlatformPayment
);

export default router;
