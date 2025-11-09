import Joi from 'joi';
import { PlatformBoothApplication } from '../models/PlatformBoothApplication.js';

// Validation schema for applying to platform booth
const applySchema = Joi.object({
  attendees: Joi.array()
    .items(
      Joi.object({
        name: Joi.string().trim().required(),
        email: Joi.string().email().trim().lowercase().required(),
      })
    )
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
    const application = await PlatformBoothApplication.create({
      vendorId,
      attendees: value.attendees,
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
      .populate('reviewedBy', 'email');

    // Separate by status
    const pending = applications.filter((app) => app.status === 'pending');
    const approved = applications.filter((app) => app.status === 'approved');
    const rejected = applications.filter((app) => app.status === 'rejected');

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

    const application = await PlatformBoothApplication.findById(applicationId);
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
      // If admin provides a new startDate, use it; otherwise keep the one from application
      const finalStartDate = value.startDate ? new Date(value.startDate) : application.startDate;
      application.startDate = finalStartDate;
      
      // Calculate end date based on duration
      const endDate = new Date(finalStartDate);
      endDate.setDate(endDate.getDate() + application.duration * 7);
      application.endDate = endDate;
    }

    await application.save();

    // Populate for response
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
