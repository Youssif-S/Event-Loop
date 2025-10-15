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

// Compound index to ensure unique registration per event per email
EventRegistrationSchema.index({ eventId: 1, email: 1 }, { unique: true });

// Compound index to ensure unique registration per event per universityId
EventRegistrationSchema.index({ eventId: 1, universityId: 1 }, { unique: true });

export const EventRegistration = mongoose.model('EventRegistration', EventRegistrationSchema);
