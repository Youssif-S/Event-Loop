import express from 'express';
import {
  applyToBazaar,
  getMyApplications,
  getBazaarApplications,
  updateApplicationStatus,
  cancelApplication,
  confirmPayment
} from '../controllers/bazaarApplicationController.js';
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

// Application routes (must be defined BEFORE /:bazaarId routes)
router.get('/applications/my', requireAuth, getMyApplications);
router.post('/applications/:applicationId/confirm-payment', requireAuth, requireEventOfficeOrAdmin, confirmPayment);
router.patch('/applications/:applicationId', requireAuth, requireEventOfficeOrAdmin, updateApplicationStatus);
router.delete('/applications/:applicationId', requireAuth, cancelApplication);

// Bazaar-specific routes
router.post('/:bazaarId/applications', requireAuth, applyToBazaar);
router.get('/:bazaarId/applications', requireAuth, requireEventOfficeOrAdmin, getBazaarApplications);

export default router;