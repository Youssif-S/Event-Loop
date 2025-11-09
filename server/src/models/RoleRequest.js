import mongoose from 'mongoose';

const roleRequestSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    requestedRole: { type: String, required: true },
    status: { type: String, enum: ['pending', 'denied', 'email_sent', 'completed'], default: 'pending' },
    // role chosen by admin when sending verification (may differ from originally requestedRole)
    assignedRole: { type: String },
    token: { type: String },
    expiresAt: { type: Date }
  },
  { timestamps: true }
);

export const RoleRequest = mongoose.model('RoleRequest', roleRequestSchema);
