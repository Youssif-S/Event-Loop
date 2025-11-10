import mongoose from 'mongoose';

const NotificationSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true 
  },
  type: { 
    type: String, 
    enum: ['workshop_accepted', 'workshop_rejected', 'workshop_pending', 'general'],
    required: true 
  },
  title: { 
    type: String, 
    required: true 
  },
  message: { 
    type: String, 
    required: true 
  },
  relatedEvent: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Event' 
  },
  read: { 
    type: Boolean, 
    default: false,
    index: true 
  },
  createdAt: { 
    type: Date, 
    default: () => new Date(),
    index: true 
  }
});

// Index for efficient queries: get all unread notifications for a user
NotificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', NotificationSchema);
