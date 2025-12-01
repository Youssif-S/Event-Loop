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
    enum: ['confirmed', 'cancelled'],
    default: 'confirmed'
  }
});

EventRegistrationSchema.index(
  { eventId: 1, email: 1 },
  { 
    unique: true, 
    partialFilterExpression: { status: 'confirmed' },
    name: 'unique_active_email_registration'  }
);

EventRegistrationSchema.index(
  { eventId: 1, universityId: 1 },
  { 
    unique: true, 
    partialFilterExpression: { status: 'confirmed' },
    name: 'unique_active_uni_id_registration'
  }
);

export const EventRegistration = mongoose.model('EventRegistration', EventRegistrationSchema);
