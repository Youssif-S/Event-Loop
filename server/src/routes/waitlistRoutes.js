import express from 'express';
import {
  joinWaitlist,
  leaveWaitlist,
  getWaitlistPosition,
  getEventWaitlist,
  clearExpiredWaitlists
} from '../controllers/waitlistController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// User routes
router.post('/events/:eventId/join', requireAuth, joinWaitlist);
router.delete('/events/:eventId/leave', requireAuth, leaveWaitlist);
router.get('/events/:eventId/position', requireAuth, getWaitlistPosition);

// Admin/organizer routes
router.get('/events/:eventId', requireAuth, requireAdmin, getEventWaitlist);

// Admin route to manually clear expired waitlists (also runs via cron)
router.post('/clear-expired', requireAuth, requireAdmin, async (req, res) => {
  try {
    const result = await clearExpiredWaitlists();
    res.json({
      message: 'Expired waitlists cleared',
      ...result
    });
  } catch (error) {
    res.status(500).json({ message: 'Error clearing expired waitlists' });
  }
});

export default router;
