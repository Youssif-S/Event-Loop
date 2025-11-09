import mongoose from 'mongoose';

const ReservationSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    studentName: { type: String, required: true },     // Full name of student
    studentUniId: { type: String, required: true },    // University ID
    date: { type: String, required: true },      // 'YYYY-MM-DD'
    startAt: { type: String, required: true },   // 'HH:mm' (24h)
    endAt: { type: String, required: true },     // 'HH:mm' (24h), must be > startAt
    reservedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const CourtSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true },
    type: { type: String, required: true }, // Basketball | Tennis | Football
    operatingHours: {
      open: { type: String, required: true },   // '09:00'
      close: { type: String, required: true },  // '22:00'
    },
    reservations: { type: [ReservationSchema], required: true, default: [] },
  },
  { timestamps: true }
);

// For faster overlap lookups on a given date
CourtSchema.index({ 'reservations.date': 1, 'reservations.startAt': 1, 'reservations.endAt': 1 });

export const Court = mongoose.model('Court', CourtSchema);
