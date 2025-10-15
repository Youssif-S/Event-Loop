import { Router } from 'express';
import {
  getAllSessions,
  createSession,
  updateSession,
  deleteSession,
  bookSession,
  seedDatabase,
} from '../controllers/GymSessionController.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = Router();

// Public read access
router.get('/', getAllSessions);

// Seeder route (can be protected if desired)
router.post('/seed', seedDatabase);

// Protected write operations
router.post('/', requireAuth, requireRoles('event_office', 'admin'), createSession);
router.post('/:id/book', requireAuth, bookSession);
router.put('/:id', requireAuth, requireRoles('event_office', 'admin'), updateSession);
router.delete('/:id', requireAuth, requireRoles('event_office', 'admin'), deleteSession);

export default router;
