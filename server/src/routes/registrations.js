import { Router } from 'express';
import { 
  registerForEvent, 
  getEventRegistrations,
  cancelRegistration 
} from '../controllers/registrationController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

// Public route - register for an event
router.post('/events/:eventId/register', registerForEvent);

// Protected routes - require authentication
router.get('/events/:eventId/registrations', requireAuth, requireAdmin, getEventRegistrations);
router.delete('/registrations/:registrationId', requireAuth, cancelRegistration);

export default router;
