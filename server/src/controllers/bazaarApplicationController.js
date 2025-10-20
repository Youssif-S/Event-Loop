import { BazaarApplication } from "../models/BazaarApplication.js";
import { Event } from "../models/Event.js";
import Joi from "joi";

// POST /api/bazaars/:bazaarId/applications - Apply to join a bazaar
export async function applyToBazaar(req, res, next) {
  try {
    const { bazaarId } = req.params;
    const vendorId = req.user.id;

    // Validation schema
    const schema = Joi.object({
      attendees: Joi.array()
        .items(
          Joi.object({
            name: Joi.string().required(),
            email: Joi.string().email().required(),
          })
        )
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
    const application = await BazaarApplication.create({
      bazaarId,
      vendorId,
      attendees: value.attendees,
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

    // Separate by status
    const pending = applications.filter((app) => app.status === "pending");
    const approved = applications.filter((app) => app.status === "approved");
    const rejected = applications.filter((app) => app.status === "rejected");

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

    const application = await BazaarApplication.findById(applicationId);
    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    application.status = value.status;
    application.reviewedAt = new Date();
    application.reviewedBy = req.user.id;

    if (value.status === "rejected" && value.rejectionReason) {
      application.rejectionReason = value.rejectionReason;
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
