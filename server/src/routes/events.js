import express from 'express';
import { listEvents, getEvent, createBazaar, updateBazaar } from '../controllers/eventController.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = express.Router();

router.get('/', listEvents);
router.post('/', requireAuth, requireRoles('event_office','admin'), createBazaar);
router.get('/:id', getEvent);
router.patch('/:id', requireAuth, requireRoles('event_office','admin'), updateBazaar);

export default router;
