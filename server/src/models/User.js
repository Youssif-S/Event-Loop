import mongoose from 'mongoose';
import bcrypt from 'bcryptjs'; // add

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      minlength: 1,
      maxlength: 60,
      trim: true,
      // require name for people roles (students and academic staff), but not for admin/event office/vendor
      required: function () { return ['student','staff','ta','professor'].includes(this.role); }
    },
    lastName: {
      type: String,
      minlength: 1,
      maxlength: 60,
      trim: true,
      required: function () { return ['student','staff','ta','professor'].includes(this.role); }
    },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    uniId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      required: function () { return this.role === 'student'; }
    },
    companyName: {
      type: String,
      trim: true,
      required: function () { return this.role === 'vendor'; }
    },
    // Vendor-specific fields for document uploads
    taxCard: {
      filename: String,
      contentType: String,
      data: Buffer,
      uploadedAt: Date
    },
    logo: {
      filename: String,
      contentType: String,
      data: Buffer,
      uploadedAt: Date
    },
    role: { type: String, enum: ['student', 'admin', 'vendor', 'staff', 'ta', 'professor', 'event_office'], default: 'student' },
    isVerified: { type: Boolean, default: false },
    isBlocked: { type: Boolean, default: false },
    verificationToken: { type: String },
    verificationTokenExpires: { type: Date },
    favorites: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event'
    }],
    wallet: {
      balance: {
        type: Number,
        default: 0,
        min: 0
      },
      transactions: [{
        type: {
          type: String,
          enum: ['topup', 'refund', 'deduction', 'credit'],
          required: true
        },
        amount: {
          type: Number,
          required: true
        },
        description: String,
        eventId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Event'
        },
        createdAt: {
          type: Date,
          default: Date.now
        }
      }]
    },
    createdAt: { type: Date, default: () => new Date() }
  },
  { timestamps: true }
);

userSchema.methods.comparePassword = async function (password) {
  if (!this.passwordHash) return false;
  try {
    return await bcrypt.compare(password, this.passwordHash);
  } catch (err) {
    return false;
  }
};

export const User = mongoose.model('User', userSchema);
