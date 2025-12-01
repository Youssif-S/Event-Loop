import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { BazaarApplication } from '../models/BazaarApplication.js';
import { PlatformBoothApplication } from '../models/PlatformBoothApplication.js';
import { generateQrCodeImage, getQrFolderAbsolutePath } from '../services/qrService.js';
import { sendVendorAndAttendeeQrEmails } from '../services/emailService.js';

function formatVendorName(vendorDoc) {
  if (!vendorDoc) return 'Valued Vendor';
  if (vendorDoc.name) return vendorDoc.name;
  const fullName = [vendorDoc.firstName, vendorDoc.lastName].filter(Boolean).join(' ');
  if (fullName) return fullName;
  if (vendorDoc.companyName) return vendorDoc.companyName;
  return vendorDoc.email || 'Valued Vendor';
}

function buildEventInfo(applicationType, applicationDoc, eventDoc) {
  if (applicationType === 'bazaar' && eventDoc) {
    return {
      title: eventDoc.title || 'Bazaar',
      location: eventDoc.location || 'On Campus',
      startAt: eventDoc.startAt,
      endAt: eventDoc.endAt
    };
  }

  if (applicationType === 'platform' && applicationDoc) {
    const location = applicationDoc.location
      ? `${applicationDoc.location.area || 'Platform Area'} (X: ${applicationDoc.location.coordinates?.x}, Y: ${applicationDoc.location.coordinates?.y})`
      : 'Platform Booth Area';
    return {
      title: 'Platform Booth Setup',
      location,
      startAt: applicationDoc.startDate || new Date(),
      endAt: applicationDoc.endDate
    };
  }

  return {
    title: 'Event Attendance',
    location: 'On Campus'
  };
}

function resolveStoredQrPath(relativePath, qrFolder) {
  if (!relativePath) return null;
  const normalized = String(relativePath).trim();
  if (!normalized) return null;
  const filename = path.basename(normalized);
  if (!filename) return null;
  return path.join(qrFolder, filename);
}

function sanitizeNotes(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function mapAttendeeForResponse(attendee) {
  return {
    name: attendee.name,
    email: attendee.email,
    phoneNumber: attendee.phoneNumber,
    idType: attendee.idType,
    idNumber: attendee.idNumber,
    notes: sanitizeNotes(attendee.notes),
    qrStatus: attendee.qrStatus || 'pending',
    qrGeneratedAt: attendee.qrGeneratedAt,
    qrEmailedAt: attendee.qrEmailedAt
  };
}

async function fetchApplication(applicationType, applicationId) {
  if (applicationType === 'bazaar') {
    const application = await BazaarApplication.findById(applicationId)
      .populate({ path: 'vendorId', select: 'email name firstName lastName companyName' })
      .populate({ path: 'bazaarId', select: 'title location startAt endAt' });
    return { application, eventDoc: application?.bazaarId || null };
  }

  if (applicationType === 'platform') {
    const application = await PlatformBoothApplication.findById(applicationId)
      .populate({ path: 'vendorId', select: 'email name firstName lastName companyName' });
    return { application, eventDoc: null };
  }

  return { application: null, eventDoc: null };
}

export async function generateAttendeeQrCodes(req, res) {
  try {
    const { applicationType, applicationId } = req.params;
    const forceRegenerate = String(req.query.force || 'false').toLowerCase() === 'true';

    if (!['bazaar', 'platform'].includes(applicationType)) {
      return res.status(400).json({ message: 'Invalid application type' });
    }

    const { application, eventDoc } = await fetchApplication(applicationType, applicationId);

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (application.status !== 'approved') {
      return res.status(400).json({ message: 'Application must be approved before generating QR codes' });
    }

    if (application.paymentStatus !== 'paid') {
      return res.status(400).json({ message: 'Participation fees must be paid before generating QR codes' });
    }

    const vendorDoc = application.vendorId;
    const vendorEmail = vendorDoc?.email;
    if (!vendorEmail) {
      return res.status(400).json({ message: 'Vendor email is missing; cannot send QR codes' });
    }

    const attendees = Array.isArray(application.attendees) ? application.attendees : [];
    if (attendees.length === 0) {
      return res.status(400).json({ message: 'No attendees provided for this application' });
    }

    const qrFolder = getQrFolderAbsolutePath();
    const now = new Date();
    let generatedCount = 0;
    const emailPayload = [];
    const attendeesMissingEmail = [];

    for (let index = 0; index < attendees.length; index += 1) {
      const attendee = attendees[index];
      if (!attendee) continue;

      let absolutePath = resolveStoredQrPath(attendee.qrCodePath, qrFolder);
      const needsGeneration = forceRegenerate || !attendee.qrToken || !absolutePath || !fs.existsSync(absolutePath);

      if (needsGeneration) {
        const token = uuidv4();
        const qrPayload = `EL|${applicationType}|${applicationId}|${index}|${token}`;
        const filenameBase = `app-${applicationId}-${index}-${token}`;
        const { filePath, relativePath } = await generateQrCodeImage(qrPayload, filenameBase);
        attendee.qrToken = token;
        attendee.qrCodePath = relativePath;
        attendee.qrGeneratedAt = now;
        attendee.qrStatus = 'generated';
        absolutePath = filePath;
        generatedCount += 1;
      } else if (attendee.qrStatus === 'pending') {
        attendee.qrStatus = 'generated';
        attendee.qrGeneratedAt = attendee.qrGeneratedAt || now;
      }

      if (!absolutePath || !fs.existsSync(absolutePath)) {
        return res.status(500).json({ message: 'Failed to prepare QR code file for attendee' });
      }

      if (!attendee.email) {
        attendeesMissingEmail.push(attendee.name || `Attendee ${index + 1}`);
      }

      console.log(`🔑 QR Code for attendee ${index}: ${attendee.name}, Path: ${absolutePath}`);

      emailPayload.push({
        name: attendee.name,
        email: attendee.email || null,
        idNumber: attendee.idNumber,
        qrFilePath: absolutePath
      });
    }

    application.markModified('attendees');
    await application.save();

    const eventInfo = buildEventInfo(applicationType, application, eventDoc);
    const vendorName = formatVendorName(vendorDoc);

    const emailResult = await sendVendorAndAttendeeQrEmails({
      vendorEmail,
      vendorName,
      eventInfo,
      attendees: emailPayload
    });

    const emailTime = new Date();
    attendees.forEach((attendee) => {
      if (!attendee) return;
      attendee.qrStatus = 'emailed';
      attendee.qrEmailedAt = emailTime;
    });
    application.markModified('attendees');
    await application.save();

    const attendeeSuccessCount = emailResult.attendeeResults.filter((entry) => entry.success).length;
    const attendeeAttemptCount = emailResult.attendeeResults.filter((entry) => !entry.skipped).length;

    const messageParts = [
      `Generated ${generatedCount} QR code(s).`,
      emailResult.vendor?.success === false ? 'Vendor email failed.' : 'Vendor email sent successfully.',
      `Attendee emails delivered: ${attendeeSuccessCount}/${attendeeAttemptCount || emailPayload.length}.`
    ];

    if (attendeesMissingEmail.length > 0) {
      messageParts.push(`Missing attendee email for: ${attendeesMissingEmail.join(', ')}.`);
    }

    return res.json({
      message: messageParts.join(' '),
      generated: generatedCount,
      emailed: attendeeSuccessCount,
      vendorEmailStatus: emailResult.vendor,
      attendeeEmailResults: emailResult.attendeeResults,
      attendees: attendees.map(mapAttendeeForResponse)
    });
  } catch (error) {
    console.error('Generate attendee QR codes error:', error);
    return res.status(500).json({ message: error.message || 'Failed to generate QR codes' });
  }
}
