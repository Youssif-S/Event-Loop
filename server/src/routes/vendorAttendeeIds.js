import express from 'express';
import { 
  uploadAttendeeIds, 
  getAttendeeIds, 
  deleteAttendeeId,
  checkCanUpload,
  upload 
} from '../controllers/vendorAttendeeIdController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Check if vendor can upload IDs
router.get('/check/:applicationType/:applicationId', requireAuth, checkCanUpload);

// Upload attendee IDs
router.post('/:applicationType/:applicationId', requireAuth, upload.array('documents', 10), uploadAttendeeIds);

// Get attendee IDs for an application
router.get('/:applicationType/:applicationId', requireAuth, getAttendeeIds);

// Delete an attendee ID
router.delete('/:attendeeId', requireAuth, deleteAttendeeId);

export default router;
