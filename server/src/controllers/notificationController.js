import Notification from '../models/Notification.js';
import { User } from '../models/User.js';
import { Event } from '../models/Event.js';

// GET /api/notifications - get current user's notifications (most recent first)
export async function getUserNotifications(req, res) {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const notifications = await Notification.find({ userId })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const unreadCount = await Notification.countDocuments({ userId, read: false });

    res.json({ notifications, unreadCount });
  } catch (err) {
    console.error('getUserNotifications error', err);
    res.status(500).json({ message: 'Failed to fetch notifications' });
  }
}

// POST /api/notifications/mark-read - body: { id }
export async function markNotificationRead(req, res) {
  try {
    const userId = req.user?.id;
    const { id } = req.body;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    if (!id) return res.status(400).json({ message: 'Missing id' });

    const n = await Notification.findOneAndUpdate({ _id: id, userId }, { read: true }, { new: true });
    if (!n) return res.status(404).json({ message: 'Notification not found' });
    res.json({ success: true, notification: n });
  } catch (err) {
    console.error('markNotificationRead error', err);
    res.status(500).json({ message: 'Failed to mark read' });
  }
}

// POST /api/notifications/mark-all - marks all for current user as read
export async function markAllNotificationsRead(req, res) {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });
    await Notification.updateMany({ userId, read: false }, { read: true });
    res.json({ success: true });
  } catch (err) {
    console.error('markAllNotificationsRead error', err);
    res.status(500).json({ message: 'Failed to mark all read' });
  }
}

// FEATURE: Create notifications when a new event is created
export async function createNewEventNotifications(event) {
  try {
    if (!event || !event._id) {
      console.warn('createNewEventNotifications called with invalid event');
      return 0;
    }

    // Fetch all users excluding system/admin filter if needed (send to all roles)
    const users = await User.find({}).select('_id').lean();
    if (!users || users.length === 0) {
      console.warn('No users found to notify');
      return 0;
    }

    const message = `New Event: ${event.title || event.name || 'Untitled'}`;
    const docs = users.map(u => ({
      userId: u._id,
      type: 'new_event',
      eventId: event._id,
      message,
      read: false,
      metadata: { eventType: event.type || null, startAt: event.startAt || null }
    }));

    const inserted = await Notification.insertMany(docs);
    console.log(`createNewEventNotifications: created ${inserted.length} notifications for event ${event._id}`);
    return inserted.length;
  } catch (err) {
    console.error('createNewEventNotifications error', err);
    return 0;
  }
}

// FEATURE: Create workshop submission/resubmission notifications for event office
export async function createWorkshopNotifications(workshop, isResubmit = false) {
  try {
    if (!workshop || !workshop._id) {
      console.warn('createWorkshopNotifications called with invalid workshop');
      return 0;
    }

    // Fetch all event_office users
    const eventOfficeUsers = await User.find({ role: 'event_office' }).select('_id').lean();
    if (!eventOfficeUsers || eventOfficeUsers.length === 0) {
      console.warn('No event_office users found to notify');
      return 0;
    }

    const message = isResubmit 
      ? `Workshop "${workshop.title}" has been resubmitted for review by a professor.`
      : `New workshop submission "${workshop.title}" requires your review.`;
    
    const type = isResubmit ? 'workshop_resubmitted' : 'workshop_submitted';

    const docs = eventOfficeUsers.map(u => ({
      userId: u._id,
      type: type,
      eventId: workshop._id,
      message,
      read: false,
      metadata: { 
        workshopTitle: workshop.title,
        startAt: workshop.startAt || null,
        isResubmit
      }
    }));

    const inserted = await Notification.insertMany(docs);
    console.log(`createWorkshopNotifications: created ${inserted.length} notifications for workshop ${workshop._id} (resubmit: ${isResubmit})`);
    return inserted.length;
  } catch (err) {
    console.error('createWorkshopNotifications error', err);
    return 0;
  }
}

// FEATURE: Create notification for professor when workshop is approved/rejected
export async function createWorkshopStatusNotification(workshop, professorId, status, feedback = '') {
  try {
    if (!workshop || !workshop._id || !professorId) {
      console.warn('createWorkshopStatusNotification called with invalid parameters');
      return 0;
    }

    let message = '';
    let type = '';
    
    if (status === 'Accepted') {
      message = `Your workshop "${workshop.title}" has been approved!`;
      type = 'workshop_accepted';
    } else if (status === 'Rejected') {
      message = `Your workshop "${workshop.title}" has been rejected.${feedback ? ' Reason: ' + feedback : ''}`;
      type = 'workshop_rejected';
    } else if (status === 'Pending' && feedback) {
      // This is an edit request
      message = `Your workshop "${workshop.title}" requires revisions. Feedback: ${feedback}`;
      type = 'workshop_edit_requested';
    } else {
      message = `Your workshop "${workshop.title}" status has been updated to ${status}.`;
      type = 'workshop_status_update';
    }

    const notification = await Notification.create({
      userId: professorId,
      type: type,
      eventId: workshop._id,
      message,
      read: false,
      metadata: {
        workshopTitle: workshop.title,
        status: status,
        feedback: feedback || null
      }
    });

    console.log(`createWorkshopStatusNotification: created notification for professor ${professorId} about workshop ${workshop._id}`);
    return 1;
  } catch (err) {
    console.error('createWorkshopStatusNotification error', err);
    return 0;
  }
}

// FEATURE: send reminders to attendees (24h & 1h). Called by scheduler.
export async function sendEventReminders() {
  try {
    const now = new Date();
    const in24hStart = new Date(now.getTime() + 24 * 60 * 60 * 1000 - 15 * 60 * 1000); // -15min window left
    const in24hEnd = new Date(now.getTime() + 24 * 60 * 60 * 1000 + 15 * 60 * 1000); // +15min
    const in1hStart = new Date(now.getTime() + 1 * 60 * 60 * 1000 - 15 * 60 * 1000);
    const in1hEnd = new Date(now.getTime() + 1 * 60 * 60 * 1000 + 15 * 60 * 1000);

    // Find events with attendees starting ~24h
    const ev24 = await Event.find({
      startAt: { $gte: in24hStart, $lt: in24hEnd },
      attendees: { $exists: true, $ne: [] }
    }).lean();

    // Find events with attendees starting ~1h
    const ev1 = await Event.find({
      startAt: { $gte: in1hStart, $lt: in1hEnd },
      attendees: { $exists: true, $ne: [] }
    }).lean();

    let total = 0;

    for (const e of ev24) {
      const formattedTime = new Date(e.startAt).toLocaleString();
      const users = e.attendees || [];
      const notes = users.map(u => ({
        userId: u,
        type: 'reminder_24h',
        eventId: e._id,
        message: `Reminder: ${e.title} starts tomorrow at ${formattedTime}`,
        read: false,
        metadata: { eventStart: e.startAt }
      }));
      if (notes.length) {
        const ins = await Notification.insertMany(notes);
        total += ins.length;
        console.log(`sendEventReminders: sent ${ins.length} 24h reminders for event ${e._id}`);
      }
    }

    for (const e of ev1) {
      const formattedTime = new Date(e.startAt).toLocaleString();
      const users = e.attendees || [];
      const notes = users.map(u => ({
        userId: u,
        type: 'reminder_1h',
        eventId: e._id,
        message: `Reminder: ${e.title} starts in 1 hour at ${formattedTime}`,
        read: false,
        metadata: { eventStart: e.startAt }
      }));
      if (notes.length) {
        const ins = await Notification.insertMany(notes);
        total += ins.length;
        console.log(`sendEventReminders: sent ${ins.length} 1h reminders for event ${e._id}`);
      }
    }

    if (total === 0) console.log('sendEventReminders: no reminders to send this run');
    return total;
  } catch (err) {
    console.error('sendEventReminders error', err);
    return 0;
  }
}
