import { GymSession } from '../models/GymSession.js';
import Joi from 'joi';

// --- Helper Functions ---

function buildDateFilter(month, year) {
  const now = new Date();
  const y = Number.isFinite(+year) ? +year : now.getFullYear();
  if (month != null) {
    const mIdx = Math.max(1, Math.min(12, parseInt(month, 10) || 1)) - 1;
    const start = new Date(Date.UTC(y, mIdx, 1));
    const end = new Date(Date.UTC(y, mIdx + 1, 1));
    return { date: { $gte: start, $lt: end } };
  }
  if (year != null) {
    const start = new Date(Date.UTC(y, 0, 1));
    const end = new Date(Date.UTC(y + 1, 0, 1));
    return { date: { $gte: start, $lt: end } };
  }
  return {};
}

function calculateEndTime(startTime, durationMinutes) {
  const [hours, minutes] = startTime.split(':').map(Number);
  const totalMinutes = hours * 60 + minutes + durationMinutes;
  const endHours = Math.floor(totalMinutes / 60) % 24;
  const endMinutes = totalMinutes % 60;
  return `${String(endHours).padStart(2, '0')}:${String(endMinutes).padStart(2, '0')}`;
}

function normalizeDateToMidnight(date) {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

// --- Implemented Controller Functions ---

export async function seedDatabase(req, res, next) {
  try {
    const now = new Date();
    const year = now.getUTCFullYear();
    const month = now.getUTCMonth();

    await GymSession.deleteMany({
      date: { $gte: new Date(Date.UTC(year, month, 1)), $lt: new Date(Date.UTC(year, month + 1, 1)) },
    });

    const sessionsToCreate = [
      { name: 'Yoga', type: 'Mind-Body', date: new Date(year, month, 3), startTime: '09:00', durationMinutes: 60, maxParticipants: 20 },
      { name: 'Pilates', type: 'Flexibility', date: new Date(year, month, 5), startTime: '11:00', durationMinutes: 50, maxParticipants: 15 },
      { name: 'Aerobics', type: 'Cardio', date: new Date(year, month, 7), startTime: '17:00', durationMinutes: 45, maxParticipants: 25 },
      { name: 'Zumba', type: 'Dance', date: new Date(year, month, 10), startTime: '18:00', durationMinutes: 60, maxParticipants: 30 },
      { name: 'Cross Circuit', type: 'HIIT', date: new Date(year, month, 12), startTime: '08:00', durationMinutes: 45, maxParticipants: 15 },
      { name: 'Kick-boxing', type: 'Combat', date: new Date(year, month, 14), startTime: '19:00', durationMinutes: 60, maxParticipants: 18 },
      { name: 'Yoga', type: 'Mind-Body', date: new Date(year, month, 17), startTime: '09:00', durationMinutes: 60, maxParticipants: 20 },
      { name: 'Zumba', type: 'Dance', date: new Date(year, month, 21), startTime: '18:00', durationMinutes: 60, maxParticipants: 30 },
    ]
      .map(s => ({ ...s, endTime: calculateEndTime(s.startTime, s.durationMinutes) }))
      .map(s => ({ ...s, date: normalizeDateToMidnight(s.date) }));

    const inserted = await GymSession.insertMany(sessionsToCreate);
    res.status(201).json({ message: `Seeded ${inserted.length} sessions for the current month.` });
  } catch (err) {
    next(err);
  }
}

export async function getAllSessions(req, res, next) {
  try {
    const { month, year } = req.query;
    const filter = buildDateFilter(month, year);
    const sessions = await GymSession.find(filter).sort({ date: 1, startTime: 1 }).lean();
    res.json(sessions);
  } catch (err) {
    next(err);
  }
}

export async function createSession(req, res, next) {
  try {
    const schema = Joi.object({
      name: Joi.string().required(),
      type: Joi.string().required(),
      date: Joi.alternatives().try(Joi.date(), Joi.string()).required(),
      startTime: Joi.string().pattern(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/).required(),
      durationMinutes: Joi.number().integer().min(15).required(),
      maxParticipants: Joi.number().integer().min(1).required(),
    });
    const { error, value } = schema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    const { name, type, date, startTime, durationMinutes, maxParticipants } = value;
    const endTime = calculateEndTime(startTime, durationMinutes);
    const normalizedDate = normalizeDateToMidnight(date);

    // Compute UTC day window to avoid timezone equality issues
    const dayStart = new Date(Date.UTC(
      normalizedDate.getUTCFullYear(),
      normalizedDate.getUTCMonth(),
      normalizedDate.getUTCDate()
    ));
    const dayEnd = new Date(Date.UTC(
      normalizedDate.getUTCFullYear(),
      normalizedDate.getUTCMonth(),
      normalizedDate.getUTCDate() + 1
    ));

    // Robust conflict check in the same day window
    const conflictingSession = await GymSession.findOne({
      date: { $gte: dayStart, $lt: dayEnd },
      startTime: { $lt: endTime },
      endTime: { $gt: startTime },
    });

    if (conflictingSession) {
      return res.status(409).json({
        message: 'Scheduling conflict with an existing session',
        conflict: { name: conflictingSession.name, time: `${conflictingSession.startTime} - ${conflictingSession.endTime}` },
      });
    }

    const newSession = new GymSession({
      name, type, date: normalizedDate, startTime, endTime, durationMinutes, maxParticipants,
    });
    const savedSession = await newSession.save();
    res.status(201).json(savedSession);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'A session at the same start time already exists for this date' });
    }
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(val => val.message);
      return res.status(400).json({ message: 'Validation failed', errors: messages });
    }
    console.error('Create session error:', err);
    res.status(500).json({ message: 'An unexpected error occurred' });
  }
}

// --- Stubbed Controller Functions ---

export async function bookSession(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user?.id || req.user?._id || req.user?.userId;
    
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    // Check if user role is allowed to book sessions
    const allowedRoles = ['student', 'staff', 'ta', 'professor'];
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: 'Only students, staff, TAs, and professors can book gym sessions' 
      });
    }

    const session = await GymSession.findById(id);
    
    if (!session) {
      return res.status(404).json({ message: 'Gym session not found' });
    }

    // Check if session is in the past
    const sessionDateTime = new Date(session.date);
    sessionDateTime.setUTCHours(0, 0, 0, 0);
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    
    if (sessionDateTime < today) {
      return res.status(400).json({ message: 'Cannot book a past session' });
    }

    // Check if user already booked this session
    const alreadyBooked = session.bookings.some(
      booking => booking.toString() === userId.toString()
    );
    
    if (alreadyBooked) {
      return res.status(400).json({ message: 'You have already booked this session' });
    }

    // Check if session is full
    if (session.bookings.length >= session.maxParticipants) {
      return res.status(400).json({ message: 'This session is full' });
    }

    // Add user to bookings
    session.bookings.push(userId);
    await session.save();

    res.status(200).json({ 
      message: 'Successfully booked gym session',
      session 
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSession(req, res, next) {
  try {
    const { id } = req.params;
    const schema = Joi.object({
      date: Joi.alternatives().try(Joi.date(), Joi.string()).optional(),
      startTime: Joi.string().pattern(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
      durationMinutes: Joi.number().integer().min(15).optional(),
    });
    
    const { error, value } = schema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    const session = await GymSession.findById(id);
    if (!session) return res.status(404).json({ message: 'Session not found' });

    const { date, startTime, durationMinutes } = value;

    // Update fields if provided
    if (date !== undefined) {
      session.date = normalizeDateToMidnight(date);
    }
    if (startTime !== undefined) {
      session.startTime = startTime;
    }
    if (durationMinutes !== undefined) {
      session.durationMinutes = durationMinutes;
    }

    // Recalculate endTime based on (potentially updated) startTime and durationMinutes
    session.endTime = calculateEndTime(session.startTime, session.durationMinutes);

    // Check for conflicts with other sessions (excluding this one)
    const dayStart = new Date(Date.UTC(
      session.date.getUTCFullYear(),
      session.date.getUTCMonth(),
      session.date.getUTCDate()
    ));
    const dayEnd = new Date(Date.UTC(
      session.date.getUTCFullYear(),
      session.date.getUTCMonth(),
      session.date.getUTCDate() + 1
    ));

    const conflictingSession = await GymSession.findOne({
      _id: { $ne: id },
      date: { $gte: dayStart, $lt: dayEnd },
      startTime: { $lt: session.endTime },
      endTime: { $gt: session.startTime },
    });

    if (conflictingSession) {
      return res.status(409).json({
        message: 'Scheduling conflict with an existing session',
        conflict: { 
          name: conflictingSession.name, 
          time: `${conflictingSession.startTime} - ${conflictingSession.endTime}` 
        },
      });
    }

    const updatedSession = await session.save();
    res.json(updatedSession);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'A session at the same start time already exists for this date' });
    }
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(val => val.message);
      return res.status(400).json({ message: 'Validation failed', errors: messages });
    }
    next(err);
  }
}

export async function deleteSession(req, res, next) {
  try {
    const { id } = req.params;
    const session = await GymSession.findById(id);
    
    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Check if there are any bookings
    if (session.bookings && session.bookings.length > 0) {
      return res.status(400).json({ 
        message: `Cannot delete session. ${session.bookings.length} user(s) have booked this session.`,
        bookingsCount: session.bookings.length
      });
    }

    await GymSession.findByIdAndDelete(id);
    res.json({ message: 'Session deleted successfully' });
  } catch (err) {
    next(err);
  }
}
