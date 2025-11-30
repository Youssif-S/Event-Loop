import { Event } from "../models/Event.js";
import { User } from "../models/User.js";
import Joi from "joi";
import { createNewEventNotifications } from '../controllers/notificationController.js';
import { sendCommentDeletionWarning } from '../services/emailService.js';

// GET /api/events?upcoming=true
export async function listEvents(req, res, next) {
  try {
    const { upcoming, q, type, sortBy, order, creatorName, location, startDate, endDate, includeArchived } = req.query;
    const now = new Date();
    const filter = {};
    const andClauses = [];

    // By default, exclude archived events unless specifically requested
    if (includeArchived !== 'true') {
      andClauses.push({ $or: [{ isArchived: false }, { isArchived: { $exists: false } }] });
    }

    if (upcoming === "true") {
      andClauses.push({ startAt: { $gte: now } });
    } else if (upcoming === "false") {
      andClauses.push({ startAt: { $lt: now } });
    }

    if (type) {
      andClauses.push({ type });
    }

    if (q) {
      // case-insensitive partial match across several fields
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      andClauses.push({
        $or: [
          { title: regex },
          { description: regex },
          { location: regex },
          { "vendors.name": regex },
        ],
      });
    }
    if (creatorName) {
      // Search for users where firstName, lastName, or "firstName lastName" matches
      const matchingUsers = await User.aggregate([
        {
          $addFields: {
            fullName: { $concat: ["$firstName", " ", "$lastName"] }
          }
        },
        {
          $match: {
            $or: [
              { firstName: { $regex: creatorName, $options: 'i' } },
              { lastName: { $regex: creatorName, $options: 'i' } },
              { fullName: { $regex: creatorName, $options: 'i' } }
            ]
          }
        },
        {
          $project: { _id: 1 }
        }
      ]);
      
      const userIds = matchingUsers.map(u => u._id);
      
      if (userIds.length > 0) {
        andClauses.push({ createdBy: { $in: userIds } });
      } else {
        andClauses.push({ _id: { $in: [] } });
      }
    }
    if (location) {
      const locRegex = new RegExp(location.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      andClauses.push({ location: locRegex });
    }
    if (startDate || endDate) {
      const dateFilter = {};
      if (startDate) dateFilter.$gte = new Date(startDate);
      if (endDate) {
        const endDateTime = new Date(endDate);
        endDateTime.setHours(23, 59, 59, 999); // Include events on end date
        dateFilter.$lte = endDateTime;
      }
      andClauses.push({ startAt: dateFilter });
    }
    // Only show accepted workshops to regular users (students, etc.)
    // Admins, event_office, and professors can see all workshops
    const userRole = req.user?.role;
    const isPrivilegedRole = userRole === 'admin' || userRole === 'event_office' || userRole === 'professor';
    
    if (!isPrivilegedRole) {
      // For students and other users, only show workshops that are accepted
      andClauses.push({
        $or: [
          { type: { $ne: 'workshop' } }, // Show all non-workshop events
          { type: 'workshop', pendingApproval: 'Accepted' } // Only show accepted workshops
        ]
      });
    }

    if (andClauses.length > 0) {
      filter.$and = andClauses;
    }

    // Build dynamic sort object
    let sortQuery = {};
    if (sortBy) {
      const sortOrder = order === 'desc' ? -1 : 1;
      sortQuery[sortBy] = sortOrder;
    }
    // If no sortBy provided, sortQuery remains empty (natural order)

    const events = await Event.find(filter)
      .populate("createdBy", "firstName lastName email")
      .sort(sortQuery)
      .lean();
    res.json(events);
  } catch (err) {
    next(err);
  }
}

// GET /api/events/:id
export async function getEvent(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    
    const event = await Event.findById(id).populate('createdBy', 'firstName lastName email').lean();
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    // If workshop is not accepted, only allow creator, admin, or event_office to view
    if (event.type === 'workshop' && event.pendingApproval !== 'Accepted') {
      const userRole = req.user?.role;
      const creatorId = event.createdBy?._id || event.createdBy;
      const isCreator = creatorId && creatorId.toString() === userId;
      const isPrivilegedRole = userRole === 'admin' || userRole === 'event_office';
      
      if (!isCreator && !isPrivilegedRole) {
        return res.status(403).json({ 
          message: 'This workshop is not available for viewing at this time.' 
        });
      }
    }
    
    // Check if current user is the creator of this event/workshop
    const creatorId = event.createdBy?._id || event.createdBy;
    const isCreator = creatorId && creatorId.toString() === userId;
    
    console.log('🔍 Event Detail - Creator Check:', {
      eventId: id,
      eventTitle: event.title,
      creatorId: creatorId?.toString(),
      currentUserId: userId,
      isCreator,
      hasAttendees: event.attendees?.length > 0,
      attendeeCount: event.attendees?.length || 0
    });
    
    // If user is the creator, populate attendee details
    if (isCreator && event.attendees && event.attendees.length > 0) {
      console.log('✅ Fetching attendee details for creator...');
      const attendeeDetails = await User.find(
        { _id: { $in: event.attendees } },
        'firstName lastName email username'
      ).lean();
      
      console.log('👥 Attendee details fetched:', attendeeDetails.length);
      event.attendeeDetails = attendeeDetails;
    } else {
      console.log('❌ Not showing attendee details:', {
        isCreator,
        hasAttendees: event.attendees?.length > 0
      });
    }
        
    res.json(event);
  } catch (err) {
    next(err);
  }
}

// POST /api/events - create an event (bazaar, conference, etc.) - restricted to event_office / admin
export async function createEvent(req, res, next) {
  try {
    const schema = Joi.object({
      title: Joi.string().min(1).max(200).required(),
      description: Joi.string().allow("").max(2000).optional(),
      location: Joi.string().allow("").max(200).optional(),
      startAt: Joi.date().required(),
      endAt: Joi.date().optional(),
      registrationDeadline: Joi.date().optional(),
      type: Joi.string()
        .valid("bazaar", "trip", "workshop", "conference", "booth", "other")
        .default("other"),
      // Bazaar-specific fields
      vendors: Joi.array()
        .items(
          Joi.object({
            name: Joi.string().required(),
            description: Joi.string().optional(),
            contact: Joi.string().optional(),
          })
        )
        .optional(),
      // Conference-specific fields
      fullAgenda: Joi.string().allow("").max(10000).optional(),
      website: Joi.string().uri().optional(),
      requiredBudget: Joi.number().min(0).optional(),
      fundingSource: Joi.string().valid("external", "GUC").optional(),
      extraResources: Joi.array().items(Joi.string().max(200)).optional(),
      // Registration fields
      capacity: Joi.number().min(0).optional(),
      registrationEnabled: Joi.boolean().optional(),
      // Trip-specific field
      price: Joi.number().min(0).optional(),
    });

    const { value, error } = schema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    // ensure start <= end if end provided
    if (value.endAt && new Date(value.endAt) < new Date(value.startAt)) {
      return res.status(400).json({ message: "endAt must be after startAt" });
    }

    const event = await Event.create({
      title: value.title,
      description: value.description,
      location: value.location,
      startAt: value.startAt,
      endAt: value.endAt,
      registrationDeadline: value.registrationDeadline,
      type: value.type || "other",
      // Bazaar fields
      vendors: value.vendors || [],
      // Conference fields
      fullAgenda: value.fullAgenda,
      website: value.website,
      requiredBudget: value.requiredBudget,
      fundingSource: value.fundingSource,
      extraResources: value.extraResources || [],
      // Attendees (empty by default)
      attendees: [],
      // Registration fields
      capacity: value.capacity,
      registrationEnabled:
        value.registrationEnabled !== undefined
          ? value.registrationEnabled
          : true,
      // Trip field
      price: value.price,
      createdBy: req.user?.id
    });

    // Simple debug logging
    console.log('Event created:', { id: event._id, title: event.title, type: event.type });

    // Create "New Event" notifications for all users (best-effort)
    try {
      const createdCount = await createNewEventNotifications(event);
      console.log(`Notifications created for new event: ${createdCount}`);
    } catch (notifErr) {
      console.error('Failed to create notifications for new event:', notifErr);
    }

    res.status(201).json(event);
  } catch (err) {
    next(err);
  }
}

// PATCH /api/events/:id - update event details (only if event hasn't started yet)
export async function updateEvent(req, res, next) {
  try {
    const { id } = req.params;
    const schema = Joi.object({
      title: Joi.string().min(1).max(200).optional(),
      description: Joi.string().allow("").max(2000).optional(),
      location: Joi.string().allow("").max(200).optional(),
      startAt: Joi.date().optional(),
      endAt: Joi.date().optional(),
      registrationDeadline: Joi.date().optional(),
      type: Joi.string()
        .valid("bazaar", "trip", "workshop", "conference", "booth", "other")
        .optional(),
      // Bazaar-specific fields
      vendors: Joi.array()
        .items(
          Joi.object({
            name: Joi.string().required(),
            description: Joi.string().optional(),
            contact: Joi.string().optional(),
          })
        )
        .optional(),
      // Conference-specific fields
      fullAgenda: Joi.string().allow("").max(10000).optional(),
      website: Joi.string().uri().optional(),
      requiredBudget: Joi.number().min(0).optional(),
      fundingSource: Joi.string().valid("external", "GUC").optional(),
      extraResources: Joi.array().items(Joi.string().max(200)).optional(),
      // Registration fields
      capacity: Joi.number().min(0).optional(),
      registrationEnabled: Joi.boolean().optional(),
      // Trip-specific field
      price: Joi.number().min(0).optional(),
      // Workshop approval fields (for event_office/admin)
      pendingApproval: Joi.string().valid("Accepted", "Rejected", "Pending").optional(),
      rejectionReason: Joi.string().allow("").optional(),
      editFeedback: Joi.string().allow("").optional(),
      adminFeedback: Joi.string().allow("").optional(),
      requestedEdits: Joi.string().allow("").optional(),
      needsRevision: Joi.boolean().optional(),
    }).min(1);

    const { value, error } = schema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    const event = await Event.findById(id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    // preserve original type to prevent professors from changing it
    const originalType = event.type;
    if (event.startAt && new Date(event.startAt) <= new Date()) {
      return res.status(400).json({
        message: "Cannot edit an event that already started or is in progress",
      });
    }

    // Authorization: allow admin to edit any event.
    // Event office can edit non-workshop events only.
    // Professors may edit only workshops they created.
    if (!req.user) return res.status(401).json({ message: "Missing user" });
    const role = req.user.role;
    if (role === "professor") {
      if (event.type !== "workshop") {
        return res
          .status(403)
          .json({ message: "Professors can only edit their workshops" });
      }
      // compare createdBy (ObjectId) with req.user.id (string)
      const creatorId = event.createdBy ? event.createdBy.toString() : null;
      if (!creatorId || creatorId !== req.user.id) {
        return res
          .status(403)
          .json({ message: "You do not own this workshop" });
      }
    } else if (role === 'event_office') {
      // Event office cannot edit workshops - they can only approve/reject them
      if (event.type === 'workshop') {
        return res.status(403).json({ message: 'Event Office cannot edit workshops. Use the approval system instead.' });
      }
    } else if (role === 'admin') {
      // Admin can edit everything
    } else {
      return res
        .status(403)
        .json({ message: "Insufficient role to edit this event" });
    }

    // date guards when updating:
    // - if new startAt provided and there is an existing endAt (or new endAt), ensure new startAt <= effective endAt
    // - if new endAt provided and there is an existing startAt (or new startAt), ensure effective endAt >= startAt
    const existingStart = event.startAt ? new Date(event.startAt) : null;
    const existingEnd = event.endAt ? new Date(event.endAt) : null;

    const newStart = value.startAt ? new Date(value.startAt) : null;
    const newEnd = value.endAt ? new Date(value.endAt) : null;

    // if start is being updated
    if (newStart) {
      const compareEnd = newEnd || existingEnd;
      if (compareEnd && newStart > compareEnd) {
        return res
          .status(400)
          .json({ message: "startAt cannot be after endAt" });
      }
    }

    // if end is being updated
    if (newEnd) {
      const compareStart = newStart || existingStart;
      if (compareStart && newEnd < compareStart) {
        return res
          .status(400)
          .json({ message: "endAt cannot be before startAt" });
      }
    }

    // Detect if this is a professor resubmitting a rejected/needs-revision workshop
    const isProfessorResubmit = 
      req.user.role === "professor" && 
      event.type === "workshop" && 
      (event.pendingApproval === "Rejected" || event.needsRevision === true);

    // Prevent professors from changing protected fields
    let updates = { ...value };
    if (req.user.role === "professor") {
      delete updates.type;
      delete updates.createdBy;
      delete updates.attendees;
      delete updates.vendors;
      delete updates.price;
      
      // Auto-change status to Pending when professor resubmits after rejection
      if (isProfessorResubmit) {
        updates.pendingApproval = "Pending";
        updates.needsRevision = false;
        updates.rejectionReason = null;
        updates.editFeedback = null;
      }
    }

    // Store old status for notification comparison
    const oldStatus = event.pendingApproval;

    Object.assign(event, updates);
    // Ensure professors cannot change the event type even if they attempted to send it
    if (req.user && req.user.role === "professor") {
      event.type = originalType;
    }
    await event.save();

    // Send notifications for workshop status changes
    if (event.type === "workshop") {
      try {
        const { createWorkshopNotifications, createWorkshopStatusNotification } = await import('./notificationController.js');
        
        // If professor resubmitted, notify event office
        if (isProfessorResubmit && event.pendingApproval === "Pending") {
          await createWorkshopNotifications(event, true);
        }
        
        // If event office/admin changed the status, notify the professor
        if ((req.user.role === "event_office" || req.user.role === "admin") && 
            oldStatus !== event.pendingApproval && 
            event.createdBy) {
          const feedback = event.rejectionReason || event.editFeedback || '';
          await createWorkshopStatusNotification(event, event.createdBy, event.pendingApproval, feedback);
        }
      } catch (notifErr) {
        console.error('Failed to send workshop update notifications:', notifErr);
      }
    }

    res.json(event);
  } catch (err) {
    next(err);
  }
}

// DELETE /api/events/:id - delete event (only if no one has registered yet)
export async function deleteEvent(req, res, next) {
  try {
    const { id } = req.params;

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }
    
    // Event Office cannot delete PENDING workshops (must approve/reject first)
    if (req.user && req.user.role === 'event_office' && event.type === 'workshop') {
      if (event.pendingApproval === 'Pending') {
        return res.status(403).json({ 
          message: 'Cannot delete pending workshops. Please approve or reject it first using the approval system.' 
        });
      }
      // Allow deletion of:
      // - Rejected workshops (can be deleted anytime)
      // - Workshops with needsRevision flag (edits requested - can be deleted)
      // - Accepted workshops (will be checked for attendees below)
    }
    
    // Check if anyone has registered for this event
    if (event.attendees && event.attendees.length > 0) {
      return res.status(400).json({
        message: "Cannot delete event with registered attendees",
        attendeeCount: event.attendees.length,
      });
    }

    await Event.findByIdAndDelete(id);
    res.json({ message: "Event deleted successfully", event });
  } catch (err) {
    next(err);
  }
}

// GET /api/events/bazaars/upcoming - list upcoming bazaars for vendors
export async function listUpcomingBazaars(req, res, next) {
  try {
    console.log("[listUpcomingBazaars] User:", req.user);
    const now = new Date();

    // Find all bazaars that haven't started yet
    const bazaars = await Event.find({
      type: "bazaar",
      startAt: { $gte: now },
    })
      .sort({ startAt: 1 }) // Sort by start date (earliest first)
      .lean();

    console.log("[listUpcomingBazaars] Found", bazaars.length, "bazaars");

    res.json({
      count: bazaars.length,
      bazaars,
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/events/workshop - create a workshop - restricted to professors
export async function createWorkshop(req, res, next) {
  try {
    // Only allow professors, event_office, or admin to create workshops
    const role =
      req.user && (req.user.role || req.user.role === 0 ? req.user.role : null);
    if (!role || !["professor", "event_office", "admin"].includes(role)) {
      return res
        .status(403)
        .json({ message: "Insufficient role to create a workshop" });
    }

    const schema = Joi.object({
      title: Joi.string().min(1).max(300).required(),
      // Description is required; shortDescription removed per UI decision
      description: Joi.string().min(1).max(2000).required(),
      location: Joi.string()
        .valid("GUC Cairo", "GUC Berlin", "Other")
        .required(),
      startAt: Joi.date().required(),
      endAt: Joi.date().required(),
      registrationDeadline: Joi.date().required(),
      // fullAgenda made optional to avoid false empty validation errors
      fullAgenda: Joi.string().allow("").max(20000).optional(),
      facultyResponsible: Joi.string().valid("MET", "IET", "others").required(),
      professors: Joi.array().items(Joi.string().max(200)).min(1).required(),
      requiredBudget: Joi.number().min(0).required(),
      fundingSource: Joi.string().valid("external", "GUC").required(),
      extraResources: Joi.array().items(Joi.string().max(200)).optional(),
      capacity: Joi.number().integer().min(1).required(),
    });

    const { value, error } = schema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    // date guards
    if (value.endAt && new Date(value.endAt) < new Date(value.startAt)) {
      return res.status(400).json({ message: "endAt must be after startAt" });
    }
    if (
      value.registrationDeadline &&
      new Date(value.registrationDeadline) > new Date(value.startAt)
    ) {
      return res
        .status(400)
        .json({ message: "registrationDeadline must be before startAt" });
    }

    const workshop = await Event.create({
      title: value.title,
      description: value.description,
      location: value.location,
      startAt: value.startAt,
      endAt: value.endAt,
      registrationDeadline: value.registrationDeadline,
      type: "workshop",
      fullAgenda: value.fullAgenda,
      facultyResponsible: value.facultyResponsible,
      professors: value.professors || [],
      requiredBudget: value.requiredBudget,
      fundingSource: value.fundingSource,
      extraResources: value.extraResources || [],
      capacity: value.capacity,
      // record creator (req.user.id is set by auth middleware)
      createdBy: req.user.id,
      pendingApproval: "Pending",
    });

    // Send notifications to event office about new workshop submission
    try {
      const { createWorkshopNotifications } = await import('./notificationController.js');
      await createWorkshopNotifications(workshop, false);
    } catch (notifErr) {
      console.error('Failed to send workshop submission notifications:', notifErr);
    }

    res.status(201).json(workshop);
  } catch (err) {
    next(err);
  }
}

// GET /api/events/my-workshops - list workshops created by the current authenticated user
export async function getMyWorkshops(req, res, next) {
  try {
    if (!req.user || !req.user.id)
      return res.status(401).json({ message: "Missing user" });
    const userId = req.user.id;

    // Find workshops where createdBy matches the authenticated user's id
    const workshops = await Event.find({ type: "workshop", createdBy: userId })
      .sort({ startAt: 1 })
      .lean();
    res.json({ count: workshops.length, workshops });
  } catch (err) {
    next(err);
  }
}

// GET /api/events/pending-workshops - list pending workshops (for Events Office)
export async function getPendingWorkshops(req, res, next) {
  try {
    // Only allow event_office and admin to view pending workshops
    if (!req.user || (req.user.role !== 'event_office' && req.user.role !== 'admin')) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    const workshops = await Event.find({ 
      type: 'workshop', 
      pendingApproval: 'Pending' 
    })
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ count: workshops.length, workshops });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/events/:id/approve-workshop - approve a workshop
export async function approveWorkshop(req, res, next) {
  try {
    const { id } = req.params;

    console.log('✅ APPROVE WORKSHOP called for workshop:', id);

    // Only allow event_office and admin
    if (!req.user || (req.user.role !== 'event_office' && req.user.role !== 'admin')) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    const workshop = await Event.findById(id);
    if (!workshop) {
      return res.status(404).json({ message: 'Workshop not found' });
    }

    if (workshop.type !== 'workshop') {
      return res.status(400).json({ message: 'This event is not a workshop' });
    }

    console.log('📊 Before approve - Status:', workshop.pendingApproval);

    workshop.pendingApproval = 'Accepted';
    workshop.needsRevision = false; // Clear needsRevision flag when approving
    workshop.editFeedback = ''; // Clear edit feedback when approving
    await workshop.save();

    console.log('✅ After approve - Status:', workshop.pendingApproval);

    // Send notification to professor
    if (workshop.createdBy) {
      try {
        const { createWorkshopStatusNotification } = await import('./notificationController.js');
        await createWorkshopStatusNotification(workshop, workshop.createdBy, 'Accepted', '');
      } catch (notifErr) {
        console.error('Failed to send approval notification:', notifErr);
      }
    }

    res.json({ message: 'Workshop approved successfully', workshop });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/events/:id/reject-workshop - reject a workshop
export async function rejectWorkshop(req, res, next) {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    console.log('❌ REJECT WORKSHOP called for workshop:', id);
    console.log('📝 Reason:', reason);

    // Only allow event_office and admin
    if (!req.user || (req.user.role !== 'event_office' && req.user.role !== 'admin')) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    const workshop = await Event.findById(id);
    if (!workshop) {
      return res.status(404).json({ message: 'Workshop not found' });
    }

    if (workshop.type !== 'workshop') {
      return res.status(400).json({ message: 'This event is not a workshop' });
    }

    console.log('📊 Before reject - Status:', workshop.pendingApproval);

    workshop.pendingApproval = 'Rejected';
    workshop.needsRevision = false; // Clear needsRevision flag when rejecting
    workshop.editFeedback = ''; // Clear edit feedback when rejecting
    // Optionally store rejection reason if needed
    if (reason) {
      workshop.rejectionReason = reason;
    }
    await workshop.save();

    console.log('✅ After reject - Status:', workshop.pendingApproval);

    // Send notification to professor
    if (workshop.createdBy) {
      try {
        const { createWorkshopStatusNotification } = await import('./notificationController.js');
        await createWorkshopStatusNotification(workshop, workshop.createdBy, 'Rejected', reason || '');
      } catch (notifErr) {
        console.error('Failed to send rejection notification:', notifErr);
      }
    }

    res.json({ message: 'Workshop rejected successfully', workshop });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/events/:id/request-edits - request edits to a workshop
export async function requestWorkshopEdits(req, res, next) {
  try {
    const { id } = req.params;
    const { feedback } = req.body;

    console.log('🔧 REQUEST EDITS called for workshop:', id);
    console.log('📝 Feedback:', feedback);

    // Only allow event_office and admin
    if (!req.user || (req.user.role !== 'event_office' && req.user.role !== 'admin')) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    if (!feedback || !feedback.trim()) {
      return res.status(400).json({ message: 'Feedback is required when requesting edits' });
    }

    const workshop = await Event.findById(id);
    if (!workshop) {
      return res.status(404).json({ message: 'Workshop not found' });
    }

    if (workshop.type !== 'workshop') {
      return res.status(400).json({ message: 'This event is not a workshop' });
    }

    console.log('📊 Before update - Status:', workshop.pendingApproval, 'needsRevision:', workshop.needsRevision);

    // Keep status as Pending but store feedback
    workshop.editFeedback = feedback;
    workshop.needsRevision = true;
    // Explicitly keep it pending
    workshop.pendingApproval = 'Pending';
    await workshop.save();

    console.log('✅ After update - Status:', workshop.pendingApproval, 'needsRevision:', workshop.needsRevision);

    // Send notification to professor about edit request
    if (workshop.createdBy) {
      try {
        const { createWorkshopStatusNotification } = await import('./notificationController.js');
        await createWorkshopStatusNotification(workshop, workshop.createdBy, 'Pending', feedback);
      } catch (notifErr) {
        console.error('Failed to send edit request notification:', notifErr);
      }
    }

    res.json({ message: 'Edit request sent to professor successfully', workshop });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/events/:id/archive - archive a past event (event_office only)
export async function archiveEvent(req, res, next) {
  try {
    const { id } = req.params;

    // Only allow event_office and admin to archive events
    if (!req.user || (req.user.role !== 'event_office' && req.user.role !== 'admin')) {
      return res.status(403).json({ message: 'Only event office can archive events' });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if event has already passed
    const now = new Date();
    if (event.endAt && new Date(event.endAt) > now) {
      return res.status(400).json({ message: 'Cannot archive an event that has not ended yet. Event ends at: ' + event.endAt });
    } else if (!event.endAt && new Date(event.startAt) > now) {
      return res.status(400).json({ message: 'Cannot archive an event that has not started yet' });
    }

    // Check if already archived
    if (event.isArchived) {
      return res.status(400).json({ message: 'Event is already archived' });
    }

    // Archive the event
    event.isArchived = true;
    event.archivedAt = new Date();
    event.archivedBy = req.user.id;
    await event.save();

    res.json({ message: 'Event archived successfully', event });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/events/:id/unarchive - unarchive an event (event_office only)
export async function unarchiveEvent(req, res, next) {
  try {
    const { id } = req.params;

    // Only allow event_office and admin to unarchive events
    if (!req.user || (req.user.role !== 'event_office' && req.user.role !== 'admin')) {
      return res.status(403).json({ message: 'Only event office can unarchive events' });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    if (!event.isArchived) {
      return res.status(400).json({ message: 'Event is not archived' });
    }

    // Unarchive the event
    event.isArchived = false;
    event.archivedAt = null;
    event.archivedBy = null;
    await event.save();

    res.json({ message: 'Event unarchived successfully', event });
  } catch (err) {
    next(err);
  }
}

// POST /api/events/:id/register - register for an event
export async function registerForEvent(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Prevent admins and event_office from registering for events
    if (userRole === 'admin' || userRole === 'event_office') {
      return res.status(403).json({ message: 'Admins and Events Office staff cannot register for events' });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Prevent creators from registering for their own events
    if (event.createdBy && event.createdBy.toString() === userId) {
      return res.status(400).json({ message: 'Cannot register for events you created' });
    }

    // Check if event has already passed
    if (new Date(event.startAt) < new Date()) {
      return res.status(400).json({ message: 'Cannot register for past events' });
    }

    // Check if already registered
    if (event.attendees && event.attendees.includes(userId)) {
      return res.status(400).json({ message: 'You are already registered for this event' });
    }

    // Check capacity for trips
    if (event.capacity && event.attendees && event.attendees.length >= event.capacity) {
      return res.status(400).json({ message: 'Event is full' });
    }

    // Add user to attendees
    event.attendees = event.attendees || [];
    event.attendees.push(userId);
    await event.save();

    res.json({ message: 'Successfully registered for event', event });
  } catch (err) {
    next(err);
  }
}

// POST /api/events/:id/unregister - unregister from an event
export async function unregisterFromEvent(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if registered
    if (!event.attendees || !event.attendees.includes(userId)) {
      return res.status(400).json({ message: 'You are not registered for this event' });
    }

    // Remove user from attendees
    event.attendees = event.attendees.filter(attendeeId => attendeeId.toString() !== userId);
    await event.save();

    res.json({ message: 'Successfully unregistered from event', event });
  } catch (err) {
    next(err);
  }
}

// GET /api/events/my-registrations - events the current user is registered to (via attendees)
export async function getMyEventRegistrations(req, res, next) {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
    const userId = req.user.id;
    const now = new Date();

    // Find events where user is among attendees
    const events = await Event.find({ attendees: userId }).sort({ startAt: 1 }).lean();

    const upcoming = [];
    const past = [];

    for (const ev of events) {
      const item = {
        id: ev._id,
        _id: ev._id,
        title: ev.title,
        description: ev.description,
        location: ev.location,
        type: ev.type,
        startAt: ev.startAt,
        endAt: ev.endAt,
      };
      const start = new Date(ev.startAt);
      if (start >= now) {
        upcoming.push(item);
      } else {
        past.push(item);
      }
    }

    // Sort upcoming ascending, past descending
    upcoming.sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
    past.sort((a, b) => new Date(b.startAt) - new Date(a.startAt));

    res.json({ upcoming, past, total: upcoming.length + past.length });
  } catch (err) {
    next(err);
  }
}

// POST /api/events/:id/rate - rate an event (only if user attended)
export async function rateEvent(req, res, next) {
  try {
    const { id } = req.params;
    const { rating } = req.body;
    console.log(id, rating);
    // Validate rating
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }
    
    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    // Check if user attended the event
    const hasAttended = event.attendees && event.attendees.some(
      userId => userId.toString() === req.user.id
    );
    console.log(event.attendees, req.user.id, hasAttended);
    if (!hasAttended) {
      return res.status(403).json({ 
        message: 'You must have attended this event to rate it' 
      });
    }
    
    // Check if event has already started (optional - you can remove this if you want)
    if (new Date(event.startAt) > new Date()) {
      return res.status(400).json({ 
        message: 'You can only rate events that have started' 
      });
    }
    
    // Remove existing rating from this user (if any)
    event.ratings = event.ratings.filter(
      r => r.userId.toString() !== req.user.id
    );
    
    // Add new rating
    event.ratings.push({
      userId: req.user.id,
      rating: Number(rating)
    });
    
    // Recalculate average rating
    const sum = event.ratings.reduce((acc, r) => acc + r.rating, 0);
    event.averageRating = event.ratings.length > 0 
      ? (sum / event.ratings.length).toFixed(1)
      : 0;
    
    await event.save();
    
    res.json({ 
      message: 'Rating submitted successfully',
      averageRating: event.averageRating,
      totalRatings: event.ratings.length
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/events/:id/comment - add a comment to an event (only if user attended)
export async function addComment(req, res, next) {
  try {
    const { id } = req.params;
    const { text } = req.body;
    
    // Validate comment text
    if (!text || text.trim().length === 0) {
      return res.status(400).json({ message: 'Comment text is required' });
    }
    
    if (text.length > 500) {
      return res.status(400).json({ message: 'Comment must be 500 characters or less' });
    }
    
    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    // Check if user attended the event
    const hasAttended = event.attendees && event.attendees.some(
      userId => userId.toString() === req.user.id
    );

    if (!hasAttended) {
      return res.status(403).json({ 
        message: 'You must have attended this event to comment on it' 
      });
    }
    
    // Add comment
    event.comments.push({
      userId: req.user.id,
      text: text.trim(),
      createdAt: new Date()
    });
    
    await event.save();
    
    // Populate the newly added comment with user details
    await event.populate({
      path: 'comments.userId',
      select: 'firstName lastName email'
    });
    
    const newComment = event.comments[event.comments.length - 1];
    
    res.status(201).json({ 
      message: 'Comment added successfully',
      comment: newComment
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/events/:id/comments - get all comments for an event
export async function getComments(req, res, next) {
  try {
    const { id } = req.params;
    
    const event = await Event.findById(id)
      .populate({
        path: 'comments.userId',
        select: 'firstName lastName email'
      })
      .select('comments')
      .lean();
    
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    // Sort comments by newest first
    const sortedComments = (event.comments || []).sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
    
    res.json({ comments: sortedComments });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/events/:id/comments/:commentId - delete own comment
export async function deleteComment(req, res, next) {
  try {
    const { id, commentId } = req.params;
    
    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }
    
    const comment = event.comments.id(commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }
    
    // Check if user owns the comment or is admin/event_office
    if (comment.userId.toString() !== req.user.id && req.user.role !== 'admin' && req.user.role !== 'event_office') {
      return res.status(403).json({ message: 'You can only delete your own comments' });
    }
    
    // Check if an admin/event_office is deleting someone else's comment
    const isDeletingOthersComment = comment.userId.toString() !== req.user.id;
    
    // If admin/event_office is deleting someone else's comment, send warning email
    if (isDeletingOthersComment) {
      try {
        // Get the comment owner's details
        const commentOwner = await User.findById(comment.userId).select('name email');
        
        if (commentOwner && commentOwner.email) {
          // Send warning email
          await sendCommentDeletionWarning(
            commentOwner.email,
            commentOwner.name,
            event.title,
            comment.text,
            req.user.name || 'Administrator'
          );
          console.log(`✅ Warning email sent to ${commentOwner.email} for deleted comment`);
        }
      } catch (emailError) {
        // Log error but don't block the deletion
        console.error('❌ Failed to send comment deletion warning email:', emailError);
      }
    }
    
    // Use pull() instead of remove() for Mongoose 8.x
    event.comments.pull(commentId);
    await event.save();
    
    res.json({ message: 'Comment deleted successfully' });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/events/:id/request-certificate
 * Request a certificate of attendance for a completed workshop
 * Only for workshops that have ended and user is registered
 */
export async function requestCertificate(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Find the event
    const event = await Event.findById(id).populate('createdBy', 'firstName lastName email');
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Verify it's a workshop
    if (event.type !== 'workshop') {
      return res.status(400).json({ message: 'Certificates are only available for workshops' });
    }

    // Verify workshop is accepted
    if (event.pendingApproval !== 'Accepted') {
      return res.status(400).json({ message: 'Certificates are only available for approved workshops' });
    }

    // Verify user is registered for the workshop
    const isRegistered = event.attendees.some(attendeeId => attendeeId.toString() === userId);
    if (!isRegistered) {
      return res.status(403).json({ message: 'You must be registered for this workshop to receive a certificate' });
    }

    // Verify workshop has ended
    const now = new Date();
    const workshopEndDate = event.endAt || event.startAt;
    if (workshopEndDate > now) {
      return res.status(400).json({ 
        message: 'Certificates are only available after the workshop has finished',
        workshopEndDate: workshopEndDate
      });
    }

    // Get user details
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Construct attendee full name
    const attendeeName = user.firstName && user.lastName 
      ? `${user.firstName} ${user.lastName}`
      : user.email;

    // Import certificate service
    const { generateCertificateHTML } = await import('../services/certificateService.js');
    const { sendWorkshopCertificate } = await import('../services/emailService.js');

    // Generate certificate HTML
    const certificateHTML = generateCertificateHTML({
      attendeeName,
      workshopTitle: event.title,
      startDate: event.startAt,
      endDate: event.endAt,
      location: event.location,
      professors: event.professors,
      facultyResponsible: event.facultyResponsible
    });

    // Send certificate via email
    await sendWorkshopCertificate(
      user.email,
      attendeeName,
      event.title,
      certificateHTML
    );

    console.log(`✅ Certificate sent to ${user.email} for workshop "${event.title}"`);

    res.status(200).json({ 
      message: 'Certificate sent successfully to your email',
      email: user.email,
      workshopTitle: event.title
    });
  } catch (err) {
    console.error('❌ Error requesting certificate:', err);
    next(err);
  }
}