import { Court } from '../models/Court.js';
import { User } from '../models/User.js';

export async function listCourts(req, res, next) {
  try {
    const courts = await Court.find().lean();
    return res.json(courts);
  } catch (err) {
    next(err);
  }
}

export async function getCourtById(req, res, next) {
  try {
    const court = await Court.findById(req.params.id).lean();
    if (!court) {
      return res.status(404).json({ message: 'Court not found' });
    }
    return res.json(court);
  } catch (err) {
    next(err);
  }
}

export async function reserveCourt(req, res, next) {
  try {
    const courtId = req.params.id;
    const { date, startAt, endAt } = req.body;

    if (!date || !startAt || !endAt) {
      return res.status(400).json({ message: 'Missing required fields: date, startAt, endAt' });
    }
    if (startAt >= endAt) {
      return res.status(400).json({ message: 'startAt must be before endAt' });
    }

    const studentId = req.user?.id || req.user?._id || req.user?.userId;
    if (!studentId) return res.status(401).json({ message: 'Unauthorized' });

    // Fetch the student's information
    const student = await User.findById(studentId).select('firstName lastName uniId').lean();
    if (!student) {
      return res.status(404).json({ message: 'User not found' });
    }

    const studentName = `${student.firstName} ${student.lastName}`;
    const studentUniId = student.uniId;

    // Overlap rule (on same date): existing.startAt < endAt AND existing.endAt > startAt
    // Atomic update: only push if no overlapping reservation exists
    const updatedCourt = await Court.findOneAndUpdate(
      {
        _id: courtId,
        reservations: {
          $not: {
            $elemMatch: {
              date,
              startAt: { $lt: endAt },
              endAt: { $gt: startAt }
            }
          }
        }
      },
      {
        $push: { 
          reservations: { 
            studentId, 
            studentName, 
            studentUniId, 
            date, 
            startAt, 
            endAt 
          } 
        }
      },
      { new: true }
    );

    if (!updatedCourt) {
      const exists = await Court.exists({ _id: courtId });
      if (!exists) return res.status(404).json({ message: 'Court not found' });
      return res.status(409).json({ message: 'Time slot already reserved.' });
    }

    return res.status(201).json(updatedCourt);
  } catch (err) {
    next(err);
  }
}
