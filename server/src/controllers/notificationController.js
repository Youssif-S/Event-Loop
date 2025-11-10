import { Notification } from '../models/Notification.js';

// GET /api/notifications - Get all notifications for the current user
export async function getNotifications(req, res, next) {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { unreadOnly } = req.query;
    const filter = { userId: req.user.id };
    
    if (unreadOnly === 'true') {
      filter.read = false;
    }

    const notifications = await Notification
      .find(filter)
      .populate('relatedEvent', 'title type')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const unreadCount = await Notification.countDocuments({ 
      userId: req.user.id, 
      read: false 
    });

    res.json({ 
      notifications, 
      unreadCount 
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/notifications/:id/read - Mark a notification as read
export async function markAsRead(req, res, next) {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { id } = req.params;
    
    const notification = await Notification.findOneAndUpdate(
      { _id: id, userId: req.user.id },
      { read: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json({ notification });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/notifications/mark-all-read - Mark all notifications as read
export async function markAllAsRead(req, res, next) {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    await Notification.updateMany(
      { userId: req.user.id, read: false },
      { read: true }
    );

    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
}

// Helper function to create a notification (used by other controllers)
export async function createNotification({ userId, type, title, message, relatedEvent }) {
  try {
    const notification = await Notification.create({
      userId,
      type,
      title,
      message,
      relatedEvent
    });
    return notification;
  } catch (err) {
    console.error('Error creating notification:', err);
    return null;
  }
}
