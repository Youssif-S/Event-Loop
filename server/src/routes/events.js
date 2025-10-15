import express from 'express';
import { listEvents, getEvent, createEvent, updateEvent, deleteEvent } from '../controllers/eventController.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = express.Router();

router.get('/', listEvents);
router.post('/', requireAuth, requireRoles('event_office','admin'), createEvent);
router.get('/:id', getEvent);
router.patch('/:id', requireAuth, requireRoles('event_office','admin'), updateEvent);
router.delete('/:id', requireAuth, requireRoles('event_office','admin'), deleteEvent);

export default router;
