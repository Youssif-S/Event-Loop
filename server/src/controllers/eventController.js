import { Event } from '../models/Event.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { User } from '../models/User.js';
import { createNotification } from './notificationController.js';
import Joi from 'joi';

// GET /api/events?upcoming=true
export async function listEvents(req, res, next) {
  try {
    const { upcoming, q, type } = req.query;
    const now = new Date();
    const filter = {};
    const andClauses = [];

    if (upcoming === 'true') {
      andClauses.push({ startAt: { $gte: now } });
    }

    if (type) {
      andClauses.push({ type });
    }

    if (q) {
      // case-insensitive partial match across several fields
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      andClauses.push({
        $or: [
          { title: regex },
          { description: regex },
          { location: regex },
          { 'vendors.name': regex }
        ]
      });
    }

    if (andClauses.length > 0) {
      filter.$and = andClauses;
    }

    const events = await Event.find(filter).sort({ startAt: 1 }).lean();
    
    // For each event, get the actual registration count from EventRegistration
    const eventsWithCounts = await Promise.all(events.map(async (event) => {
      const registrationCount = await EventRegistration.countDocuments({ 
        eventId: event._id, 
        status: 'confirmed' 
      });
      return {
        ...event,
        attendees: Array(registrationCount).fill(null), // Set attendees array length to match registration count
        registrationCount // Also include explicit count for clarity
      };
    }));
    
    res.json(eventsWithCounts);
  } catch (err) {
    next(err);
  }
}

// GET /api/events/:id
export async function getEvent(req, res, next) {
  try {
    const { id } = req.params;
    const event = await Event.findById(id).lean();
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    // Get actual registration count from EventRegistration
    const registrationCount = await EventRegistration.countDocuments({ 
      eventId: event._id, 
      status: 'confirmed' 
    });
    
    res.json({
      ...event,
      attendees: Array(registrationCount).fill(null), // Set attendees array length to match registration count
      registrationCount
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/events - create an event (bazaar, conference, etc.) - restricted to event_office / admin
export async function createEvent(req, res, next) {
  try {
    const schema = Joi.object({
      title: Joi.string().min(1).max(200).required(),
      description: Joi.string().allow('').max(2000).optional(),
      location: Joi.string().allow('').max(200).optional(),
      startAt: Joi.date().required(),
      endAt: Joi.date().optional(),
      registrationDeadline: Joi.date().optional(),
      type: Joi.string().valid('bazaar','trip','workshop','conference','booth','other').default('other'),
      // Bazaar-specific fields
      vendors: Joi.array().items(
        Joi.object({ name: Joi.string().required(), description: Joi.string().optional(), contact: Joi.string().optional() })
      ).optional(),
      // Conference-specific fields
      fullAgenda: Joi.string().allow('').max(10000).optional(),
      website: Joi.string().uri().optional(),
      requiredBudget: Joi.number().min(0).optional(),
      fundingSource: Joi.string().valid('external','GUC').optional(),
      extraResources: Joi.array().items(Joi.string().max(200)).optional(),
      // Registration fields
      capacity: Joi.number().min(0).optional(),
      registrationEnabled: Joi.boolean().optional(),
      // Trip-specific field
      price: Joi.number().min(0).optional()
    });

    const { value, error } = schema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    // ensure start <= end if end provided
    if (value.endAt && new Date(value.endAt) < new Date(value.startAt)) {
      return res.status(400).json({ message: 'endAt must be after startAt' });
    }

    const event = await Event.create({
      title: value.title,
      description: value.description,
      location: value.location,
      startAt: value.startAt,
      endAt: value.endAt,
      registrationDeadline: value.registrationDeadline,
      type: value.type || 'other',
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
      registrationEnabled: value.registrationEnabled !== undefined ? value.registrationEnabled : true,
      // Trip field
      price: value.price
    });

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
      description: Joi.string().allow('').max(2000).optional(),
      location: Joi.string().allow('').max(200).optional(),
      startAt: Joi.date().optional(),
      endAt: Joi.date().optional(),
      registrationDeadline: Joi.date().optional(),
      type: Joi.string().valid('bazaar','trip','workshop','conference','booth','other').optional(),
      // Bazaar-specific fields
      vendors: Joi.array().items(
        Joi.object({ name: Joi.string().required(), description: Joi.string().optional(), contact: Joi.string().optional() })
      ).optional(),
      // Conference-specific fields
      fullAgenda: Joi.string().allow('').max(10000).optional(),
      website: Joi.string().uri().optional(),
      requiredBudget: Joi.number().min(0).optional(),
      fundingSource: Joi.string().valid('external','GUC').optional(),
      extraResources: Joi.array().items(Joi.string().max(200)).optional(),
      // Registration fields
      capacity: Joi.number().min(0).optional(),
      registrationEnabled: Joi.boolean().optional(),
      // Trip-specific field
      price: Joi.number().min(0).optional(),
      // Admin approval fields
      pendingApproval: Joi.string().valid('Accepted','Rejected','Pending').optional(),
      adminFeedback: Joi.string().allow('').max(1000).optional(),
      requestedEdits: Joi.string().allow('').max(1000).optional()
    }).min(1);

    const { value, error } = schema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    const event = await Event.findById(id);
    if (!event) return res.status(404).json({ message: 'Event not found' });
    // preserve original type to prevent professors from changing it
    const originalType = event.type;
    if (event.startAt && new Date(event.startAt) <= new Date()) {
      return res.status(400).json({ message: 'Cannot edit an event that already started or is in progress' });
    }

    // Authorization: allow admin and event_office to edit any event.
    // Professors may edit only workshops they created.
    if (!req.user) return res.status(401).json({ message: 'Missing user' });
    const role = req.user.role;
    if (role === 'professor') {
      if (event.type !== 'workshop') {
        return res.status(403).json({ message: 'Professors can only edit their workshops' });
      }
      // compare createdBy (ObjectId) with req.user.id (string)
      const creatorId = event.createdBy ? event.createdBy.toString() : null;
      if (!creatorId || creatorId !== req.user.id) {
        return res.status(403).json({ message: 'You do not own this workshop' });
      }
    } else if (role === 'admin' || role === 'event_office') {
      // allowed
    } else {
      return res.status(403).json({ message: 'Insufficient role to edit this event' });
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
        return res.status(400).json({ message: 'startAt cannot be after endAt' });
      }
    }

    // if end is being updated
    if (newEnd) {
      const compareStart = newStart || existingStart;
      if (compareStart && newEnd < compareStart) {
        return res.status(400).json({ message: 'endAt cannot be before startAt' });
      }
    }

    // Prevent professors from changing protected fields
    let updates = { ...value };
    const isProfessorResubmit = req.user.role === 'professor' && event.type === 'workshop' && event.pendingApproval === 'Rejected';
    
    if (req.user.role === 'professor') {
      delete updates.type;
      delete updates.createdBy;
      delete updates.attendees;
      delete updates.vendors;
      delete updates.price;
      delete updates.pendingApproval; // Professors cannot change their own approval status
      delete updates.adminFeedback;
      delete updates.requestedEdits;
      
      // If professor is editing a rejected workshop, auto-change status to Pending (resubmit)
      if (isProfessorResubmit) {
        updates.pendingApproval = 'Pending';
      }
    }

    // Check if pendingApproval status is changing (for notifications)
    const oldStatus = event.pendingApproval;
    const newStatus = updates.pendingApproval;
    const statusChanged = newStatus && newStatus !== oldStatus;

    Object.assign(event, updates);
    // Ensure professors cannot change the event type even if they attempted to send it
    if (req.user && req.user.role === 'professor') {
      event.type = originalType;
    }
    await event.save();

    // Send notification if workshop approval status changed
    if (statusChanged && event.type === 'workshop') {
      
      // If status changed by admin/event_office, notify professor
      if (event.createdBy && (req.user.role === 'admin' || req.user.role === 'event_office')) {
        let notificationTitle = '';
        let notificationMessage = '';
        let notificationType = 'general';

        if (newStatus === 'Accepted') {
          notificationTitle = 'Workshop Accepted! 🎉';
          notificationMessage = `Your workshop "${event.title}" has been approved by the admin.`;
          notificationType = 'workshop_accepted';
        } else if (newStatus === 'Rejected') {
          notificationTitle = 'Workshop Status Update';
          notificationMessage = `Your workshop "${event.title}" requires changes. Please check the feedback.`;
          notificationType = 'workshop_rejected';
        } else if (newStatus === 'Pending') {
          notificationTitle = 'Workshop Under Review';
          notificationMessage = `Your workshop "${event.title}" is now under review.`;
          notificationType = 'workshop_pending';
        }

        await createNotification({
          userId: event.createdBy,
          type: notificationType,
          title: notificationTitle,
          message: notificationMessage,
          relatedEvent: event._id
        });
      }
      
      // If professor resubmitted (Rejected → Pending), notify all event_office users
      if (isProfessorResubmit && newStatus === 'Pending') {
        try {
          const eventOfficeUsers = await User.find({ role: 'event_office' }).select('_id').lean();
          
          for (const eventOfficeUser of eventOfficeUsers) {
            await createNotification({
              userId: eventOfficeUser._id,
              type: 'general',
              title: '🔄 Workshop Resubmitted',
              message: `A professor has resubmitted the workshop "${event.title}" for review after making changes.`,
              relatedEvent: event._id
            });
          }
        } catch (notifErr) {
          console.error('Failed to send resubmit notifications:', notifErr);
        }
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
      return res.status(404).json({ message: 'Event not found' });
    }
    
    // Check if anyone has registered for this event
    if (event.attendees && event.attendees.length > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete event with registered attendees',
        attendeeCount: event.attendees.length 
      });
    }
    
    await Event.findByIdAndDelete(id);
    res.json({ message: 'Event deleted successfully', event });
  } catch (err) {
    next(err);
  }
}

// GET /api/events/bazaars/upcoming - list upcoming bazaars for vendors
export async function listUpcomingBazaars(req, res, next) {
  try {
    console.log('[listUpcomingBazaars] User:', req.user);
    const now = new Date();
    
    // Find all bazaars that haven't started yet
    const bazaars = await Event.find({
      type: 'bazaar',
      startAt: { $gte: now }
    })
      .sort({ startAt: 1 }) // Sort by start date (earliest first)
      .lean();
    
    console.log('[listUpcomingBazaars] Found', bazaars.length, 'bazaars');
    
    res.json({
      count: bazaars.length,
      bazaars
    });
  } catch (err) {
    next(err);
  }
}








// POST /api/events/workshop - create a workshop - restricted to professors
export async function createWorkshop(req, res, next) {
  try { 
    // Only allow professors, event_office, or admin to create workshops
    const role = req.user && (req.user.role || req.user.role === 0 ? req.user.role : null);
    if (!role || !['professor','event_office','admin'].includes(role)) {
      return res.status(403).json({ message: 'Insufficient role to create a workshop' });
    }

    const schema = Joi.object({
      title: Joi.string().min(1).max(300).required(),
      // Description is required; shortDescription removed per UI decision
      description: Joi.string().min(1).max(2000).required(),
      location: Joi.string().valid('GUC Cairo','GUC Berlin','Other').required(),
      startAt: Joi.date().required(),
      endAt: Joi.date().required(),
      registrationDeadline: Joi.date().required(),
      // fullAgenda made optional to avoid false empty validation errors
      fullAgenda: Joi.string().allow('').max(20000).optional(),
      facultyResponsible: Joi.string().valid('MET','IET','others').required(),
      professors: Joi.array().items(Joi.string().max(200)).min(1).required(),
      requiredBudget: Joi.number().min(0).required(),
      fundingSource: Joi.string().valid('external','GUC').required(),
      extraResources: Joi.array().items(Joi.string().max(200)).optional(),
      capacity: Joi.number().integer().min(1).required()
    });

    const { value, error } = schema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    // date guards
    if (value.endAt && new Date(value.endAt) < new Date(value.startAt)) {
      return res.status(400).json({ message: 'endAt must be after startAt' });
    }
    if (value.registrationDeadline && new Date(value.registrationDeadline) > new Date(value.startAt)) {
      return res.status(400).json({ message: 'registrationDeadline must be before startAt' });
    }

    const workshop = await Event.create({
      title: value.title,
      description: value.description,
      location: value.location,
      startAt: value.startAt,
      endAt: value.endAt,
      registrationDeadline: value.registrationDeadline,
      type: 'workshop',
      fullAgenda: value.fullAgenda,
      facultyResponsible: value.facultyResponsible,
      professors: value.professors || [],
      requiredBudget: value.requiredBudget,
      fundingSource: value.fundingSource,
      extraResources: value.extraResources || [],
      capacity: value.capacity,
      // record creator (req.user.id is set by auth middleware)
      createdBy: req.user.id,
      pendingApproval: "Pending"
    });

    // Send notification to all event_office users about new workshop submission
    try {
      const eventOfficeUsers = await User.find({ role: 'event_office' }).select('_id').lean();
      
      for (const eventOfficeUser of eventOfficeUsers) {
        await createNotification({
          userId: eventOfficeUser._id,
          type: 'general',
          title: '📋 New Workshop Submission',
          message: `A professor has submitted a new workshop "${workshop.title}" for review.`,
          relatedEvent: workshop._id
        });
      }
    } catch (notifErr) {
      console.error('Failed to send workshop submission notifications:', notifErr);
      // Don't fail the request if notification fails
    }

    res.status(201).json(workshop);
  } catch (err) {
    next(err);
  }
}

// GET /api/events/my-workshops - list workshops created by the current authenticated user
export async function getMyWorkshops(req, res, next) {
  try {
    if (!req.user || !req.user.id) return res.status(401).json({ message: 'Missing user' });
    const userId = req.user.id;

    // Find workshops where createdBy matches the authenticated user's id
    const workshops = await Event.find({ type: 'workshop', createdBy: userId }).sort({ startAt: 1 }).lean();
    res.json({ count: workshops.length, workshops });
  } catch (err) {
    next(err);
  }
}

// GET /api/events/:id/attendees - get list of participants for a workshop (professor-only, must own the workshop)
export async function getWorkshopAttendees(req, res, next) {
  try {
    if (!req.user || !req.user.id) return res.status(401).json({ message: 'Missing user' });
    
    const { id } = req.params;
    const event = await Event.findById(id).lean();
    
    if (!event) return res.status(404).json({ message: 'Event not found' });
    
    // Only allow professors to view attendees of workshops they created
    if (req.user.role === 'professor') {
      if (event.type !== 'workshop') {
        return res.status(403).json({ message: 'Professors can only view attendees of their workshops' });
      }
      const creatorId = event.createdBy ? event.createdBy.toString() : null;
      if (!creatorId || creatorId !== req.user.id) {
        return res.status(403).json({ message: 'You do not own this workshop' });
      }
    } else if (!['admin', 'event_office'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }
    
    // Get registrations from EventRegistration collection (the actual source of truth)
    const registrations = await EventRegistration.find({ 
      eventId: id, 
      status: 'confirmed' 
    }).lean();
    
    // Transform registrations to match expected attendee format
    const attendees = registrations.map(reg => ({
      _id: reg._id,
      firstName: reg.name.split(' ')[0] || reg.name,
      lastName: reg.name.split(' ').slice(1).join(' ') || '',
      email: reg.email,
      uniId: reg.universityId
    }));
    
    const capacity = event.capacity || 0;
    const remainingSpots = capacity > 0 ? Math.max(0, capacity - attendees.length) : null;
    
    res.json({
      eventId: event._id,
      eventTitle: event.title,
      capacity,
      attendeeCount: attendees.length,
      remainingSpots,
      attendees
    });
  } catch (err) {
    next(err);
  }
}
