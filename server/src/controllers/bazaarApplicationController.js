import { BazaarApplication } from "../models/BazaarApplication.js";
import { Event } from "../models/Event.js";
import Joi from "joi";
import { sendEmail } from '../utils/emailService.js';
import { queueVendorReceipt } from '../services/paymentReceiptService.js';
import { PaymentReceipt } from '../models/PaymentReceipt.js';
import crypto from 'crypto';

// POST /api/bazaars/:bazaarId/applications - Apply to join a bazaar
export async function applyToBazaar(req, res, next) {
  try {
    const { bazaarId } = req.params;
    const vendorId = req.user.id;

    // Validation schema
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
      idNumber: Joi.alternatives()
        .conditional('idType', {
          is: 'nationalId',
          then: Joi.string()
            .pattern(/^\d{14}$/)
            .required()
            .messages({
              'string.pattern.base': 'National ID must be 14 digits'
            }),
          otherwise: Joi.string().trim().min(6).max(30).required()
        }),
      notes: Joi.string().allow('', null).max(200).default('')
    });

    const schema = Joi.object({
      attendees: Joi.array()
        .items(attendeeSchema)
        .min(1)
        .max(5)
        .required(),
      boothSize: Joi.string().valid("2x2", "4x4").required(),
    });

    const { value, error } = schema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    // Check if bazaar exists and is of type 'bazaar'
    const bazaar = await Event.findById(bazaarId);
    if (!bazaar) {
      return res.status(404).json({ message: "Bazaar not found" });
    }
    if (bazaar.type !== "bazaar") {
      return res.status(400).json({ message: "Event is not a bazaar" });
    }

    // Check if bazaar has already started
    if (bazaar.startAt && new Date(bazaar.startAt) <= new Date()) {
      return res
        .status(400)
        .json({ message: "Cannot apply to a bazaar that has already started" });
    }

    // Check if application deadline has passed
    if (
      bazaar.registrationDeadline &&
      new Date(bazaar.registrationDeadline) <= new Date()
    ) {
      return res
        .status(400)
        .json({ message: "Application deadline has passed" });
    }

    // Check if vendor has already applied
    const existingApplication = await BazaarApplication.findOne({
      bazaarId,
      vendorId,
    });

    if (existingApplication) {
      return res.status(400).json({
        message: "You have already applied to this bazaar",
        application: existingApplication,
      });
    }

    // Create application
    const normalizedAttendees = value.attendees.map((attendee) => ({
      ...attendee,
      notes: (attendee.notes || '').trim(),
    }));

    const application = await BazaarApplication.create({
      bazaarId,
      vendorId,
      attendees: normalizedAttendees,
      boothSize: value.boothSize,
    });

    const populatedApplication = await BazaarApplication.findById(
      application._id
    )
      .populate("bazaarId", "title startAt location")
      .populate("vendorId", "email name");

    res.status(201).json(populatedApplication);
  } catch (err) {
    // Handle duplicate application error
    if (err.code === 11000) {
      return res
        .status(400)
        .json({ message: "You have already applied to this bazaar" });
    }
    next(err);
  }
}

// GET /api/bazaars/applications/my - Get vendor's own applications
export async function getMyApplications(req, res, next) {
  try {
    const vendorId = req.user.id;

    const applications = await BazaarApplication.find({ vendorId })
      .populate("bazaarId", "title startAt endAt location description")
      .sort({ appliedAt: -1 })
      .lean();

    const applicationIds = applications.map((app) => app._id);
    const receipts = await PaymentReceipt.find({
      applicationId: { $in: applicationIds },
      applicationType: 'bazaar'
    }).lean();

    const receiptMap = new Map(
      receipts.map((receipt) => [receipt.applicationId.toString(), receipt])
    );

    const applicationsWithReceipts = applications.map((app) => ({
      ...app,
      receipt: receiptMap.get(app._id.toString()) || null,
    }));

    // Separate by status
    const pending = applicationsWithReceipts.filter((app) => app.status === "pending");
    const approved = applicationsWithReceipts.filter((app) => app.status === "approved");
    const rejected = applicationsWithReceipts.filter((app) => app.status === "rejected");

    res.json({
      pending,
      approved,
      rejected,
      total: applications.length,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/bazaars/:bazaarId/applications - Get all applications for a bazaar (admin/event_office only)
export async function getBazaarApplications(req, res, next) {
  try {
    const { bazaarId } = req.params;

    const applications = await BazaarApplication.find({ bazaarId })
      .populate("vendorId", "email name")
      .sort({ appliedAt: -1 })
      .lean();

    res.json(applications);
  } catch (err) {
    next(err);
  }
}

// PATCH /api/bazaars/applications/:applicationId - Update application status (admin/event_office only)
export async function updateApplicationStatus(req, res, next) {
  try {
    const { applicationId } = req.params;

    const schema = Joi.object({
      status: Joi.string().valid("approved", "rejected").required(),
      rejectionReason: Joi.string().optional(),
    });

    const { value, error } = schema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    const application = await BazaarApplication.findById(applicationId)
      .populate('bazaarId', 'title startAt location description')
      .populate('vendorId', 'email firstName lastName companyName');
      
    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    application.status = value.status;
    application.reviewedAt = new Date();
    application.reviewedBy = req.user.id;

    if (value.status === "rejected" && value.rejectionReason) {
      application.rejectionReason = value.rejectionReason;
    }

    if (value.status === "approved") {
      // Set payment deadline: EXACTLY 3 days (72 hours) from now
      const now = new Date();
      const deadline = new Date(now.getTime() + (3 * 24 * 60 * 60 * 1000)); // 3 days in milliseconds
      application.paymentDeadline = deadline;
      
      console.log(`✅ Bazaar Application ${applicationId} approved`);
      console.log(`⏰ Approval time: ${now}`);
      console.log(`⏰ Payment deadline (3 days): ${deadline}`);
      
      // PRICING FORMULA FOR BAZAAR:
      // Location base prices
      const locationPrices = {
        'Main Hall': 800,
        'Student Plaza': 600,
        'C Building': 500,
        'D Building': 500,
        'Outdoor Arena': 700,
        'Cafeteria Area': 750,
        'Library Courtyard': 550,
        'Sports Complex': 600,
      };
      
      const bazaar = application.bazaarId;
      const locationName = bazaar?.location || 'Student Plaza';
      const baseLocationPrice = locationPrices[locationName] || 500;
      
      // Booth size pricing: 2x2 = 100 EGP, 4x4 = 500 EGP
      const boothSizePrices = {
        '2x2': 100,
        '4x4': 500
      };
      const boothPrice = boothSizePrices[application.boothSize] || 100;
      
      // Total = location price + booth size price
      application.paymentAmount = baseLocationPrice + boothPrice;
      
      console.log(`💰 Payment Amount: ${application.paymentAmount} EGP (Location: ${baseLocationPrice} + Booth: ${boothPrice})`);
    }

    await application.save();

    if (value.status === "approved") {
      await Event.findByIdAndUpdate(application.bazaarId, {
        $addToSet: {
          vendors: {
            vendorId: application.vendorId,
            boothSize: application.boothSize,
            attendees: application.attendees,
            approvedAt: new Date(),
          },
        },
      });
    }

    if (value.status === "rejected") {
      await Event.findByIdAndUpdate(application.bazaarId, {
        $pull: {
          vendors: { vendorId: application.vendorId },
        },
      });
    }

    // Send email notification
    try {
      const vendorEmail = application.vendorId.email;
      const vendorName = application.vendorId.firstName || application.vendorId.companyName || 'Vendor';
      const eventName = application.bazaarId.title;
      const eventDate = application.bazaarId.startAt ? new Date(application.bazaarId.startAt).toLocaleDateString('en-US', { 
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
      }) : 'TBA';
      const eventLocation = application.bazaarId.location || 'TBA';

      if (value.status === "approved") {
        const paymentDeadline = new Date();
        paymentDeadline.setDate(paymentDeadline.getDate() + 3);
        const deadlineStr = paymentDeadline.toLocaleDateString('en-US', { 
          weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
        });

        await sendEmail({
          to: vendorEmail,
          subject: `Your Bazaar Application Status - ${eventName}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #10b981;">🎉 Application Approved!</h2>
              <p>Dear ${vendorName},</p>
              <p>Congratulations! Your bazaar booth application has been <strong>approved</strong>.</p>
              
              <div style="background-color: #f0fdf4; border-left: 4px solid #10b981; padding: 15px; margin: 20px 0;">
                <h3 style="margin-top: 0; color: #059669;">Event Details</h3>
                <p><strong>Event:</strong> ${eventName}</p>
                <p><strong>Date:</strong> ${eventDate}</p>
                <p><strong>Location:</strong> ${eventLocation}</p>
                <p><strong>Booth Size:</strong> ${application.boothSize}</p>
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
                <li>Double-check the attendee details you submitted</li>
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
          subject: `Your Bazaar Application Status - ${eventName}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #ef4444;">❌ Application Rejected</h2>
              <p>Dear ${vendorName},</p>
              <p>We regret to inform you that your bazaar booth application has been <strong>rejected</strong>.</p>
              
              <div style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0;">
                <h3 style="margin-top: 0; color: #dc2626;">Event Details</h3>
                <p><strong>Event:</strong> ${eventName}</p>
                <p><strong>Date:</strong> ${eventDate}</p>
                <p><strong>Location:</strong> ${eventLocation}</p>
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

    const populatedApplication = await BazaarApplication.findById(
      application._id
    )
      .populate("bazaarId", "title startAt location")
      .populate("vendorId", "email name")
      .populate("reviewedBy", "email name");

    res.json(populatedApplication);
  } catch (err) {
    next(err);
  }
}

// DELETE /api/bazaars/applications/:applicationId - Cancel application (vendor only)
export async function cancelApplication(req, res, next) {
  try {
    const { applicationId } = req.params;
    const vendorId = req.user.id;

    const application = await BazaarApplication.findOne({
      _id: applicationId,
      vendorId,
    });

    if (!application) {
      return res
        .status(404)
        .json({
          message:
            "Application not found or you do not have permission to cancel it",
        });
    }

    if (application.status !== "pending") {
      return res
        .status(400)
        .json({ message: "Can only cancel pending applications" });
    }

    await BazaarApplication.findByIdAndDelete(applicationId);

    res.json({ message: "Application cancelled successfully" });
  } catch (err) {
    next(err);
  }
}

// Helper to mark an application as paid
async function markApplicationPaidHelper(applicationId, amount) {
  const application = await BazaarApplication.findById(applicationId);
  if (!application) {
    return { error: { status: 404, message: "Application not found" } };
  }
  if (application.status !== "approved") {
    return { error: { status: 400, message: "Application must be approved first" } };
  }
  if (application.paymentStatus === "paid") {
    return { error: { status: 400, message: "Application already marked as paid" } };
  }
  application.paymentStatus = "paid";
  application.paymentAmount = amount || 0;
  application.paidAt = new Date();
  await application.save();
  return { application };
}

// POST /api/bazaars/applications/:applicationId/mark-paid
export async function markAsPaid(req, res, next) {
  try {
    const { applicationId } = req.params;
    const { amount } = req.body;
    const result = await markApplicationPaidHelper(applicationId, amount);
    if (result.error) {
      return res.status(result.error.status).json({ message: result.error.message });
    }
    res.json({
      message: "Application marked as paid",
      application: result.application,
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/bazaars/applications/:applicationId/mark-paid - Mark application as paid (admin/event_office only)
export async function markApplicationAsPaid(req, res, next) {
  try {
    const { applicationId } = req.params;
    const { amount } = req.body;

    const application = await BazaarApplication.findById(applicationId);
    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    if (application.status !== "approved") {
      return res
        .status(400)
        .json({ message: "Application must be approved before marking as paid" });
    }

    if (application.paymentStatus === "paid") {
      return res.status(400).json({ message: "Application is already marked as paid" });
    }

    application.paymentStatus = "paid";
    application.paymentAmount = amount || 0;
    application.paidAt = new Date();
    await application.save();

    const populatedApplication = await BazaarApplication.findById(application._id)
      .populate("bazaarId", "title startAt location")
      .populate("vendorId", "email name")
      .populate("reviewedBy", "email name");

    res.json({ 
      message: "Application marked as paid successfully", 
      application: populatedApplication 
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/bazaars/applications/:applicationId/confirm-payment - Confirm payment (event_office/admin only)
export async function confirmPayment(req, res, next) {
  try {
    const { applicationId } = req.params;

    console.log('='.repeat(50));
    console.log('🔔 CONFIRM PAYMENT ENDPOINT HIT');
    console.log('Application ID:', applicationId);
    console.log('Request method:', req.method);
    console.log('Request path:', req.path);
    console.log('Request URL:', req.url);
    console.log('User:', req.user);
    console.log('='.repeat(50));

    const application = await BazaarApplication.findById(applicationId);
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

    const populatedApplication = await BazaarApplication.findById(application._id)
      .populate('bazaarId', 'title startAt location')
      .populate('vendorId', 'email name firstName lastName')
      .populate('reviewedBy', 'email name');

    res.json({ 
      message: 'Payment confirmed successfully', 
      application: populatedApplication 
    });
  } catch (err) {
    console.error('❌ Confirm payment error:', err);
    next(err);
  }
}

// POST /api/bazaar-applications/:applicationId/simulate-payment - Simulate payment (vendor only)
export async function simulatePayment(req, res, next) {
  try {
    const { applicationId } = req.params;
    const vendorId = req.user.id;

    const application = await BazaarApplication.findById(applicationId)
      .populate('bazaarId', 'title location')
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
        applicationType: 'bazaar',
        eventName: application.bazaarId?.title || 'Bazaar Event',
        boothSize: application.boothSize,
        amount: application.paymentAmount,
        paidAt: application.paidAt.toISOString(),
        receiptNumber,
        location: application.bazaarId?.location,
        paymentMethod: 'Simulated Payment'
      };

      await queueVendorReceipt({
        receiptNumber,
        applicationId: application._id,
        applicationType: 'bazaar',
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
            eventName: paymentDetails.eventName,
            location: paymentDetails.location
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
