import express from 'express';
import {
  applyToBazaar,
  getMyApplications,
  getBazaarApplications,
  updateApplicationStatus,
  cancelApplication,
} from '../controllers/bazaarApplicationController.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = express.Router();

// Vendor routes - apply to a bazaar
router.post(
  '/bazaars/:bazaarId/applications',
  requireAuth,
  requireRoles('vendor'),
  applyToBazaar
);

// Vendor routes - get my applications
router.get('/bazaars/applications/my', requireAuth, requireRoles('vendor'), getMyApplications);

// Vendor routes - cancel my application
router.delete(
  '/bazaars/applications/:applicationId',
  requireAuth,
  requireRoles('vendor'),
  cancelApplication
);

// Admin/Event Office routes - get all applications for a bazaar
router.get(
  '/bazaars/:bazaarId/applications',
  requireAuth,
  requireRoles('admin', 'event_office'),
  getBazaarApplications
);

// Admin/Event Office routes - update application status
router.patch(
  '/bazaars/applications/:applicationId',
  requireAuth,
  requireRoles('admin', 'event_office'),
  updateApplicationStatus
);

export default router;
