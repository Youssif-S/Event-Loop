import crypto from 'crypto';
import { BazaarApplication } from '../models/BazaarApplication.js';
import { PlatformBoothApplication } from '../models/PlatformBoothApplication.js';
import {
  queueVendorReceipt,
  getReceiptForApplication,
  resendVendorReceiptById
} from '../services/paymentReceiptService.js';

export async function simulateVendorPayment(req, res, next) {
  try {
    const { applicationId, vendorId, amount, applicationType } = req.body;

    console.log('📥 Simulate payment request:', { applicationId, vendorId, amount, applicationType });

    if (!applicationId || !vendorId || !applicationType) {
      return res.status(400).json({ success: false, message: 'applicationId, vendorId and applicationType are required' });
    }

    // Choose model based on applicationType
    let ApplicationModel = null;
    if (applicationType === 'bazaar') {
      ApplicationModel = BazaarApplication;
    } else if (applicationType === 'platform') {
      ApplicationModel = PlatformBoothApplication;
    } else {
      return res.status(400).json({ success: false, message: 'Invalid applicationType' });
    }

    console.log('🔍 Looking up application with ID:', applicationId);

    const application = await ApplicationModel.findById(applicationId)
      .populate('vendorId', 'email companyName name firstName lastName')
      .populate(applicationType === 'bazaar' ? 'bazaarId' : 'location', 'title location area');

    console.log('📋 Application found:', {
      id: application?._id,
      vendorId: application?.vendorId,
      vendorEmail: application?.vendorId?.email,
      status: application?.status,
      paymentStatus: application?.paymentStatus
    });

    if (!application) {
      console.log('❌ Application not found:', applicationId);
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    // Authorization: vendor must own it
    const requesterId = req.user?.id;
    if (String(requesterId) !== String(vendorId) && req.user?.role !== 'admin' && req.user?.role !== 'event_office') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (application.status !== 'approved') {
      return res.status(400).json({ success: false, message: 'Application not approved' });
    }

    if (application.paymentStatus === 'paid') {
      return res.status(400).json({ success: false, message: 'Payment already completed' });
    }

    // Capture exact payment time
    const paidAt = new Date();

    // Mark as paid
    application.paymentStatus = 'paid';
    application.paymentAmount = (typeof amount === 'number' && !isNaN(amount)) ? amount : (application.paymentAmount || 0);
    application.paidAt = paidAt;
    await application.save();

    console.log('✅ Application marked as paid:', {
      applicationId: application._id,
      paymentAmount: application.paymentAmount,
      paidAt: application.paidAt
    });

    // Generate receipt number
    const receiptNumber = `REC-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    console.log('🎫 Generated receipt number:', receiptNumber);

    // Schedule receipt email
    const vendorEmail = application.vendorId?.email;
    const vendorName = application.vendorId?.companyName || application.vendorId?.name || application.vendorId?.firstName || 'Valued Vendor';
    let receiptStatus = 'skipped';
    let receiptRecordId = null;

    if (vendorEmail) {
      try {
        const paymentDetails = {
          applicationType: applicationType === 'bazaar' ? 'bazaar' : 'platform',
          eventName: applicationType === 'bazaar'
            ? (application.bazaarId?.title || 'Bazaar Event')
            : 'Platform Booth',
          boothSize: application.boothSize,
          amount: application.paymentAmount,
          paidAt: paidAt.toISOString(),
          receiptNumber,
          location: applicationType === 'bazaar' ? application.bazaarId?.location : application.location?.area,
          paymentMethod: 'Simulated Payment',
          duration: application.duration
        };

        const queueResult = await queueVendorReceipt({
          receiptNumber,
          applicationId: application._id,
          applicationType: applicationType === 'bazaar' ? 'bazaar' : 'platform',
          vendorId: application.vendorId?._id || application.vendorId,
          vendorEmail,
          vendorName,
          amount: application.paymentAmount,
          currency: 'EGP',
          paymentMethod: 'Simulated Payment',
          paidAt,
          paymentDetails,
          metadata: {
            applicationSnapshot: {
              boothSize: application.boothSize,
              duration: application.duration,
              eventName: paymentDetails.eventName,
              location: paymentDetails.location
            }
          }
        });

        receiptStatus = queueResult?.receipt?.status || 'pending';
        receiptRecordId = queueResult?.receipt?._id;
      } catch (emailQueueError) {
        console.error('❌ Failed to queue payment receipt email:', emailQueueError);
        receiptStatus = 'failed';
      }
    } else {
      console.warn('⚠️ Payment recorded without vendor email. Receipt cannot be sent.', {
        applicationId: application._id,
        vendorId: application.vendorId?._id || application.vendorId
      });
    }

    return res.json({
      success: true,
      message: 'Payment successful',
      receiptId: receiptNumber,
      receiptEmailStatus: receiptStatus,
      receiptRecordId: receiptRecordId
    });
  } catch (err) {
    console.error('❌ Simulate payment error:', err);
    next(err);
  }
}

export async function resendVendorReceipt(req, res, next) {
  try {
    const { applicationId } = req.params;
    const { applicationType } = req.body || {};

    if (!applicationType) {
      return res.status(400).json({ success: false, message: 'applicationType is required' });
    }

    const receipt = await getReceiptForApplication(applicationId, applicationType);
    if (!receipt) {
      return res.status(404).json({ success: false, message: 'Receipt not found for application' });
    }

    const userId = req.user?.id;
    const userRole = req.user?.role;
    const isOwner = userId && String(receipt.vendorId) === String(userId);
    const canOverride = userRole === 'admin' || userRole === 'event_office';

    if (!isOwner && !canOverride) {
      return res.status(403).json({ success: false, message: 'Not authorized to resend this receipt' });
    }

    const updated = await resendVendorReceiptById(receipt._id);

    return res.json({
      success: true,
      receiptId: updated._id,
      status: updated.status
    });
  } catch (error) {
    console.error('❌ resendVendorReceipt error:', error);
    next(error);
  }
}
