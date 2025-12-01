import express from 'express';
import multer from 'multer';
import {
  uploadAttendeeIdDocument,
  deleteAttendeeIdDocument,
  getAttendeeIdDocument,
  getVendorDocument,
  getVendorDocumentInfo,
  getApplicationAttendeesWithDocs
} from '../controllers/documentController.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = express.Router();

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit per file
    files: 2 // Max 2 files at a time
  },
  fileFilter: (req, file, cb) => {
    // Accept images and PDFs
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images (JPEG, PNG, GIF, WebP) and PDFs are allowed.'));
    }
  }
});

// =====================
// Vendor Routes (upload/delete their own documents)
// =====================

// Upload attendee ID documents (vendor only)
router.post(
  '/attendee-ids/:applicationType/:applicationId/:attendeeId',
  requireAuth,
  requireRoles('vendor'),
  upload.array('idDocuments', 2),
  uploadAttendeeIdDocument
);

// Delete attendee ID document (vendor only)
router.delete(
  '/attendee-ids/:applicationType/:applicationId/:attendeeId/:documentId',
  requireAuth,
  requireRoles('vendor'),
  deleteAttendeeIdDocument
);

// =====================
// Admin/Events Office Routes (view/download documents)
// =====================

// Get attendee ID document (view or download)
router.get(
  '/attendee-ids/:applicationType/:applicationId/:attendeeId/:documentId',
  requireAuth,
  requireRoles('admin', 'event_office'),
  getAttendeeIdDocument
);

// Get all attendees with document metadata for an application
router.get(
  '/attendee-ids/:applicationType/:applicationId',
  requireAuth,
  requireRoles('admin', 'event_office'),
  getApplicationAttendeesWithDocs
);

// Get vendor document (tax card or logo)
router.get(
  '/vendor/:vendorId/:documentType',
  requireAuth,
  requireRoles('admin', 'event_office'),
  getVendorDocument
);

// Get vendor document info (metadata only)
router.get(
  '/vendor/:vendorId',
  requireAuth,
  requireRoles('admin', 'event_office'),
  getVendorDocumentInfo
);

export default router;
