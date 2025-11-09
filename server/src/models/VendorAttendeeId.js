import mongoose from 'mongoose';

const vendorAttendeeIdSchema = new mongoose.Schema({
  vendorId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    required: true,
    index: true 
  },
  applicationId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    index: true
  },
  applicationType: {
    type: String,
    enum: ['bazaar', 'platform'],
    required: true
  },
  eventId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Event'
  },
  individualName: { 
    type: String, 
    required: true,
    trim: true 
  },
  idType: { 
    type: String, 
    required: true,
    enum: ['National ID', 'Passport', 'Driver\'s License']
  },
  idNumber: { 
    type: String, 
    required: true,
    trim: true 
  },
  documentPath: { 
    type: String, 
    required: true 
  },
  documentOriginalName: { 
    type: String 
  },
  documentMimeType: {
    type: String
  },
  uploadedAt: { 
    type: Date, 
    default: Date.now 
  }
}, { timestamps: true });

vendorAttendeeIdSchema.index({ vendorId: 1, applicationId: 1 });
vendorAttendeeIdSchema.index({ applicationId: 1, applicationType: 1 });

const VendorAttendeeId = mongoose.model('VendorAttendeeId', vendorAttendeeIdSchema);
export default VendorAttendeeId;
