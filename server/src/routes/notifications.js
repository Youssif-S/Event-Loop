import express from 'express';
import { getUserNotifications, markNotificationRead, markAllNotificationsRead, triggerReminders, debugUpcomingEvents } from '../controllers/notificationController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// GET /api/notifications
router.get('/', requireAuth, getUserNotifications);

// POST /api/notifications/mark-read  { id }
router.post('/mark-read', requireAuth, markNotificationRead);

// POST /api/notifications/mark-all
router.post('/mark-all', requireAuth, markAllNotificationsRead);

// POST /api/notifications/trigger-reminders (admin only - for testing)
router.post('/trigger-reminders', requireAuth, requireAdmin, triggerReminders);

// GET /api/notifications/debug-events (admin only - for debugging)
router.get('/debug-events', requireAuth, requireAdmin, debugUpcomingEvents);

export default router;
