import mongoose from 'mongoose';

const VoteSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  optionIndex: {
    type: Number,
    required: true,
    min: 0,
    max: 4
  },
  votedAt: {
    type: Date,
    default: Date.now
  }
}, { _id: false });

const PollOptionSchema = new mongoose.Schema({
  vendorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  vendorName: {
    type: String,
    required: true,
    trim: true
  },
  vendorLogo: {
    type: String // Optional: URL or path to vendor logo
  },
  description: {
    type: String,
    trim: true,
    maxlength: 200
  },
  voteCount: {
    type: Number,
    default: 0,
    min: 0
  }
}, { _id: false });

const vendorPollSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    minlength: 5,
    maxlength: 200
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  options: {
    type: [PollOptionSchema],
    validate: {
      validator: function(options) {
        return options.length >= 2 && options.length <= 5;
      },
      message: 'Poll must have between 2 and 5 options'
    },
    required: true
  },
  votes: {
    type: [VoteSchema],
    default: []
  },
  endDate: {
    type: Date,
    required: true,
    validate: {
      validator: function(date) {
        // Only validate on creation, not on updates
        if (this.isNew) {
          return date > new Date();
        }
        return true;
      },
      message: 'End date must be in the future'
    }
  },
  status: {
    type: String,
    enum: ['active', 'closed', 'cancelled'],
    default: 'active'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  closedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  closedAt: {
    type: Date
  }
}, { 
  timestamps: true 
});

// Index for efficient queries
vendorPollSchema.index({ status: 1, endDate: 1 });
vendorPollSchema.index({ 'votes.userId': 1 });
vendorPollSchema.index({ createdBy: 1 });

// Virtual for total votes
vendorPollSchema.virtual('totalVotes').get(function() {
  return this.votes.length;
});

// Method to check if a user has voted
vendorPollSchema.methods.hasUserVoted = function(userId) {
  return this.votes.some(vote => vote.userId.toString() === userId.toString());
};

// Method to get user's vote
vendorPollSchema.methods.getUserVote = function(userId) {
  const vote = this.votes.find(v => v.userId.toString() === userId.toString());
  return vote ? vote.optionIndex : null;
};

// Method to check if poll is still active
vendorPollSchema.methods.isActive = function() {
  return this.status === 'active' && new Date() < this.endDate;
};

// Ensure virtuals are included in JSON
vendorPollSchema.set('toJSON', { virtuals: true });
vendorPollSchema.set('toObject', { virtuals: true });

export const VendorPoll = mongoose.model('VendorPoll', vendorPollSchema);
