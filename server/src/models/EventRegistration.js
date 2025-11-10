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
    required: true,
    trim: true
  },
  role: { 
    type: String, 
    enum: ['student', 'staff', 'ta', 'professor'],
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
    name: 'unique_active_email_registration' // Optional: giving it a new name helps avoid conflicts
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

export const EventRegistration = mongoose.model('EventRegistration', EventRegistrationSchema);
