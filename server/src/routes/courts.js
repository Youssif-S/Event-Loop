import { Router } from 'express';
import { listCourts, reserveCourt } from '../controllers/courtController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', listCourts);
router.post('/:id/reserve', requireAuth, reserveCourt);

export default router;
