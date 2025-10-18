import mongoose from 'mongoose';

const { Schema } = mongoose;

const GymSessionSchema = new Schema(
  {
    name: { type: String, required: true },      // e.g., 'Yoga', 'Zumba'
    type: { type: String, required: true },      // e.g., 'Aerobics', 'Strength'
    date: { type: Date, required: true },        // specific date of the session
    startTime: { type: String, required: true }, // 'HH:mm'
    endTime: { type: String, required: true },   // 'HH:mm'
    durationMinutes: { type: Number, required: true, min: 15 },
    maxParticipants: { type: Number, required: true, min: 1 },
    bookings: [{ type: Schema.Types.ObjectId, ref: 'User', default: [] }]
  },
  { timestamps: true }
);

// Ensure one session per start time per date
GymSessionSchema.index({ date: 1, startTime: 1 }, { unique: true });

export const GymSession = mongoose.model('GymSession', GymSessionSchema);
