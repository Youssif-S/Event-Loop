import { Event } from '../models/Event.js';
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
    res.json(events);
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
    res.json(event);
  } catch (err) {
    next(err);
  }
}

// POST /api/events (create a bazaar) - restricted to event_office / admin
export async function createBazaar(req, res, next) {
  try {
    const schema = Joi.object({
      title: Joi.string().min(1).max(200).required(),
      description: Joi.string().allow('').max(2000).optional(),
      location: Joi.string().allow('').max(200).optional(),
      startAt: Joi.date().required(),
      endAt: Joi.date().optional(),
      registrationDeadline: Joi.date().optional(),
      vendors: Joi.array().items(
        Joi.object({ name: Joi.string().required(), description: Joi.string().optional(), contact: Joi.string().optional() })
      ).optional()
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
      type: 'bazaar',
      vendors: value.vendors || []
    });

    res.status(201).json(event);
  } catch (err) {
    next(err);
  }
}
