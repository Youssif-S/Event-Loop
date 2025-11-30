import Joi from 'joi';
import { PlatformBoothApplication } from '../models/PlatformBoothApplication.js';
import { sendEmail } from '../utils/emailService.js';
import { queueVendorReceipt } from '../services/paymentReceiptService.js';
import { PaymentReceipt } from '../models/PaymentReceipt.js';
import crypto from 'crypto';

const attendeeSchema = Joi.object({
  name: Joi.string().trim().min(2).required(),
  email: Joi.string().email().trim().lowercase().required(),
  phoneNumber: Joi.string()
    .pattern(/^\d{11}$/)
    .required()
    .messages({
      'string.pattern.base': 'Phone number must be 11 digits'
    }),
  idType: Joi.string().valid('nationalId', 'passport').required(),
  idNumber: Joi.alternatives().conditional('idType', {
    is: 'nationalId',
    then: Joi.string()
      .pattern(/^\d{14}$/)
      .required()
      .messages({ 'string.pattern.base': 'National ID must be 14 digits' }),
    otherwise: Joi.string().trim().min(6).max(30).required()
  }),
  notes: Joi.string().allow('', null).max(200).default('')
});

// Validation schema for applying to platform booth
const applySchema = Joi.object({
  attendees: Joi.array()
    .items(attendeeSchema)
    .min(1)
    .max(5)
    .required(),
  duration: Joi.number().integer().min(1).max(4).required().messages({
    'number.min': 'Duration must be at least 1 week',
    'number.max': 'Duration must be at most 4 weeks',
  }),
  startDate: Joi.date().iso().greater('now').required().messages({
    'date.greater': 'Start date must be in the future',
    'any.required': 'Start date is required',
  }),
  location: Joi.object({
    area: Joi.string().required(),
    coordinates: Joi.object({
      x: Joi.number().required(),
      y: Joi.number().required(),
    }).required(),
  }).required(),
  boothSize: Joi.string().valid('2x2', '4x4').required(),
});

// Apply for platform booth
export async function applyForPlatformBooth(req, res, next) {
  try {
    const { value, error } = applySchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    const vendorId = req.user.id;

    // Vendors can apply for multiple platform booths
    // No restriction on number of applications

    // Calculate end date based on start date and duration
    const startDate = new Date(value.startDate);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + (value.duration * 7)); // duration is in weeks

    // Create new application
    const normalizedAttendees = value.attendees.map((attendee) => ({
      ...attendee,
      notes: (attendee.notes || '').trim(),
    }));

    const application = await PlatformBoothApplication.create({
      vendorId,
      attendees: normalizedAttendees,
      duration: value.duration,
      startDate: value.startDate,
      endDate: endDate,
      location: value.location,
      boothSize: value.boothSize,
    });

    return res.status(201).json(application);
  } catch (err) {
    next(err);
  }
}

// Get vendor's own platform booth applications
export async function getMyPlatformApplications(req, res, next) {
  try {
    const vendorId = req.user.id;

    const applications = await PlatformBoothApplication.find({ vendorId })
      .sort({ appliedAt: -1 })
      .populate('reviewedBy', 'email')
      .lean();

    const applicationIds = applications.map((app) => app._id);
    const receipts = await PaymentReceipt.find({
      applicationId: { $in: applicationIds },
      applicationType: 'platform'
    }).lean();

    const receiptMap = new Map(
      receipts.map((receipt) => [receipt.applicationId.toString(), receipt])
    );

    const applicationsWithReceipts = applications.map((app) => ({
      ...app,
      receipt: receiptMap.get(app._id.toString()) || null
    }));

    // Separate by status
    const pending = applicationsWithReceipts.filter((app) => app.status === 'pending');
    const approved = applicationsWithReceipts.filter((app) => app.status === 'approved');
    const rejected = applicationsWithReceipts.filter((app) => app.status === 'rejected');

    console.log('📋 Platform Applications Retrieved:', {
      pending: pending.length,
      approved: approved.length,
      rejected: rejected.length,
      sampleApproved: approved[0] ? {
        duration: approved[0].duration,
        boothSize: approved[0].boothSize,
        location: approved[0].location,
        paymentAmount: approved[0].paymentAmount
      } : null
    });

    return res.json({
      pending,
      approved,
      rejected,
      total: applications.length,
    });
  } catch (err) {
    next(err);
  }
}

// Get all platform booth applications (admin only)
export async function getAllPlatformApplications(req, res, next) {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) filter.status = status;

    const applications = await PlatformBoothApplication.find(filter)
      .sort({ appliedAt: -1 })
      .populate('vendorId', 'email companyName')
      .populate('reviewedBy', 'email');

    return res.json(applications);
  } catch (err) {
    next(err);
  }
}

// Update platform booth application status (admin only)
const updateStatusSchema = Joi.object({
  status: Joi.string().valid('approved', 'rejected').required(),
  rejectionReason: Joi.string().when('status', {
    is: 'rejected',
    then: Joi.optional(),
    otherwise: Joi.forbidden(),
  }),
  startDate: Joi.date().iso().when('status', {
    is: 'approved',
    then: Joi.optional(), // Optional now since vendor provides it, but admin can override
    otherwise: Joi.forbidden(),
  }),
});

export async function updatePlatformApplicationStatus(req, res, next) {
  try {
    const { applicationId } = req.params;
    const { value, error } = updateStatusSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    const application = await PlatformBoothApplication.findById(applicationId)
      .populate('vendorId', 'email firstName lastName companyName');
      
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (application.status !== 'pending') {
      return res.status(400).json({
        message: `Cannot update application with status: ${application.status}`,
      });
    }

    // Update status
    application.status = value.status;
    application.reviewedAt = new Date();
    application.reviewedBy = req.user.id;

    if (value.status === 'rejected' && value.rejectionReason) {
      application.rejectionReason = value.rejectionReason;
    }

    if (value.status === 'approved') {
      if (value.startDate) {
        application.startDate = new Date(value.startDate);
        const endDate = new Date(value.startDate);
        endDate.setDate(endDate.getDate() + application.duration * 7);
        application.endDate = endDate;
      }
      
      // Set payment deadline: EXACTLY 3 days (72 hours) from now
      const now = new Date();
      const deadline = new Date(now.getTime() + (3 * 24 * 60 * 60 * 1000)); // 3 days in milliseconds
      application.paymentDeadline = deadline;
      
      console.log(`✅ Platform Application ${applicationId} approved`);
      console.log(`⏰ Approval time: ${now}`);
      console.log(`⏰ Payment deadline (3 days): ${deadline}`);
      
      // PRICING FORMULA:
      // Duration pricing: 500 EGP per week
      // Booth size pricing: 2x2 = 100 EGP, 4x4 = 500 EGP
      
      const durationPrice = 500 * application.duration; // 500 per week
      
      const boothSizePrices = {
        '2x2': 100,
        '4x4': 500
      };
      const boothPrice = boothSizePrices[application.boothSize] || 100;
      
      // Total = duration price + booth size price
      application.paymentAmount = durationPrice + boothPrice;
      
      console.log(`💰 Payment Amount: ${application.paymentAmount} EGP (Duration: ${durationPrice} + Booth: ${boothPrice})`);
    }

    await application.save();

    // Send email notification
    try {
      const vendorEmail = application.vendorId.email;
      const vendorName = application.vendorId.firstName || application.vendorId.companyName || 'Vendor';

      if (value.status === "approved") {
        const startDateStr = new Date(application.startDate).toLocaleDateString('en-US', { 
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
        });
        const endDateStr = new Date(application.endDate).toLocaleDateString('en-US', { 
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
        });
        const paymentDeadline = new Date();
        paymentDeadline.setDate(paymentDeadline.getDate() + 3);
        const deadlineStr = paymentDeadline.toLocaleDateString('en-US', { 
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
        });

        await sendEmail({
          to: vendorEmail,
          subject: `Your Platform Booth Application Status`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #10b981;">🎉 Application Approved!</h2>
              <p>Dear ${vendorName},</p>
              <p>Congratulations! Your platform booth application has been <strong>approved</strong>.</p>
              
              <div style="background-color: #f0fdf4; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0;">
                <h3 style="margin-top: 0; color: #059669;">Booth Details</h3>
                <p><strong>Booth Size:</strong> ${application.boothSize}</p>
                <p><strong>Duration:</strong> ${application.duration} week(s)</p>
                <p><strong>Start Date:</strong> ${startDateStr}</p>
                <p><strong>End Date:</strong> ${endDateStr}</p>
                <p><strong>Location:</strong> ${application.location?.area || 'Campus Platform'}</p>
              </div>

              <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0;">
                <h3 style="margin-top: 0; color: #d97706;">⚠️ Payment Required</h3>
                <p><strong>Payment Deadline:</strong> ${deadlineStr}</p>
                <p>Please complete your payment before the deadline. Once payment is confirmed by Events Office, they will generate and email QR codes to you and every attendee you listed.</p>
              </div>

              <h4 style="color: #374151;">Payment Instructions:</h4>
              <ol style="color: #6b7280;">
                <li>Contact Events Office for payment details</li>
                <li>Complete payment before ${deadlineStr}</li>
                <li>Review the attendee information you submitted</li>
                <li>Watch for QR code emails sent by Events Office after payment confirmation</li>
              </ol>

              <p style="margin-top: 30px; color: #6b7280;">
                Best regards,<br>
                <strong>Events Office Team</strong>
              </p>
            </div>
          `
        });
      } else if (value.status === "rejected") {
        await sendEmail({
          to: vendorEmail,
          subject: `Your Platform Booth Application Status`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #ef4444;">❌ Application Rejected</h2>
              <p>Dear ${vendorName},</p>
              <p>We regret to inform you that your platform booth application has been <strong>rejected</strong>.</p>
              
              <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0;">
                <h3 style="margin-top: 0; color: #dc2626;">Application Details</h3>
                <p><strong>Booth Size:</strong> ${application.boothSize}</p>
                <p><strong>Duration:</strong> ${application.duration} week(s)</p>
                <p><strong>Location:</strong> ${application.location?.area || 'Campus Platform'}</p>
                ${value.rejectionReason ? `
                  <div style="margin-top: 15px;">
                    <h4 style="margin-bottom: 5px; color: #991b1b;">Rejection Reason:</h4>
                    <p style="color: #7f1d1d;">${value.rejectionReason}</p>
                  </div>
                ` : ''}
              </div>

              <p style="color: #6b7280;">
                If you have any questions or would like to discuss this decision, please contact Events Office.
              </p>

              <p style="margin-top: 30px; color: #6b7280;">
                Best regards,<br>
                <strong>Events Office Team</strong>
              </p>
            </div>
          `
        });
      }
    } catch (emailError) {
      console.error('Failed to send email notification:', emailError);
      // Don't fail the request if email fails
    }

    await application.populate('vendorId', 'email companyName');
    await application.populate('reviewedBy', 'email');

    return res.json(application);
  } catch (err) {
    next(err);
  }
}

// Cancel platform booth application (vendor only)
export async function cancelPlatformApplication(req, res, next) {
  try {
    const { applicationId } = req.params;
    const vendorId = req.user.id;

    const application = await PlatformBoothApplication.findOne({
      _id: applicationId,
      vendorId,
    });

    if (!application) {
      return res.status(404).json({
        message: 'Application not found or you do not have permission',
      });
    }

    if (application.status !== 'pending') {
      return res.status(400).json({
        message: `Cannot cancel application with status: ${application.status}`,
      });
    }

    await application.deleteOne();

    return res.json({ message: 'Application cancelled successfully' });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/platform-booths/applications/:applicationId/mark-paid
export async function markPlatformApplicationAsPaid(req, res, next) {
  try {
    const { applicationId } = req.params;
    const { amount } = req.body;

    const application = await PlatformBoothApplication.findById(applicationId);
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (application.status !== 'approved') {
      return res.status(400).json({
        message:
          'Application must be approved before marking as paid',
      });
    }

    if (application.paymentStatus === 'paid') {
      return res.status(400).json({
        message: 'Application is already marked as paid',
      });
    }

    application.paymentStatus = 'paid';
    application.paymentAmount = amount || 0;
    application.paidAt = new Date();
    await application.save();

    res.json({
      message: 'Application marked as paid successfully',
      application,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/platform-booth/applications/:applicationId/confirm-payment
export async function confirmPlatformPayment(req, res, next) {
  try {
    const { applicationId } = req.params;

    console.log('='.repeat(50));
    console.log('🔔 CONFIRM PLATFORM PAYMENT ENDPOINT HIT');
    console.log('Application ID:', applicationId);
    console.log('User:', req.user);
    console.log('='.repeat(50));

    const application = await PlatformBoothApplication.findById(applicationId);
    if (!application) {
      console.log('❌ Application not found:', applicationId);
      return res.status(404).json({ message: 'Application not found' });
    }

    console.log('📋 Application found:', application.status, application.paymentStatus);

    if (application.status !== 'approved') {
      return res.status(400).json({ message: 'Application must be approved before confirming payment' });
    }

    if (application.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Payment already confirmed' });
    }

    application.paymentStatus = 'paid';
    application.paidAt = new Date();
    await application.save();

    console.log('✅ Payment confirmed successfully for application:', applicationId);

    res.json({ 
      message: 'Payment confirmed successfully', 
      application 
    });
  } catch (err) {
    console.error('❌ Confirm platform payment error:', err);
    next(err);
  }
}

// POST /api/platform-booth/applications/:applicationId/simulate-payment
export async function simulatePlatformPayment(req, res, next) {
  try {
    const { applicationId } = req.params;
    const vendorId = req.user.id;

    const application = await PlatformBoothApplication.findById(applicationId)
      .populate('location', 'area')
      .populate('vendorId', 'email companyName name');

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (String(application.vendorId._id) !== String(vendorId)) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    if (application.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'Payment already completed' });
    }

    // Mark as paid
    application.paymentStatus = 'paid';
    application.paidAt = new Date();
    await application.save();

    // Send receipt email (queued)
    try {
      const vendorEmail = application.vendorId.email;
      const vendorName = application.vendorId.companyName || application.vendorId.name;
      const receiptNumber = `REC-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

      const paymentDetails = {
        applicationType: 'platform',
        eventName: 'Platform Booth',
        boothSize: application.boothSize,
        amount: application.paymentAmount,
        paidAt: application.paidAt.toISOString(),
        receiptNumber,
        location: application.location?.area,
        duration: application.duration,
        paymentMethod: 'Simulated Payment'
      };

      await queueVendorReceipt({
        receiptNumber,
        applicationId: application._id,
        applicationType: 'platform',
        vendorId: application.vendorId?._id || application.vendorId,
        vendorEmail,
        vendorName,
        amount: application.paymentAmount,
        currency: 'EGP',
        paymentMethod: 'Simulated Payment',
        paidAt: application.paidAt,
        paymentDetails,
        metadata: {
          applicationSnapshot: {
            boothSize: application.boothSize,
            duration: application.duration,
            location: application.location?.area
          }
        }
      });
      console.log('✅ Payment receipt queued for:', vendorEmail);
    } catch (emailErr) {
      console.error('Failed to queue payment receipt:', emailErr);
      // Don't fail the payment if email fails
    }

    return res.json({ 
      message: 'Payment simulated successfully',
      application 
    });
  } catch (err) {
    next(err);
  }
}
