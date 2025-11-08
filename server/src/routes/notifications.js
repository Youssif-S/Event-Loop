import express from 'express';
import { getUserNotifications, markNotificationRead, markAllNotificationsRead } from '../controllers/notificationController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// GET /api/notifications
router.get('/', requireAuth, getUserNotifications);

// POST /api/notifications/mark-read  { id }
router.post('/mark-read', requireAuth, markNotificationRead);

// POST /api/notifications/mark-all
router.post('/mark-all', requireAuth, markAllNotificationsRead);

export default router;
