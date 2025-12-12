import { Event } from '../models/Event.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { processWalletPayment, processWalletRefund, sendPaymentReceipt } from './paymentController.js';
import { findConflictingEvents } from '../utils/scheduleConflict.js';
import { promoteFromWaitlist } from './waitlistController.js';
import mongoose from 'mongoose';
import Joi from 'joi';

// Validation schema for registration
const registrationSchema = Joi.object({
  name: Joi.string().min(2).max(100).required()
    .messages({
      'string.empty': 'Name is required',
      'string.min': 'Name must be at least 2 characters',
      'string.max': 'Name must not exceed 100 characters'
    }),
  email: Joi.string().email().required()
    .messages({
      'string.empty': 'Email is required',
      'string.email': 'Email must be valid'
    }),
  universityId: Joi.when('role', {
    is: Joi.valid('event_office', 'admin'),
    then: Joi.string().allow('', null).optional(),
    otherwise: Joi.string().required().messages({
      'string.empty': 'University ID is required'
    })
  }),
  role: Joi.string().valid('student', 'staff', 'ta', 'professor', 'event_office', 'admin').required()
    .messages({
      'any.only': 'Role must be one of: student, staff, ta, professor, event_office, admin',
      'string.empty': 'Role is required'
    })
});

/**
 * Register for an event
 */
export async function registerForEvent(req, res) {
  const userId = req.user.id;
  // Validate request body first to fail fast without starting a session
  const { error, value } = registrationSchema.validate(req.body);
  console.log("VVVVVVVVVVVV", value);
  if (error) {
    return res.status(400).json({ message: error.details[0].message });
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { eventId } = req.params;
    console.log(value);
    const { name, email, universityId, role } = value;
    const emailLower = email.toLowerCase();

    // Pass session to all DB operations to ensure atomic read/writes
    const event = await Event.findById(eventId).session(session);
    if (!event) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if event type supports registration
    // Bazaar events use a different registration system (BazaarApplication)
    if (event.type === 'bazaar') {
      const isVendor =
        (req.body?.role && req.body.role.toLowerCase() === 'vendor') ||
        (req.user?.role && req.user.role.toLowerCase() === 'vendor');

      if (isVendor) {
        return res.status(400).json({
          message: 'Bazaar vendors must apply through the bazaar application form.'
        });
      }
      // Non-vendor attendees (students/staff/ta/professor/event_office/admin) are allowed to register normally.
    }

    // Check role-based restrictions
    if (event.allowedRoles && event.allowedRoles.length > 0) {
      // If allowedRoles is defined and not empty, check if user's role is allowed
      if (!event.allowedRoles.includes(role)) {
        await session.abortTransaction();
        return res.status(403).json({ 
          message: `This event is restricted to: ${event.allowedRoles.join(', ')}`,
          allowedRoles: event.allowedRoles 
        });
      }
    }

    if (!event.registrationEnabled) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Registration is closed' });
    }

    if (event.registrationDeadline && new Date() > new Date(event.registrationDeadline)) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Registration deadline passed' });
    }

    // Critical: Check capacity inside transaction to prevent race conditions
    if (event.capacity) {
      const currentRegistrations = await EventRegistration.countDocuments({
        eventId,
        status: 'confirmed'
      }).session(session);

      if (currentRegistrations >= event.capacity) {
        await session.abortTransaction();
        return res.status(400).json({ message: 'Event is at full capacity' });
      }
    }

    // Critical: Check for duplicates BEFORE charging payment
    const existingRegistration = await EventRegistration.findOne({
      eventId,
      status: 'confirmed',
      $or: [{ email: emailLower }, { universityId }]
    }).session(session);

    if (existingRegistration) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'You are already registered for this event' });
    }

    // Process Payment
    if (event.price && event.price > 0) {
      const paymentResult = await processWalletPayment(
        emailLower,
        event.price,
        `Payment for: ${event.title}`,
        event._id,
        session
      );

      if (!paymentResult.success) {
        await session.abortTransaction();
        return res.status(paymentResult.statusCode || 400).json({
          message: paymentResult.message,
          required: paymentResult.required,
          available: paymentResult.available
        });
      }
    }
    if (userId) {
        await Event.findByIdAndUpdate(eventId, {
            $addToSet: { attendees: userId }
        }).session(session);
    }
    // Create registration (returns an array when using session)
    const [registration] = await EventRegistration.create([{
      eventId,
      name,
      email: emailLower,
      universityId,
      role,
      status: 'confirmed',
      registeredAt: new Date()
    }], { session });

    await session.commitTransaction();

    if (event.price && event.price > 0) {
      sendPaymentReceipt(emailLower, {
        registrationId: registration._id,
        registrationName: name,
        eventTitle: event.title,
        eventType: event.type,
        eventLocation: event.location,
        eventStartAt: event.startAt,
        amount: event.price,
        paymentDate: registration.registeredAt
      }).catch(err => {
        console.error('Email send failed but registration succeeded:', err);
      });
    }

    res.status(201).json({
      message: 'Successfully registered',
      registration
    });

  } catch (error) {
    // If anything fails, rollback changes (including payment)
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    console.error('Registration error:', error);
    res.status(500).json({
      message: 'Registration failed. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  } finally {
    session.endSession();
  }
}

/**
 * Get all registrations for an event (admin/organizer only)
 */
export async function getEventRegistrations(req, res) {
  try {
    const { eventId } = req.params;

    // Check if event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Get all registrations
    const registrations = await EventRegistration.find({ 
      eventId,
      status: 'confirmed'
    }).sort({ registeredAt: -1 });

    res.json({
      event: {
        id: event._id,
        title: event.title,
        type: event.type
      },
      totalRegistrations: registrations.length,
      capacity: event.capacity || 'Unlimited',
      registrations
    });

  } catch (error) {
    console.error('Get registrations error:', error);
    res.status(500).json({ 
      message: 'An error occurred while fetching registrations' 
    });
  }
}

/**
 * Cancel a registration
 */
export async function cancelRegistration(req, res) {
  const userId = req.user.id;
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { registrationId } = req.params;

    // 1. Get registration with session
    const registration = await EventRegistration.findById(registrationId)
      .populate('eventId')
      .session(session);
    
    if (!registration) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Registration not found' });
    }

    if (registration.status === 'cancelled') {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Registration is already cancelled' });
    }

    const event = registration.eventId;
    if (!event) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Associated event not found' });
    }

    // 2. Check cancellation deadline
    const eventStartDate = new Date(event.startAt);
    const now = new Date();
    const twoWeeksInMs = 14 * 24 * 60 * 60 * 1000;
    if (eventStartDate - now < twoWeeksInMs) {
      await session.abortTransaction();
      return res.status(400).json({ 
        message: 'Cancellation is only allowed at least 2 weeks before the event' 
      });
    }

    // 3. Process Refund if needed (using the helper with session)
    let refundAmount = 0;
    if (event.price && event.price > 0) {
      refundAmount = event.price;
      const refundResult = await processWalletRefund(
        registration.email,
        refundAmount,
        `Refund for cancelled registration: ${event.title}`,
        event._id,
        session
      );

      if (!refundResult.success) {
        await session.abortTransaction();
        return res.status(refundResult.statusCode || 500).json({ 
          message: 'Refund failed: ' + refundResult.message 
        });
      }
    }

    if (userId) {
        await Event.findByIdAndUpdate(event._id, {
            $pull: { attendees: userId }
        }).session(session);
    }
    
    // 4. Update status
    registration.status = 'cancelled';
    await registration.save({ session });

    // 5. Commit
    await session.commitTransaction();

    // 6. Try to promote someone from the waitlist (after transaction commits)
    // Only for free events (paid events don't have waitlists)
    let promotionResult = null;
    if (!event.price || event.price === 0) {
      promotionResult = await promoteFromWaitlist(event._id);
      if (promotionResult.success) {
        console.log(`✅ Promoted ${promotionResult.promotedUser?.name} from waitlist for event: ${event.title}`);
      }
    }

    res.json({
      message: refundAmount > 0 
        ? `Registration cancelled. ${refundAmount} EGP successfully refunded to wallet.`
        : 'Registration cancelled successfully',
      registration,
      refundAmount,
      waitlistPromotion: promotionResult
    });

  } catch (error) {
    if (session.inTransaction()) await session.abortTransaction();
    console.error('Cancel registration error:', error);
    res.status(500).json({ message: 'An error occurred while cancelling' });
  } finally {
    session.endSession();
  }
}

/**
 * Get current user's registrations
 * Can filter by upcoming or past events
 */
export async function getMyRegistrations(req, res) {
  try {
    const email = req.user?.email;  
    console.log("CCCCCCCCCCCCCC", email);
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const emailLower = email.toLowerCase();

    // Get all confirmed registrations for this email
    const registrations = await EventRegistration.find({ 
      email: emailLower,
      status: 'confirmed'
    }).lean();

    // Get all waitlisted registrations for this email
    const waitlistedRegistrations = await EventRegistration.find({
      email: emailLower,
      status: 'waitlisted'
    }).sort({ waitlistedAt: 1 }).lean();

    console.log("BABABABABABA", registrations);
    
    // Combine all event IDs
    const allEventIds = [
      ...registrations.map(reg => reg.eventId),
      ...waitlistedRegistrations.map(reg => reg.eventId)
    ];

    if (allEventIds.length === 0) {
      return res.json({
        upcoming: [],
        past: [],
        waitlisted: [],
        total: 0
      });
    }

    // Fetch all events
    const events = await Event.find({ _id: { $in: allEventIds } }).lean();

    // Create a map for quick event lookup
    const eventMap = {};
    events.forEach(event => {
      eventMap[event._id.toString()] = event;
    });

    // Combine registration data with event data
    const now = new Date();
    const upcomingEvents = [];
    const pastEvents = [];

    registrations.forEach(registration => {
      const event = eventMap[registration.eventId.toString()];
      if (event) {
        const eventData = {
          registrationId: registration._id,
          eventId: event._id,
          title: event.title,
          description: event.description,
          location: event.location,
          type: event.type,
          startAt: event.startAt,
          endAt: event.endAt,
          registeredAt: registration.registeredAt,
          registrationStatus: registration.status
        };

        // Check if event is upcoming or past
        const eventStart = new Date(event.startAt);
        if (eventStart >= now) {
          upcomingEvents.push(eventData);
        } else {
          pastEvents.push(eventData);
        }
      }
    });

    // Sort by start date
    upcomingEvents.sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
    pastEvents.sort((a, b) => new Date(b.startAt) - new Date(a.startAt)); // Most recent first

    // Process waitlisted registrations
    const waitlistedEvents = [];
    for (let i = 0; i < waitlistedRegistrations.length; i++) {
      const registration = waitlistedRegistrations[i];
      const event = eventMap[registration.eventId.toString()];
      if (event) {
        // Calculate position in waitlist
        const position = await EventRegistration.countDocuments({
          eventId: registration.eventId,
          status: 'waitlisted',
          waitlistedAt: { $lte: registration.waitlistedAt }
        });

        waitlistedEvents.push({
          registrationId: registration._id,
          eventId: event._id,
          title: event.title,
          description: event.description,
          location: event.location,
          type: event.type,
          startAt: event.startAt,
          endAt: event.endAt,
          waitlistedAt: registration.waitlistedAt,
          position: position,
          registrationStatus: registration.status
        });
      }
    }

    res.json({
      upcoming: upcomingEvents,
      past: pastEvents,
      waitlisted: waitlistedEvents,
      total: upcomingEvents.length + pastEvents.length + waitlistedEvents.length
    });

  } catch (error) {
    console.error('Get my registrations error:', error);
    res.status(500).json({ 
      message: 'An error occurred while fetching your registrations' 
    });
  }
}

/**
 * Check for schedule conflicts before registering for an event
 * Returns any events that overlap with the target event
 */
export async function checkScheduleConflict(req, res) {
  try {
    const { eventId } = req.params;
    const user = req.user;

    if (!user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    // Get the target event
    const targetEvent = await Event.findById(eventId).lean();
    if (!targetEvent) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Get user's confirmed registrations
    const userRegistrations = await EventRegistration.find({
      email: user.email.toLowerCase(),
      status: 'confirmed'
    }).lean();

    if (userRegistrations.length === 0) {
      return res.json({
        hasConflict: false,
        conflictingEvents: [],
        message: 'No conflicts found'
      });
    }

    // Get all registered event IDs
    const registeredEventIds = userRegistrations.map(reg => reg.eventId);

    // Fetch event details for all registered events
    const registeredEvents = await Event.find({
      _id: { $in: registeredEventIds }
    }).lean();

    // Check for conflicts
    const conflictingEvents = findConflictingEvents(targetEvent, registeredEvents);

    res.json({
      hasConflict: conflictingEvents.length > 0,
      conflictingEvents: conflictingEvents,
      message: conflictingEvents.length > 0 
        ? `Found ${conflictingEvents.length} schedule conflict(s)` 
        : 'No conflicts found'
    });

  } catch (error) {
    console.error('Check schedule conflict error:', error);
    res.status(500).json({ 
      message: 'An error occurred while checking for conflicts' 
    });
  }
}
