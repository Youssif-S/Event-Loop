import VendorAttendeeId from '../models/VendorAttendeeId.js';
import { BazaarApplication } from '../models/BazaarApplication.js';
import { PlatformBoothApplication } from '../models/PlatformBoothApplication.js'; // Changed: added curly braces
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure multer storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads/attendee-ids');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'attendee-id-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|pdf/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only PDF, JPG, and PNG files are allowed. Maximum file size is 5MB'));
  }
};

export const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: fileFilter
});

// Check if vendor can upload IDs for an application
async function canUploadIds(vendorId, applicationId, applicationType) {
  let application;
  let event;

  if (applicationType === 'bazaar') {
    application = await BazaarApplication.findOne({
      _id: applicationId,
      vendorId: vendorId
    }).populate('bazaarId');

    if (!application) {
      return { allowed: false, reason: 'Application not found' };
    }

    event = application.bazaarId;

    // Check if approved
    if (application.status !== 'approved') {
      return { allowed: false, reason: 'Application must be approved first' };
    }

    // Check if paid
    if (application.paymentStatus !== 'paid') {
      return { allowed: false, reason: 'Participation fees must be paid before uploading IDs' };
    }

  } else if (applicationType === 'platform') {
    application = await PlatformBoothApplication.findOne({
      _id: applicationId,
      vendorId: vendorId
    });

    if (!application) {
      return { allowed: false, reason: 'Application not found' };
    }

    // Check if approved
    if (application.status !== 'approved') {
      return { allowed: false, reason: 'Application must be approved first' };
    }

    // Check if paid
    if (application.paymentStatus !== 'paid') {
      return { allowed: false, reason: 'Participation fees must be paid before uploading IDs' };
    }

    // Use startDate for platform booths
    event = { startAt: application.startDate };
  }

  // Check event hasn't started
  if (event && event.startAt && new Date(event.startAt) < new Date()) {
    return { allowed: false, reason: 'Cannot upload IDs after event has started' };
  }

  return { allowed: true, application };
}

// GET /api/vendor-attendee-ids/check/:applicationType/:applicationId
export async function checkCanUpload(req, res) {
  try {
    const { applicationType, applicationId } = req.params;
    const vendorId = req.user.id;

    const result = await canUploadIds(vendorId, applicationId, applicationType);
    res.json(result);
  } catch (error) {
    console.error('Check upload permission error:', error);
    res.status(500).json({ allowed: false, reason: 'Error checking permissions' });
  }
}

// POST /api/vendor-attendee-ids/:applicationType/:applicationId
export async function uploadAttendeeIds(req, res) {
  try {
    const { applicationType, applicationId } = req.params;
    const vendorId = req.user.id;
    const { attendees } = req.body;

    // Validate vendor role
    if (req.user.role !== 'vendor') {
      return res.status(403).json({ message: 'Only vendors can upload attendee IDs' });
    }

    // Check if vendor can upload
    const uploadCheck = await canUploadIds(vendorId, applicationId, applicationType);
    if (!uploadCheck.allowed) {
      return res.status(403).json({ message: uploadCheck.reason });
    }

    // Parse attendees
    let attendeesList = attendees;
    if (typeof attendees === 'string') {
      attendeesList = JSON.parse(attendees);
    }

    if (!Array.isArray(attendeesList) || attendeesList.length === 0) {
      return res.status(400).json({ message: 'At least one attendee is required' });
    }

    // Validate files match attendees
    if (!req.files || req.files.length !== attendeesList.length) {
      return res.status(400).json({ message: 'Each attendee must have a document upload' });
    }

    // Get event ID for bazaar applications
    let eventId = null;
    if (applicationType === 'bazaar' && uploadCheck.application) {
      eventId = uploadCheck.application.bazaarId?._id || uploadCheck.application.bazaarId;
    }

    // Create attendee ID records
    const savedAttendees = [];
    for (let i = 0; i < attendeesList.length; i++) {
      const attendee = attendeesList[i];
      const file = req.files[i];

      const attendeeRecord = await VendorAttendeeId.create({
        vendorId,
        applicationId,
        applicationType,
        eventId,
        individualName: attendee.individualName,
        idType: attendee.idType,
        idNumber: attendee.idNumber,
        documentPath: `/uploads/attendee-ids/${file.filename}`,
        documentOriginalName: file.originalname,
        documentMimeType: file.mimetype
      });

      savedAttendees.push(attendeeRecord);
    }

    res.status(201).json({
      message: `Successfully uploaded ${savedAttendees.length} attendee ID(s)`,
      attendees: savedAttendees
    });
  } catch (error) {
    console.error('Upload attendee IDs error:', error);
    // Clean up files on error
    if (req.files) {
      req.files.forEach(file => {
        fs.unlink(file.path, err => {
          if (err) console.error('Error deleting file:', err);
        });
      });
    }
    res.status(500).json({ message: error.message || 'Failed to upload attendee IDs' });
  }
}

// GET /api/vendor-attendee-ids/:applicationType/:applicationId
export async function getAttendeeIds(req, res) {
  try {
    const { applicationType, applicationId } = req.params;
    const vendorId = req.user.id;

    const attendees = await VendorAttendeeId.find({ 
      vendorId, 
      applicationId,
      applicationType 
    }).sort({ uploadedAt: -1 });

    res.json({
      count: attendees.length,
      attendees
    });
  } catch (error) {
    console.error('Get attendee IDs error:', error);
    res.status(500).json({ message: 'Failed to fetch attendee IDs' });
  }
}

// DELETE /api/vendor-attendee-ids/:attendeeId
export async function deleteAttendeeId(req, res) {
  try {
    const { attendeeId } = req.params;
    const vendorId = req.user.id;

    const attendee = await VendorAttendeeId.findOne({ _id: attendeeId, vendorId });
    
    if (!attendee) {
      return res.status(404).json({ message: 'Attendee ID not found' });
    }

    // Delete file with path traversal protection
    const uploadsDir = path.resolve(__dirname, '../../uploads/attendee-ids');
    const filePath = path.resolve(__dirname, '../../', attendee.documentPath);
    
    // Validate that the resolved path is within the expected directory
    if (filePath.startsWith(uploadsDir + path.sep) || filePath === uploadsDir) {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } else {
      console.warn(`Path traversal attempt detected: ${filePath}`);
      return res.status(400).json({ message: 'Invalid file path' });
    }

    await VendorAttendeeId.findByIdAndDelete(attendeeId);

    res.json({ message: 'Attendee ID deleted successfully' });
  } catch (error) {
    console.error('Delete attendee ID error:', error);
    res.status(500).json({ message: 'Failed to delete attendee ID' });
  }
}
