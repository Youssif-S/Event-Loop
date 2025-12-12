import express from 'express';
import { 
  registerForEvent, 
  cancelRegistration, 
  getEventRegistrations,
  getMyRegistrations,
  checkScheduleConflict
} from '../controllers/registrationController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Check for schedule conflicts before registering
router.get('/event/:eventId/check-conflict', requireAuth, checkScheduleConflict);

// Register for a specific event
router.post('/event/:eventId', requireAuth, registerForEvent);

// Get current user's registrations
router.get('/my-registrations', requireAuth, getMyRegistrations);

// Cancel a registration
router.put('/:registrationId/cancel', requireAuth, cancelRegistration);

// Admin/organizer only - get all registrations for an event
router.get('/events/:eventId/registrations', requireAuth, requireAdmin, getEventRegistrations);

export default router;