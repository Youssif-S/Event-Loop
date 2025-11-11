import crypto from 'crypto';
import { BazaarApplication } from '../models/BazaarApplication.js';
import { PlatformBoothApplication } from '../models/PlatformBoothApplication.js';
import { sendPaymentReceipt } from '../services/emailService.js';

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

    // Send receipt email
    console.log('📧 Starting email send process...');
    
    try {
      const vendorEmail = application.vendorId?.email;
      const vendorName = application.vendorId?.companyName || application.vendorId?.name || application.vendorId?.firstName || 'Valued Vendor';
      const eventName = applicationType === 'bazaar'
        ? (application.bazaarId?.title || 'Bazaar Event')
        : 'Platform Booth';

      console.log('📧 Email recipient details:', {
        vendorEmail,
        vendorName,
        eventName
      });

      if (!vendorEmail) {
        console.log('⚠️ No vendor email found! Vendor data:', application.vendorId);
        return res.json({
          success: true,
          message: 'Payment successful (no email - vendor email missing)',
          receiptId: receiptNumber
        });
      }

      const paymentDetails = {
        applicationType: applicationType === 'bazaar' ? 'bazaar' : 'platform',
        eventName,
        boothSize: application.boothSize,
        amount: application.paymentAmount,
        paidAt: paidAt.toISOString(),
        receiptNumber,
        location: applicationType === 'bazaar' ? application.bazaarId?.location : application.location?.area,
        paymentMethod: 'Simulated Payment',
        duration: application.duration
      };

      console.log('📧 Payment details for email:', paymentDetails);
      console.log('📧 Calling sendPaymentReceipt with:', {
        to: vendorEmail,
        name: vendorName,
        hasDetails: !!paymentDetails
      });

      // Call email service
      const emailResult = await sendPaymentReceipt(vendorEmail, vendorName, paymentDetails);
      
      console.log('✅ Email sent successfully!', emailResult);

    } catch (emailErr) {
      console.error('❌ Failed to send payment receipt - FULL ERROR:');
      console.error('Error name:', emailErr.name);
      console.error('Error message:', emailErr.message);
      console.error('Error stack:', emailErr.stack);
      console.error('Error full object:', JSON.stringify(emailErr, Object.getOwnPropertyNames(emailErr), 2));
      // Continue anyway - payment was successful
    }

    return res.json({
      success: true,
      message: 'Payment successful',
      receiptId: receiptNumber
    });
  } catch (err) {
    console.error('❌ Simulate payment error:', err);
    next(err);
  }
}
