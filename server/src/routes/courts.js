import { Router } from 'express';
import { listCourts, getCourtById, reserveCourt } from '../controllers/courtController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, listCourts);
router.get('/:id', requireAuth, getCourtById);
router.post('/:id/reserve', requireAuth, reserveCourt);

export default router;
