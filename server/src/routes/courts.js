import express from 'express';
import { getCourts, reserveCourt, getCourtById } from '../controllers/courts.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Public route - anyone can view courts
router.get('/', getCourts);
// Get a specific court by ID
router.get('/:id', getCourtById);

// Protected route - only authenticated users can reserve courts
router.post('/:courtId/reserve', protect, reserveCourt);

export default router;
