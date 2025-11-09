import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import {
  submitApplication,
  getAllApplications,
  getMyApplications,
  approveApplication,
  rejectApplication,
  getApprovedPrograms,
  cancelParticipation
} from '../controllers/loyaltyProgramController.js';

const router = express.Router();

// Public route
router.get('/approved', getApprovedPrograms);

// Protected routes
router.post('/applications', requireAuth, submitApplication);
router.get('/applications/my', requireAuth, getMyApplications);
router.delete('/applications/:id', requireAuth, cancelParticipation);

// Admin/Events Office routes
router.get('/applications', requireAuth, getAllApplications);
router.put('/applications/:id/approve', requireAuth, approveApplication);
router.put('/applications/:id/reject', requireAuth, rejectApplication);

export default router;
