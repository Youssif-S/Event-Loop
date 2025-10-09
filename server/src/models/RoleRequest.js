import mongoose from 'mongoose';

const roleRequestSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    requestedRole: { type: String, required: true },
    status: { type: String, enum: ['pending', 'denied', 'email_sent', 'completed'], default: 'pending' },
    token: { type: String },
    expiresAt: { type: Date }
  },
  { timestamps: true }
);

export const RoleRequest = mongoose.model('RoleRequest', roleRequestSchema);
