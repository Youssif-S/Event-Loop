import express from 'express';
import {
  getMyApplications,
  updateApplicationStatus,
  cancelApplication,
  confirmPayment,
  simulatePayment
} from '../controllers/bazaarApplicationController.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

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

// GET /api/bazaar-applications/my
router.get('/my', requireAuth, getMyApplications);

// POST /api/bazaar-applications/:applicationId/confirm-payment
router.post('/:applicationId/confirm-payment', requireAuth, requireEventOfficeOrAdmin, confirmPayment);

// PATCH /api/bazaar-applications/:applicationId
router.patch('/:applicationId', requireAuth, requireEventOfficeOrAdmin, updateApplicationStatus);

// DELETE /api/bazaar-applications/:applicationId
router.delete('/:applicationId', requireAuth, cancelApplication);

// Vendor simulates payment
router.post('/:applicationId/simulate-payment', requireAuth, requireRoles('vendor'), simulatePayment);

export default router;
