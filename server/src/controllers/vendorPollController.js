import Joi from 'joi';
import { VendorPoll } from '../models/VendorPoll.js';
import { User } from '../models/User.js';

// Validation schemas
const createPollSchema = Joi.object({
  title: Joi.string().trim().min(5).max(200).required(),
  description: Joi.string().trim().max(500).allow('', null),
  options: Joi.array()
    .items(
      Joi.object({
        vendorId: Joi.string().required(),
        description: Joi.string().trim().max(200).allow('', null)
      })
    )
    .min(2)
    .max(5)
    .required()
    .messages({
      'array.min': 'Poll must have at least 2 options',
      'array.max': 'Poll can have at most 5 options'
    }),
  endDate: Joi.date().iso().greater('now').required().messages({
    'date.greater': 'End date must be in the future'
  })
});

const voteSchema = Joi.object({
  optionIndex: Joi.number().integer().min(0).max(4).required()
});

// Create a new poll (Events Office / Admin only)
export async function createPoll(req, res, next) {
  try {
    const { value, error } = createPollSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ message: error.message });
    }

    // Validate that all vendorIds exist and are vendors
    const vendorIds = value.options.map(opt => opt.vendorId);
    const vendors = await User.find({ 
      _id: { $in: vendorIds }, 
      role: 'vendor' 
    }).lean();

    if (vendors.length !== vendorIds.length) {
      return res.status(400).json({ 
        message: 'One or more vendor IDs are invalid or not vendors' 
      });
    }

    // Check for duplicate vendors
    const uniqueVendorIds = new Set(vendorIds);
    if (uniqueVendorIds.size !== vendorIds.length) {
      return res.status(400).json({ 
        message: 'Duplicate vendors are not allowed in the same poll' 
      });
    }

    // Build options with vendor names
    const vendorMap = new Map(vendors.map(v => [v._id.toString(), v]));
    const options = value.options.map(opt => {
      const vendor = vendorMap.get(opt.vendorId);
      return {
        vendorId: opt.vendorId,
        vendorName: vendor.companyName || vendor.firstName || vendor.email,
        description: opt.description || '',
        voteCount: 0
      };
    });

    const poll = await VendorPoll.create({
      title: value.title,
      description: value.description || '',
      options,
      endDate: value.endDate,
      createdBy: req.user.id,
      status: 'active'
    });

    await poll.populate('createdBy', 'email firstName lastName');

    return res.status(201).json({
      message: 'Poll created successfully',
      poll
    });
  } catch (err) {
    next(err);
  }
}

// Get all active polls
export async function getActivePolls(req, res, next) {
  try {
    const userId = req.user.id;
    const now = new Date();
    
    // Auto-close expired polls
    await VendorPoll.updateMany(
      { status: 'active', endDate: { $lte: now } },
      { $set: { status: 'closed', closedAt: now } }
    );

    const { status } = req.query;
    const filter = {};
    
    if (status === 'active') {
      filter.status = 'active';
      filter.endDate = { $gt: now };
    } else if (status === 'closed') {
      filter.status = { $in: ['closed'] };
    } else if (status === 'all') {
      filter.status = { $in: ['active', 'closed'] };
    } else {
      // Default: show active polls
      filter.status = 'active';
      filter.endDate = { $gt: now };
    }

    const polls = await VendorPoll.find(filter)
      .sort({ endDate: 1 })
      .populate('createdBy', 'email firstName lastName')
      .lean();

    // Add hasVoted and userVote for each poll
    const pollsWithVoteInfo = polls.map(poll => {
      const userVote = poll.votes.find(v => v.userId.toString() === userId);
      const hasVoted = !!userVote;
      
      // Calculate total votes
      const totalVotes = poll.votes.length;
      
      // Only include results if user has voted or poll is closed
      let options = poll.options.map((opt, index) => ({
        vendorId: opt.vendorId,
        vendorName: opt.vendorName,
        description: opt.description,
        ...(hasVoted || poll.status === 'closed' ? {
          voteCount: opt.voteCount,
          percentage: totalVotes > 0 ? Math.round((opt.voteCount / totalVotes) * 100) : 0
        } : {})
      }));

      return {
        _id: poll._id,
        title: poll.title,
        description: poll.description,
        options,
        endDate: poll.endDate,
        status: poll.status,
        totalVotes: hasVoted || poll.status === 'closed' ? totalVotes : undefined,
        hasVoted,
        userVote: hasVoted ? userVote.optionIndex : null,
        createdBy: poll.createdBy,
        createdAt: poll.createdAt
      };
    });

    return res.json(pollsWithVoteInfo);
  } catch (err) {
    next(err);
  }
}

// Get a single poll by ID
export async function getPollById(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const now = new Date();

    const poll = await VendorPoll.findById(id)
      .populate('createdBy', 'email firstName lastName')
      .populate('options.vendorId', 'email companyName logo');

    if (!poll) {
      return res.status(404).json({ message: 'Poll not found' });
    }

    // Auto-close if expired
    if (poll.status === 'active' && poll.endDate <= now) {
      poll.status = 'closed';
      poll.closedAt = now;
      await poll.save();
    }

    const userVote = poll.votes.find(v => v.userId.toString() === userId);
    const hasVoted = !!userVote;
    const totalVotes = poll.votes.length;

    // Build response
    const options = poll.options.map((opt, index) => ({
      vendorId: opt.vendorId,
      vendorName: opt.vendorName,
      description: opt.description,
      ...(hasVoted || poll.status === 'closed' ? {
        voteCount: opt.voteCount,
        percentage: totalVotes > 0 ? Math.round((opt.voteCount / totalVotes) * 100) : 0
      } : {})
    }));

    return res.json({
      _id: poll._id,
      title: poll.title,
      description: poll.description,
      options,
      endDate: poll.endDate,
      status: poll.status,
      totalVotes: hasVoted || poll.status === 'closed' ? totalVotes : undefined,
      hasVoted,
      userVote: hasVoted ? userVote.optionIndex : null,
      createdBy: poll.createdBy,
      createdAt: poll.createdAt,
      updatedAt: poll.updatedAt
    });
  } catch (err) {
    next(err);
  }
}

// Submit or change a vote
export async function submitVote(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const { value, error } = voteSchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({ message: error.message });
    }

    const { optionIndex } = value;

    const poll = await VendorPoll.findById(id);
    if (!poll) {
      return res.status(404).json({ message: 'Poll not found' });
    }

    // Check if poll is still active
    if (poll.status !== 'active') {
      return res.status(400).json({ message: 'This poll is no longer active' });
    }

    if (new Date() >= poll.endDate) {
      poll.status = 'closed';
      poll.closedAt = new Date();
      await poll.save();
      return res.status(400).json({ message: 'This poll has ended' });
    }

    // Validate option index
    if (optionIndex < 0 || optionIndex >= poll.options.length) {
      return res.status(400).json({ message: 'Invalid option selected' });
    }

    // Check if user has already voted
    const existingVoteIndex = poll.votes.findIndex(
      v => v.userId.toString() === userId
    );

    if (existingVoteIndex !== -1) {
      // User is changing their vote
      const oldOptionIndex = poll.votes[existingVoteIndex].optionIndex;
      
      if (oldOptionIndex === optionIndex) {
        return res.status(400).json({ message: 'You have already voted for this option' });
      }

      // Decrement old option vote count
      poll.options[oldOptionIndex].voteCount = Math.max(0, poll.options[oldOptionIndex].voteCount - 1);
      
      // Update vote
      poll.votes[existingVoteIndex].optionIndex = optionIndex;
      poll.votes[existingVoteIndex].votedAt = new Date();
      
      // Increment new option vote count
      poll.options[optionIndex].voteCount += 1;
    } else {
      // New vote
      poll.votes.push({
        userId,
        optionIndex,
        votedAt: new Date()
      });
      poll.options[optionIndex].voteCount += 1;
    }

    await poll.save();

    // Return updated poll with results
    const totalVotes = poll.votes.length;
    const options = poll.options.map((opt, idx) => ({
      vendorId: opt.vendorId,
      vendorName: opt.vendorName,
      description: opt.description,
      voteCount: opt.voteCount,
      percentage: totalVotes > 0 ? Math.round((opt.voteCount / totalVotes) * 100) : 0
    }));

    return res.json({
      message: existingVoteIndex !== -1 ? 'Vote changed successfully' : 'Vote submitted successfully',
      poll: {
        _id: poll._id,
        title: poll.title,
        description: poll.description,
        options,
        endDate: poll.endDate,
        status: poll.status,
        totalVotes,
        hasVoted: true,
        userVote: optionIndex
      }
    });
  } catch (err) {
    next(err);
  }
}

// Close a poll manually (Events Office / Admin)
export async function closePoll(req, res, next) {
  try {
    const { id } = req.params;

    const poll = await VendorPoll.findById(id);
    if (!poll) {
      return res.status(404).json({ message: 'Poll not found' });
    }

    if (poll.status !== 'active') {
      return res.status(400).json({ message: 'Poll is already closed or cancelled' });
    }

    poll.status = 'closed';
    poll.closedAt = new Date();
    poll.closedBy = req.user.id;
    await poll.save();

    return res.json({ 
      message: 'Poll closed successfully',
      poll 
    });
  } catch (err) {
    next(err);
  }
}

// Delete/cancel a poll (Events Office / Admin)
export async function deletePoll(req, res, next) {
  try {
    const { id } = req.params;

    const poll = await VendorPoll.findById(id);
    if (!poll) {
      return res.status(404).json({ message: 'Poll not found' });
    }

    // If poll has votes, mark as cancelled instead of deleting
    if (poll.votes.length > 0) {
      poll.status = 'cancelled';
      poll.closedAt = new Date();
      poll.closedBy = req.user.id;
      await poll.save();
      return res.json({ message: 'Poll cancelled successfully (preserved due to existing votes)' });
    }

    // No votes, safe to delete
    await poll.deleteOne();
    return res.json({ message: 'Poll deleted successfully' });
  } catch (err) {
    next(err);
  }
}

// Get all polls for management (Events Office / Admin)
export async function getAllPolls(req, res, next) {
  try {
    const { status } = req.query;
    const filter = {};
    
    if (status && status !== 'all') {
      filter.status = status;
    }

    const polls = await VendorPoll.find(filter)
      .sort({ createdAt: -1 })
      .populate('createdBy', 'email firstName lastName')
      .populate('closedBy', 'email firstName lastName')
      .lean();

    // Include full vote counts for admins
    const pollsWithStats = polls.map(poll => ({
      ...poll,
      totalVotes: poll.votes.length,
      options: poll.options.map(opt => ({
        ...opt,
        percentage: poll.votes.length > 0 
          ? Math.round((opt.voteCount / poll.votes.length) * 100) 
          : 0
      }))
    }));

    return res.json(pollsWithStats);
  } catch (err) {
    next(err);
  }
}

// Get vendors for poll creation dropdown
export async function getVendorsForPoll(req, res, next) {
  try {
    const vendors = await User.find({ 
      role: 'vendor',
      isVerified: true,
      isBlocked: { $ne: true }
    })
    .select('_id email companyName firstName lastName')
    .sort({ companyName: 1 })
    .lean();

    const vendorList = vendors.map(v => ({
      _id: v._id,
      name: v.companyName || `${v.firstName || ''} ${v.lastName || ''}`.trim() || v.email,
      email: v.email
    }));

    return res.json(vendorList);
  } catch (err) {
    next(err);
  }
}
