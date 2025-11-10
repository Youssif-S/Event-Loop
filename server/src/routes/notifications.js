import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { 
  getNotifications, 
  markAsRead, 
  markAllAsRead 
} from '../controllers/notificationController.js';

const router = Router();

// All notification routes require authentication
router.get('/', requireAuth, getNotifications);
router.patch('/:id/read', requireAuth, markAsRead);
router.patch('/mark-all-read', requireAuth, markAllAsRead);

export default router;
