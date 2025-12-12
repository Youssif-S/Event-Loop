import mongoose from 'mongoose';

const EventRegistrationSchema = new mongoose.Schema({
  eventId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Event',
    required: true 
  },
  name: { 
    type: String, 
    required: true,
    trim: true
  },
  email: { 
    type: String, 
    required: true,
    lowercase: true,
    trim: true
  },
  universityId: { 
    type: String, 
    // Required for regular users; optional for event_office/admin
    required: function() {
      return ['student', 'staff', 'ta', 'professor'].includes(this.role);
    },
    default: '',
    trim: true
  },
  role: { 
    type: String, 
    enum: ['student', 'staff', 'ta', 'professor', 'event_office', 'admin'],
    required: true 
  },
  registeredAt: { 
    type: Date, 
    default: () => new Date() 
  },
  status: {
    type: String,
    enum: ['confirmed', 'cancelled', 'waitlisted', 'removed_insufficient_balance'],
    default: 'confirmed'
  },
  // Waitlist fields
  waitlistedAt: {
    type: Date,
    default: null
  },
  promotedFromWaitlistAt: {
    type: Date,
    default: null
  },
  // Transfer fields (for resale)
  transferredAt: {
    type: Date,
    default: null
  },
  transferredFrom: {
    type: String, // email of original owner
    default: null
  }
});

// Index for confirmed registrations (unique per event)
EventRegistrationSchema.index(
  { eventId: 1, email: 1 },
  { 
    unique: true, 
    partialFilterExpression: { status: 'confirmed' },
    name: 'unique_active_email_registration'
  }
);

EventRegistrationSchema.index(
  { eventId: 1, universityId: 1 },
  { 
    unique: true, 
    partialFilterExpression: { status: 'confirmed' },
    name: 'unique_active_uni_id_registration'
  }
);

// Index for waitlist ordering (FIFO - first in, first out)
EventRegistrationSchema.index(
  { eventId: 1, status: 1, waitlistedAt: 1 },
  { name: 'waitlist_order' }
);

export const EventRegistration = mongoose.model('EventRegistration', EventRegistrationSchema);
