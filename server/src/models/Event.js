import mongoose from 'mongoose';

const VendorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  contact: { type: String }
}, { _id: false });

const EventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  location: { type: String },
  startAt: { type: Date, required: true },
  endAt: { type: Date },
  registrationDeadline: { type: Date },
  // Conference-specific fields
  fullAgenda: { type: String },
  website: { type: String },
  requiredBudget: { type: Number },
  fundingSource: { type: String, enum: ['external','GUC'] },
  extraResources: { type: [String] },
  type: { type: String, enum: ['bazaar','trip','workshop','conference','booth','other'], default: 'other' },
  vendors: [VendorSchema],
  // Track registered attendees
  attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdAt: { type: Date, default: () => new Date() },
  // Registration fields
  capacity: { type: Number, min: 0 },
  registrationEnabled: { type: Boolean, default: true },
  // Role-based access control - restrict event visibility/registration to specific roles
  allowedRoles: [{ 
    type: String, 
    enum: ['student', 'staff', 'ta', 'professor', 'vendor', 'event_office'],
    trim: true 
  }],
  // If empty array or null, event is open to all roles
  // Trip-specific field
  price: { type: Number, min: 0 },
  // workshop-specific field
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User'},
  professors: [{ type: String, trim: true }],
  facultyResponsible: { type: String, trim: true },
  pendingApproval: { type: String, enum: ["Accepted", "Rejected","Pending"], default: "Pending" },
  rejectionReason: { type: String },
  editFeedback: { type: String },
  adminFeedback: { type: String }, // General feedback from admin/event office
  requestedEdits: { type: String }, // Specific edits requested
  needsRevision: { type: Boolean, default: false },
  isArchived: { type: Boolean, default: false }, // Archive past events
  archivedAt: { type: Date }, // When the event was archived
  archivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Who archived it
    // event ratings
  ratings: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    createdAt: { type: Date, default: Date.now }
  }],
  averageRating: { type: Number, default: 0, min: 0, max: 5 },
  comments: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, trim: true, maxlength: 500 },
    createdAt: { type: Date, default: Date.now }
  }]
});

export const Event = mongoose.model('Event', EventSchema);
