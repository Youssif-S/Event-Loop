import { BazaarApplication } from '../models/BazaarApplication.js';
import { PlatformBoothApplication } from '../models/PlatformBoothApplication.js';
import { User } from '../models/User.js';

// Upload attendee ID documents
export async function uploadAttendeeIdDocument(req, res, next) {
  try {
    const { applicationType, applicationId, attendeeId } = req.params;
    const vendorId = req.user.id;

    // Validate application type
    if (!['bazaar', 'platform'].includes(applicationType)) {
      return res.status(400).json({ message: 'Invalid application type' });
    }

    // Get the application
    const Model = applicationType === 'bazaar' ? BazaarApplication : PlatformBoothApplication;
    const application = await Model.findById(applicationId);

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    // Verify ownership
    if (application.vendorId.toString() !== vendorId) {
      return res.status(403).json({ message: 'Not authorized to modify this application' });
    }

    // Find the attendee
    const attendee = application.attendees.id(attendeeId);
    if (!attendee) {
      return res.status(404).json({ message: 'Attendee not found' });
    }

    // Check if files were uploaded
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' });
    }

    // Limit to 2 documents per attendee
    const currentDocCount = attendee.idDocuments?.length || 0;
    const newDocCount = req.files.length;
    
    if (currentDocCount + newDocCount > 2) {
      return res.status(400).json({ 
        message: `Cannot upload ${newDocCount} files. Attendee already has ${currentDocCount} documents. Maximum is 2.` 
      });
    }

    // Add new documents
    const labels = ['front', 'back'];
    req.files.forEach((file, index) => {
      attendee.idDocuments.push({
        filename: file.originalname,
        contentType: file.mimetype,
        data: file.buffer,
        uploadedAt: new Date(),
        label: labels[currentDocCount + index] || 'front'
      });
    });

    await application.save();

    // Return response without the actual file data
    const sanitizedAttendee = {
      _id: attendee._id,
      name: attendee.name,
      email: attendee.email,
      idDocuments: attendee.idDocuments.map(doc => ({
        _id: doc._id,
        filename: doc.filename,
        contentType: doc.contentType,
        label: doc.label,
        uploadedAt: doc.uploadedAt
      }))
    };

    return res.json({
      message: 'Documents uploaded successfully',
      attendee: sanitizedAttendee
    });
  } catch (err) {
    next(err);
  }
}

// Delete an attendee ID document
export async function deleteAttendeeIdDocument(req, res, next) {
  try {
    const { applicationType, applicationId, attendeeId, documentId } = req.params;
    const vendorId = req.user.id;

    if (!['bazaar', 'platform'].includes(applicationType)) {
      return res.status(400).json({ message: 'Invalid application type' });
    }

    const Model = applicationType === 'bazaar' ? BazaarApplication : PlatformBoothApplication;
    const application = await Model.findById(applicationId);

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (application.vendorId.toString() !== vendorId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    const attendee = application.attendees.id(attendeeId);
    if (!attendee) {
      return res.status(404).json({ message: 'Attendee not found' });
    }

    const docIndex = attendee.idDocuments.findIndex(d => d._id.toString() === documentId);
    if (docIndex === -1) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Don't allow deletion if it would leave attendee with 0 documents (after application is submitted)
    if (attendee.idDocuments.length <= 1 && application.status !== 'pending') {
      return res.status(400).json({ message: 'Cannot delete the only document. At least one ID document is required.' });
    }

    attendee.idDocuments.splice(docIndex, 1);
    await application.save();

    return res.json({ message: 'Document deleted successfully' });
  } catch (err) {
    next(err);
  }
}

// Get attendee ID document (Admin/Events Office only)
export async function getAttendeeIdDocument(req, res, next) {
  try {
    const { applicationType, applicationId, attendeeId, documentId } = req.params;

    if (!['bazaar', 'platform'].includes(applicationType)) {
      return res.status(400).json({ message: 'Invalid application type' });
    }

    const Model = applicationType === 'bazaar' ? BazaarApplication : PlatformBoothApplication;
    const application = await Model.findById(applicationId);

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    const attendee = application.attendees.id(attendeeId);
    if (!attendee) {
      return res.status(404).json({ message: 'Attendee not found' });
    }

    const document = attendee.idDocuments.id(documentId);
    if (!document) {
      return res.status(404).json({ message: 'Document not found' });
    }

    // Set headers for download/view
    const disposition = req.query.download === 'true' ? 'attachment' : 'inline';
    res.set({
      'Content-Type': document.contentType,
      'Content-Disposition': `${disposition}; filename="${document.filename}"`,
      'Content-Length': document.data.length
    });

    return res.send(document.data);
  } catch (err) {
    next(err);
  }
}

// Get vendor document (tax card or logo) - Admin/Events Office only
export async function getVendorDocument(req, res, next) {
  try {
    const { vendorId, documentType } = req.params;

    if (!['taxCard', 'logo'].includes(documentType)) {
      return res.status(400).json({ message: 'Invalid document type. Must be taxCard or logo.' });
    }

    const vendor = await User.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    if (vendor.role !== 'vendor') {
      return res.status(400).json({ message: 'User is not a vendor' });
    }

    const document = vendor[documentType];
    if (!document || !document.data) {
      return res.status(404).json({ message: `${documentType} not uploaded` });
    }

    const disposition = req.query.download === 'true' ? 'attachment' : 'inline';
    res.set({
      'Content-Type': document.contentType,
      'Content-Disposition': `${disposition}; filename="${document.filename}"`,
      'Content-Length': document.data.length
    });

    return res.send(document.data);
  } catch (err) {
    next(err);
  }
}

// Get vendor info with document metadata (not actual data)
export async function getVendorDocumentInfo(req, res, next) {
  try {
    const { vendorId } = req.params;

    const vendor = await User.findById(vendorId).select('companyName email taxCard.filename taxCard.contentType taxCard.uploadedAt logo.filename logo.contentType logo.uploadedAt');
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    return res.json({
      _id: vendor._id,
      companyName: vendor.companyName,
      email: vendor.email,
      taxCard: vendor.taxCard ? {
        filename: vendor.taxCard.filename,
        contentType: vendor.taxCard.contentType,
        uploadedAt: vendor.taxCard.uploadedAt,
        hasDocument: true
      } : { hasDocument: false },
      logo: vendor.logo ? {
        filename: vendor.logo.filename,
        contentType: vendor.logo.contentType,
        uploadedAt: vendor.logo.uploadedAt,
        hasDocument: true
      } : { hasDocument: false }
    });
  } catch (err) {
    next(err);
  }
}

// Get all attendees with document metadata for an application
export async function getApplicationAttendeesWithDocs(req, res, next) {
  try {
    const { applicationType, applicationId } = req.params;

    if (!['bazaar', 'platform'].includes(applicationType)) {
      return res.status(400).json({ message: 'Invalid application type' });
    }

    const Model = applicationType === 'bazaar' ? BazaarApplication : PlatformBoothApplication;
    const application = await Model.findById(applicationId)
      .populate('vendorId', 'companyName email');

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    const attendeesWithDocs = application.attendees.map(attendee => ({
      _id: attendee._id,
      name: attendee.name,
      email: attendee.email,
      phoneNumber: attendee.phoneNumber,
      idType: attendee.idType,
      idNumber: attendee.idNumber,
      notes: attendee.notes,
      idDocuments: attendee.idDocuments.map(doc => ({
        _id: doc._id,
        filename: doc.filename,
        contentType: doc.contentType,
        label: doc.label,
        uploadedAt: doc.uploadedAt
      }))
    }));

    return res.json({
      applicationId: application._id,
      vendor: {
        _id: application.vendorId._id,
        companyName: application.vendorId.companyName,
        email: application.vendorId.email
      },
      attendees: attendeesWithDocs
    });
  } catch (err) {
    next(err);
  }
}
