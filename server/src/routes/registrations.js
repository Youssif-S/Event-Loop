import { Router } from 'express';
import { 
  registerForEvent, 
  getEventRegistrations,
  cancelRegistration,
  getMyRegistrations
} from '../controllers/registrationController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

// Public route - register for an event
router.post('/events/:eventId/register', requireAuth, registerForEvent);

// Public route - get user's registrations by email
router.get('/registrations/my-registrations', requireAuth, getMyRegistrations);

// Protected routes - require authentication
router.get('/events/:eventId/registrations', requireAuth, requireAdmin, getEventRegistrations);
router.delete('/registrations/:registrationId', requireAuth, cancelRegistration);

export default router;
