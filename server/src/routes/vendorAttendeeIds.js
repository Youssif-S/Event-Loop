import express from 'express';
import { generateAttendeeQrCodes } from '../controllers/applicationQrController.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = express.Router();

router.post(
  '/:applicationType/:applicationId/generate-qr',
  requireAuth,
  requireRoles('event_office', 'admin'),
  generateAttendeeQrCodes
);

export default router;
