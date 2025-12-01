import express from 'express';
import {
  createPoll,
  getActivePolls,
  getPollById,
  submitVote,
  closePoll,
  deletePoll,
  getAllPolls,
  getVendorsForPoll
} from '../controllers/vendorPollController.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = express.Router();

// Get vendors for poll creation (Events Office / Admin only)
router.get(
  '/vendors',
  requireAuth,
  requireRoles('event_office', 'admin'),
  getVendorsForPoll
);

// Get all polls for management (Events Office / Admin only)
router.get(
  '/manage',
  requireAuth,
  requireRoles('event_office', 'admin'),
  getAllPolls
);

// Create a new poll (Events Office / Admin only)
router.post(
  '/',
  requireAuth,
  requireRoles('event_office', 'admin'),
  createPoll
);

// Get active polls (all authenticated users)
router.get(
  '/',
  requireAuth,
  getActivePolls
);

// Get a single poll by ID (all authenticated users)
router.get(
  '/:id',
  requireAuth,
  getPollById
);

// Submit or change a vote (Students, Staff, TAs, Professors, Events Office)
router.post(
  '/:id/vote',
  requireAuth,
  requireRoles('student', 'staff', 'ta', 'professor', 'event_office'),
  submitVote
);

// Close a poll manually (Events Office / Admin only)
router.patch(
  '/:id/close',
  requireAuth,
  requireRoles('event_office', 'admin'),
  closePoll
);

// Delete/cancel a poll (Events Office / Admin only)
router.delete(
  '/:id',
  requireAuth,
  requireRoles('event_office', 'admin'),
  deletePoll
);

export default router;
