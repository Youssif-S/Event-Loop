import { Event } from '../models/Event.js';
import { User } from '../models/User.js';
import { EventRegistration } from '../models/EventRegistration.js';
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
  universityId: Joi.string().required()
    .messages({
      'string.empty': 'University ID is required'
    }),
  role: Joi.string().valid('student', 'staff', 'ta', 'professor').required()
    .messages({
      'any.only': 'Role must be one of: student, staff, ta, professor',
      'string.empty': 'Role is required'
    })
});

/**
 * Register for an event
 */
export async function registerForEvent(req, res) {
  try {
    // Validate request body
    const { error, value } = registrationSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ 
        message: error.details[0].message 
      });
    }

    const { eventId } = req.params;
    const { name, email, universityId, role } = value;

    // Check if event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if event type is workshop or trip
    if (!['workshop', 'trip'].includes(event.type)) {
      return res.status(400).json({ 
        message: 'Registration is only available for workshops and trips' 
      });
    }

    // Check if registration is enabled
    if (!event.registrationEnabled) {
      return res.status(400).json({ 
        message: 'Registration is currently closed for this event' 
      });
    }

    // Check registration deadline
    if (event.registrationDeadline && new Date() > new Date(event.registrationDeadline)) {
      return res.status(400).json({ 
        message: 'Registration deadline has passed' 
      });
    }

    // Check event capacity
    if (event.capacity) {
      const currentRegistrations = await EventRegistration.countDocuments({ 
        eventId,
        status: 'confirmed' 
      });
      
      if (currentRegistrations >= event.capacity) {
        return res.status(400).json({ 
          message: 'Event is at full capacity' 
        });
      }
    }

    // Create registration
    const registration = await EventRegistration.create({
      eventId,
      name,
      email: email.toLowerCase(),
      universityId,
      role
    });

    res.status(201).json({
      message: 'Successfully registered for the event',
      registration: {
        id: registration._id,
        eventId: registration.eventId,
        name: registration.name,
        email: registration.email,
        universityId: registration.universityId,
        role: registration.role,
        registeredAt: registration.registeredAt,
        status: registration.status
      }
    });

  } catch (error) {
    // Handle duplicate registration
    if (error.code === 11000) {
      if (error.keyPattern.email) {
        return res.status(400).json({ 
          message: 'This email is already registered for this event' 
        });
      }
      if (error.keyPattern.universityId) {
        return res.status(400).json({ 
          message: 'This university ID is already registered for this event' 
        });
      }
    }
    
    console.error('Event registration error:', error);
    console.error('Error stack:', error.stack);
    console.error('Error message:', error.message);
    res.status(500).json({ 
      message: 'An error occurred during registration. Please try again.',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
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
  try {
    const { registrationId } = req.params;

    const registration = await EventRegistration.findById(registrationId)
      .populate('eventId');
    
    if (!registration) {
      return res.status(404).json({ message: 'Registration not found' });
    }

    if (registration.status === 'cancelled') {
      return res.status(400).json({ message: 'Registration is already cancelled' });
    }

    const event = registration.eventId;
    if (!event) {
      return res.status(404).json({ message: 'Associated event not found' });
    }

    // Check if cancellation is allowed (at least 2 weeks before event)
    const eventStartDate = new Date(event.startAt);
    const now = new Date();
    const twoWeeksInMs = 14 * 24 * 60 * 60 * 1000;
    const timeDifference = eventStartDate - now;

    if (timeDifference < twoWeeksInMs) {
      return res.status(400).json({ 
        message: 'Cancellation is only allowed at least 2 weeks before the event' 
      });
    }

    // Process refund if event has a price
    let refundAmount = 0;
    if (event.price && event.price > 0) {
      refundAmount = event.price;

      // Find user by email and add refund to wallet
      const user = await User.findOne({ email: registration.email.toLowerCase() });
      if (user) {
        if (!user.wallet) {
          user.wallet = { balance: 0, transactions: [] };
        }

        user.wallet.balance += refundAmount;
        user.wallet.transactions.push({
          type: 'refund',
          amount: refundAmount,
          description: `Refund for cancelled registration: ${event.title}`,
          eventId: event._id,
          createdAt: new Date()
        });

        await user.save();
      }
    }

    // Update status to cancelled
    registration.status = 'cancelled';
    await registration.save();

    res.json({
      message: refundAmount > 0 
        ? `Registration cancelled successfully. ${refundAmount} EGP has been refunded to your wallet.`
        : 'Registration cancelled successfully',
      registration,
      refundAmount
    });

  } catch (error) {
    console.error('Cancel registration error:', error);
    res.status(500).json({ 
      message: 'An error occurred while cancelling the registration' 
    });
  }
}

/**
 * Get current user's registrations
 * Can filter by upcoming or past events
 */
export async function getMyRegistrations(req, res) {
  try {
    const { email } = req.query;
    
    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // Get all confirmed registrations for this email
    const registrations = await EventRegistration.find({ 
      email: email.toLowerCase(),
      status: 'confirmed'
    }).lean();

    if (registrations.length === 0) {
      return res.json({
        upcoming: [],
        past: [],
        total: 0
      });
    }

    // Get all event IDs
    const eventIds = registrations.map(reg => reg.eventId);

    // Fetch all events
    const events = await Event.find({ _id: { $in: eventIds } }).lean();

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

    res.json({
      upcoming: upcomingEvents,
      past: pastEvents,
      total: upcomingEvents.length + pastEvents.length
    });

  } catch (error) {
    console.error('Get my registrations error:', error);
    res.status(500).json({ 
      message: 'An error occurred while fetching your registrations' 
    });
  }
}
