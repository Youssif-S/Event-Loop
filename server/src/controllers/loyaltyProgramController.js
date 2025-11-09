import LoyaltyProgramApplication from '../models/LoyaltyProgramApplication.js';
import { User } from '../models/User.js';

// @desc    Submit a loyalty program application
// @route   POST /api/loyalty-program/applications
// @access  Vendor
export const submitApplication = async (req, res) => {
  try {
    const { discountRate, promoCode, termsAndConditions } = req.body;

    // Validate required fields
    if (!discountRate || !promoCode || !termsAndConditions) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    // Validate discount rate
    if (discountRate <= 0 || discountRate > 100) {
      return res.status(400).json({ message: 'Discount rate must be between 0 and 100' });
    }

    // Get vendor details - req.user comes from JWT token payload
    console.log('[LoyaltyProgram] req.user:', req.user);
    const userId = req.user._id || req.user.id || req.user.userId;
    const userRole = req.user.role;
    
    console.log('[LoyaltyProgram] userId:', userId, 'userRole:', userRole);
    
    const vendor = await User.findById(userId);
    console.log('[LoyaltyProgram] Found vendor:', vendor ? { id: vendor._id, role: vendor.role, username: vendor.username } : null);
    
    if (!vendor) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    if (vendor.role !== 'vendor') {
      return res.status(403).json({ 
        message: `Only vendors can submit loyalty program applications. Your role: ${vendor.role}` 
      });
    }

    // Check if vendor already has a pending application
    const existingPending = await LoyaltyProgramApplication.findOne({
      vendor: userId,
      status: 'pending'
    });

    if (existingPending) {
      return res.status(400).json({ 
        message: 'You already have a pending loyalty program application. Please wait for it to be reviewed.' 
      });
    }

    // Create application
    const application = await LoyaltyProgramApplication.create({
      vendor: userId,
      companyName: vendor.companyName || vendor.username,
      discountRate,
      promoCode: promoCode.trim(),
      termsAndConditions: termsAndConditions.trim()
    });

    res.status(201).json({
      message: 'Loyalty program application submitted successfully',
      application
    });
  } catch (error) {
    console.error('Error submitting loyalty program application:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all loyalty program applications (for admin/events office)
// @route   GET /api/loyalty-program/applications
// @access  Admin, Events Office
export const getAllApplications = async (req, res) => {
  try {
    const { status } = req.query;

    // Build query
    const query = {};
    if (status && ['pending', 'approved', 'rejected'].includes(status)) {
      query.status = status;
    }

    const applications = await LoyaltyProgramApplication.find(query)
      .populate('vendor', 'username email companyName')
      .populate('reviewedBy', 'username email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      applications,
      count: applications.length
    });
  } catch (error) {
    console.error('Error fetching loyalty program applications:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get vendor's own loyalty program applications
// @route   GET /api/loyalty-program/applications/my
// @access  Vendor
export const getMyApplications = async (req, res) => {
  try {
    const userId = req.user._id || req.user.id || req.user.userId;
    
    const applications = await LoyaltyProgramApplication.find({
      vendor: userId
    })
      .populate('reviewedBy', 'username email')
      .sort({ createdAt: -1 });

    res.status(200).json({
      applications,
      count: applications.length
    });
  } catch (error) {
    console.error('Error fetching my loyalty program applications:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Approve a loyalty program application
// @route   PUT /api/loyalty-program/applications/:id/approve
// @access  Admin, Events Office
export const approveApplication = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id || req.user.id || req.user.userId;

    const application = await LoyaltyProgramApplication.findById(id);
    
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (application.status !== 'pending') {
      return res.status(400).json({ 
        message: `Application has already been ${application.status}` 
      });
    }

    application.status = 'approved';
    application.reviewedBy = userId;
    application.reviewedAt = new Date();
    
    await application.save();

    // Populate for response
    await application.populate('vendor', 'username email companyName');
    await application.populate('reviewedBy', 'username email');

    res.status(200).json({
      message: 'Loyalty program application approved successfully',
      application
    });
  } catch (error) {
    console.error('Error approving loyalty program application:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Reject a loyalty program application
// @route   PUT /api/loyalty-program/applications/:id/reject
// @access  Admin, Events Office
export const rejectApplication = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const userId = req.user._id || req.user.id || req.user.userId;

    const application = await LoyaltyProgramApplication.findById(id);
    
    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    if (application.status !== 'pending') {
      return res.status(400).json({ 
        message: `Application has already been ${application.status}` 
      });
    }

    application.status = 'rejected';
    application.reviewedBy = userId;
    application.reviewedAt = new Date();
    application.rejectionReason = reason || 'No reason provided';
    
    await application.save();

    // Populate for response
    await application.populate('vendor', 'username email companyName');
    await application.populate('reviewedBy', 'username email');

    res.status(200).json({
      message: 'Loyalty program application rejected',
      application
    });
  } catch (error) {
    console.error('Error rejecting loyalty program application:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get approved loyalty programs (for students to view)
// @route   GET /api/loyalty-program/approved
// @access  Public
export const getApprovedPrograms = async (req, res) => {
  try {
    const programs = await LoyaltyProgramApplication.find({
      status: 'approved'
    })
      .populate('vendor', 'username companyName email')
      .sort({ createdAt: -1 })
      .select('-reviewedBy -reviewedAt');

    res.status(200).json({
      programs,
      count: programs.length
    });
  } catch (error) {
    console.error('Error fetching approved loyalty programs:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};
