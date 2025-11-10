import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import Joi from 'joi';
import { User } from '../models/User.js';
import { BlacklistedToken } from '../models/BlacklistedToken.js';
import { RoleRequest } from '../models/RoleRequest.js';
import crypto from 'crypto';
import { sendStudentVerificationEmail, sendRoleVerificationEmail } from '../services/emailService.js';

const registerSchema = Joi.object({
  firstName: Joi.string().min(1).max(60).required(),
  lastName: Joi.string().min(1).max(60).required(),
  email: Joi.string()
    .pattern(/^[a-zA-Z0-9._%+-]+@([a-zA-Z0-9-]+\.)*guc\.edu\.eg$/i)
    .required()
    .messages({ 
      'string.pattern.base': 'Email must be a valid email ending with guc.edu.eg (e.g., name@guc.edu.eg, name@student.guc.edu.eg)' 
    }),
  password: Joi.string().min(6).required(),
  uniId: Joi.string().min(3).required(),
  role: Joi.string().valid('student','staff','ta','professor').default('student')
});

const vendorRegisterSchema = Joi.object({
  email: Joi.string()
    .email()
    .required(),
  password: Joi.string().min(6).required(),
  companyName: Joi.string().min(1).max(100).required()
});

export async function register(req, res, next) {
  try {
    const { value, error } = registerSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    // normalize email to lowercase to make lookups and storage consistent
    value.email = value.email.toLowerCase();

    const existing = await User.findOne({ email: value.email });
    if (existing) return res.status(409).json({ message: 'Email already used' });

    const passwordHash = await bcrypt.hash(value.password, 10);
    
    // Determine the role - use requested role directly
    const requestedRole = value.role || 'student';
    const isStudent = requestedRole === 'student';

    // Generate verification token for students
    const verificationToken = isStudent ? crypto.randomBytes(32).toString('hex') : null;
    const verificationTokenExpires = isStudent ? new Date(Date.now() + 24 * 60 * 60 * 1000) : null; // 24 hours

    // Create user with their requested role
    const user = await User.create({
      firstName: value.firstName,
      lastName: value.lastName,
      email: value.email,
      uniId: value.uniId,
      role: requestedRole, // Assign requested role immediately
      passwordHash,
      // Students start unverified, need to verify email
      isVerified: false,
      verificationToken,
      verificationTokenExpires
    });
    
    // Send verification email to students
    if (isStudent) {
      try {
        const verificationLink = `${process.env.API_URL || 'http://localhost:4000'}/api/auth/verify-email?token=${verificationToken}`;
        await sendStudentVerificationEmail(user.email, `${user.firstName} ${user.lastName}`, verificationLink);
        console.log('✅ Verification email sent to student:', user.email);
      } catch (emailError) {
        console.error('❌ Failed to send verification email:', emailError);
        // Don't fail registration if email fails, but log the error
      }
    }
    
    // If requesting staff/TA/professor role, create a role request for admin verification
    if (!isStudent) {
      await RoleRequest.create({ 
        userId: user._id, 
        requestedRole: requestedRole, 
        status: 'pending' 
      });
    }
    
    const token = signToken(user);
    res.status(201).json({ 
      token, 
      user: publicUser(user),
      message: isStudent ? 'Registration successful! Please check your email to verify your account.' : 'Registration successful! Your role request is pending admin approval.'
    });
  } catch (err) { next(err); }
}

export async function registerVendor(req, res, next) {
  try {
    // Handle both JSON and FormData (from frontend file uploads)
    const bodyData = req.body;
    
    // Validate the data
    const { value, error } = vendorRegisterSchema.validate(bodyData);
    if (error) return res.status(400).json({ message: error.message });

    value.email = value.email.toLowerCase();

    const existing = await User.findOne({ email: value.email });
    if (existing) return res.status(409).json({ message: 'Email already used' });

    const passwordHash = await bcrypt.hash(value.password, 10);
    
    const userData = {
      email: value.email,
      passwordHash,
      companyName: value.companyName,
      role: 'vendor'
    };

    // Handle file uploads if present
    if (req.files) {
      if (req.files.taxCard && req.files.taxCard[0]) {
        const taxCardFile = req.files.taxCard[0];
        userData.taxCard = {
          filename: taxCardFile.originalname,
          contentType: taxCardFile.mimetype,
          data: taxCardFile.buffer,
          uploadedAt: new Date()
        };
      }
      if (req.files.logo && req.files.logo[0]) {
        const logoFile = req.files.logo[0];
        userData.logo = {
          filename: logoFile.originalname,
          contentType: logoFile.mimetype,
          data: logoFile.buffer,
          uploadedAt: new Date()
        };
      }
    }

    const user = await User.create(userData);
    const token = signToken(user);
    res.status(201).json({ token, user: publicUser(user) });
  } catch (err) { next(err); }
}

const loginSchema = Joi.object({
  email: Joi.string()
    .email()
    .required()
    .messages({ 
      'string.email': 'Email must be a valid email address' 
    }),
  password: Joi.string().required()
});

export async function login(req, res, next) {
  try {
    const { value, error } = loginSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });
    
    value.email = value.email.toLowerCase();
    const user = await User.findOne({ email: value.email });
    if (!user) return res.status(401).json({ message: 'Invalid email or password' });

    // Check if user is blocked
    if (user.isBlocked) {
      return res.status(403).json({ message: 'Your account has been blocked. Please contact support.' });
    }

    // Only allow verified users OR admins to login
    // Students must be verified, faculty must be verified, vendors must be verified
    if (!user.isVerified && user.role !== 'admin') {
      return res.status(403).json({ message: 'Account not verified. Please check your email for a verification link or wait for admin approval.' });
    }

    const passwordMatch = await bcrypt.compare(value.password, user.passwordHash);
    if (!passwordMatch) return res.status(401).json({ message: 'Invalid email or password' });

    const token = signToken(user);
    res.status(200).json({ token, user: publicUser(user) });
  } catch (err) {
    next(err);
  }
}

export async function me(req, res) {
  const user = await User.findById(req.user.id).lean();
  res.json({ user: user && publicUser(user) });
}

function signToken(user) {
  const payload = {
    id: user._id.toString(),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    uniId: user.uniId,
    companyName: user.companyName,
    role: user.role
  };
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}

function publicUser(u) {
  return {
    id: u._id?.toString() || u.id,
    firstName: u.firstName,
    lastName: u.lastName,
    email: u.email,
    uniId: u.uniId,
    companyName: u.companyName,
    role: u.role,
    isVerified: u.isVerified,
    isBlocked: u.isBlocked,
    createdAt: u.createdAt
  };
}

export async function logout(req, res, next) {
  try {
    const authHeader = req.headers.authorization || req.headers.Authorization || '';
    let token = null;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else if (req.body && req.body.token) {
      token = req.body.token;
    } else if (req.query && req.query.token) {
      token = req.query.token;
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) return res.status(400).json({ message: 'Missing token' });

    // decode token to get expiry
    let decoded;
    try {
      decoded = jwt.decode(token);
    } catch (err) {
      return res.status(400).json({ message: 'Invalid token' });
    }
    const exp = decoded?.exp;
    if (!exp) return res.status(400).json({ message: 'Invalid token payload' });

    const expiresAt = new Date(exp * 1000);
    await BlacklistedToken.create({ token, expiresAt });
    res.status(200).json({ message: 'Logged out' });
  } catch (err) { next(err); }
}

// --- Admin management ---
export async function listAdmins(req, res, next) {
  try {
    // list users with role admin or event_office
    const users = await User.find({ role: { $in: ['admin', 'event_office'] } }).lean();
    res.json({ users: users.map(publicUser) });
  } catch (err) { next(err); }
}

const createAdminSchema = Joi.object({
  firstName: Joi.string().min(1).max(60).optional(),
  lastName: Joi.string().min(1).max(60).optional(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  role: Joi.string().valid('admin','event_office').required()
});

export async function createAdmin(req, res, next) {
  try {
    const { value, error } = createAdminSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });
    value.email = value.email.toLowerCase();
    const existing = await User.findOne({ email: value.email });
    if (existing) return res.status(409).json({ message: 'Email already used' });
    const passwordHash = await bcrypt.hash(value.password, 10);
    const user = await User.create({
      firstName: value.firstName,
      lastName: value.lastName,
      email: value.email,
      passwordHash,
      role: value.role,
      isVerified: true // Admins are auto-verified
    });
    res.status(201).json({ user: publicUser(user) });
  } catch (err) { next(err); }
}

export async function deleteAdmin(req, res, next) {
  try {
    const id = req.params.id;
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!['admin','event_office'].includes(user.role)) return res.status(400).json({ message: 'Not an admin/event office user' });
    await user.deleteOne();
    res.json({ message: 'Deleted' });
  } catch (err) { next(err); }
}

// Role request admin endpoints
export async function listRoleRequests(req, res, next) {
  try {
    const requests = await RoleRequest.find().populate('userId').lean();
    // Filter out requests where user was deleted and map to response format
    const validRequests = requests
      .filter(r => r.userId) // Only include requests with valid users
      .map(r => ({ 
        id: r._id.toString(), 
        user: publicUser(r.userId), 
        requestedRole: r.requestedRole, 
        status: r.status 
      }));
    res.json({ requests: validRequests });
  } catch (err) { next(err); }
}

export async function denyRoleRequest(req, res, next) {
  try {
    const id = req.params.id;
    const reqDoc = await RoleRequest.findById(id);
    if (!reqDoc) return res.status(404).json({ message: 'Not found' });
    reqDoc.status = 'denied';
    await reqDoc.save();
    res.json({ message: 'Denied' });
  } catch (err) { next(err); }
}

const sendRoleVerificationSchema = Joi.object({
  role: Joi.string().valid('staff', 'ta', 'professor').required()
});

export async function sendRoleVerification(req, res, next) {
  try {
    const { value, error } = sendRoleVerificationSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    const id = req.params.id;
    const reqDoc = await RoleRequest.findById(id).populate('userId');
    if (!reqDoc) return res.status(404).json({ message: 'Not found' });
    if (reqDoc.status !== 'pending') return res.status(400).json({ message: 'Invalid status' });
    
    const token = crypto.randomBytes(24).toString('hex');
    reqDoc.token = token;
    reqDoc.expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24); // 24h
    reqDoc.status = 'email_sent';
    reqDoc.assignedRole = value.role;
    await reqDoc.save();

    const verificationLink = `${process.env.API_URL || 'http://localhost:4000'}/api/auth/verify-role?token=${token}`;
    const user = reqDoc.userId;

    // Send email using Gmail API
    try {
      await sendRoleVerificationEmail(
        user.email,
        `${user.firstName} ${user.lastName}`,
        verificationLink,
        value.role
      );
      
      res.json({
        message: 'Verification email sent successfully via Gmail API',
        recipient: {
          name: `${user.firstName} ${user.lastName}`,
          email: user.email
        }
      });
    } catch (emailError) {
      console.error('Failed to send email:', emailError);
      // Rollback status change if email fails
      reqDoc.status = 'pending';
      reqDoc.token = undefined;
      reqDoc.expiresAt = undefined;
      await reqDoc.save();
      
      return res.status(500).json({ 
        message: 'Failed to send verification email. Please try again.',
        error: emailError.message 
      });
    }
  } catch (err) { next(err); }
}

export async function resendRoleVerification(req, res, next) {
  try {
    const id = req.params.id;
    const reqDoc = await RoleRequest.findById(id).populate('userId');
    if (!reqDoc) return res.status(404).json({ message: 'Not found' });
    if (reqDoc.status !== 'email_sent') return res.status(400).json({ message: 'Can only resend for requests with status "email_sent"' });

    const token = crypto.randomBytes(24).toString('hex');
    reqDoc.token = token;
    reqDoc.expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24); // 24h
    await reqDoc.save();

    const verificationLink = `${process.env.API_URL || 'http://localhost:4000'}/api/auth/verify-role?token=${token}`;
    const user = reqDoc.userId;

    // Send email using Gmail API
    try {
      await sendRoleVerificationEmail(
        user.email,
        `${user.firstName} ${user.lastName}`,
        verificationLink,
        reqDoc.assignedRole
      );
      
      res.json({
        message: 'Verification email resent successfully via Gmail API',
        recipient: {
          name: `${user.firstName} ${user.lastName}`,
          email: user.email
        }
      });
    } catch (emailError) {
      console.error('Failed to resend email:', emailError);
      return res.status(500).json({ 
        message: 'Failed to resend verification email. Please try again.',
        error: emailError.message 
      });
    }
  } catch (err) { next(err); }
}

// Verify student email address
export async function verifyEmail(req, res, next) {
  try {
    const token = req.query.token || req.body.token;
    if (!token) return res.status(400).json({ message: 'Missing verification token' });

    const user = await User.findOne({ 
      verificationToken: token,
      verificationTokenExpires: { $gt: new Date() } // Check token hasn't expired
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired verification token' });
    }

    // Mark user as verified and clear verification token
    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;
    await user.save();

    console.log('✅ Student email verified:', user.email);

    // Redirect to login page
    res.redirect(`${process.env.CLIENT_ORIGIN || 'http://localhost:5173'}/login?verified=true`);
  } catch (err) {
    console.error('❌ Email verification error:', err);
    next(err);
  }
}

// public verification endpoint (can be web route)
export async function verifyRole(req, res, next) {
  try {
    const token = req.query.token || req.body.token;
    if (!token) return res.status(400).json({ message: 'Missing token' });
    const reqDoc = await RoleRequest.findOne({ token }).populate('userId');
    if (!reqDoc) return res.status(404).json({ message: 'Invalid token' });
    if (reqDoc.expiresAt && reqDoc.expiresAt < new Date()) return res.status(400).json({ message: 'Token expired' });
    
    // User already has their role assigned, just verify them
    const user = await User.findById(reqDoc.userId._id);
    user.isVerified = true; // Mark user as verified
    // If an assignedRole exists and differs from current user role, apply it.
    const finalRole = reqDoc.assignedRole || reqDoc.requestedRole;
    if (finalRole && user.role !== finalRole) {
      user.role = finalRole;
    }
    await user.save();

    reqDoc.status = 'completed';
    reqDoc.token = undefined; // Clear token after use
    reqDoc.expiresAt = undefined;
    await reqDoc.save();
    // Redirect to the login page on the client
    res.redirect(`${process.env.CLIENT_ORIGIN || 'http://localhost:5000'}/login`);
  } catch (err) { next(err); }
}

export async function deleteRoleRequest(req, res, next) {
  try {
    const id = req.params.id;
    const reqDoc = await RoleRequest.findById(id);
    if (!reqDoc) return res.status(404).json({ message: 'Not found' });
    // allow deleting only non-pending requests to avoid accidents
    if (reqDoc.status === 'pending') return res.status(400).json({ message: 'Cannot delete a pending request. Deny it first.' });
    await reqDoc.deleteOne();
    res.json({ message: 'Deleted' });
  } catch (err) { next(err); }
}

// --- User management (list all users with filters) ---
export async function listUsers(req, res, next) {
  try {
    const { role, status, search } = req.query;
    const filter = {};
    const andConditions = [];
    
    // Filter by role
    if (role) {
      filter.role = role;
    }
    
    // Filter by status (active/blocked)
    if (status === 'blocked') {
      filter.isBlocked = true;
    } else if (status === 'active') {
      andConditions.push({
        $or: [
          { isBlocked: false },
          { isBlocked: { $exists: false } }
        ]
      });
    }
    
    // Search by name or email
    if (search) {
      const searchRegex = new RegExp(search.trim(), 'i');
      const searchTerm = search.trim();
      
      andConditions.push({
        $or: [
          { firstName: searchRegex },
          { lastName: searchRegex },
          { email: searchRegex },
          { companyName: searchRegex },
          { uniId: searchRegex },
          // Search for full name (firstName + space + lastName)
          {
            $expr: {
              $regexMatch: {
                input: { $concat: [{ $ifNull: ['$firstName', ''] }, ' ', { $ifNull: ['$lastName', ''] }] },
                regex: searchTerm,
                options: 'i'
              }
            }
          }
        ]
      });
    }
    
    // Combine all conditions
    if (andConditions.length > 0) {
      filter.$and = andConditions;
    }
    
    const users = await User.find(filter)
      .select('-passwordHash')
      .sort({ createdAt: -1 })
      .lean();
    
    res.json({ users: users.map(publicUser) });
  } catch (err) { 
    next(err); 
  }
}

// Block a user
export async function blockUser(req, res, next) {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    // Prevent blocking admin accounts
    if (user.role === 'admin') {
      return res.status(400).json({ message: 'Cannot block admin accounts' });
    }
    
    if (user.isBlocked) {
      return res.status(400).json({ message: 'User is already blocked' });
    }
    
    user.isBlocked = true;
    await user.save();
    
    res.json({ message: 'User blocked successfully', user: publicUser(user) });
  } catch (err) { 
    next(err); 
  }
}

// Unblock a user
export async function unblockUser(req, res, next) {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    if (!user.isBlocked) {
      return res.status(400).json({ message: 'User is not blocked' });
    }
    
    user.isBlocked = false;
    await user.save();
    
    res.json({ message: 'User unblocked successfully', user: publicUser(user) });
  } catch (err) { 
    next(err); 
  }
}

// Verify a vendor account (admin only)
export async function verifyVendor(req, res, next) {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    if (user.role !== 'vendor') {
      return res.status(400).json({ message: 'User is not a vendor' });
    }
    
    if (user.isVerified) {
      return res.status(400).json({ message: 'Vendor is already verified' });
    }
    
    user.isVerified = true;
    await user.save();
    
    res.json({ message: 'Vendor verified successfully', user: publicUser(user) });
  } catch (err) { 
    next(err); 
  }
}

// Upload/update vendor documents (vendor only)
export async function uploadVendorDocuments(req, res, next) {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);
    
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    if (user.role !== 'vendor') {
      return res.status(403).json({ message: 'Only vendors can upload documents' });
    }

    // Handle file uploads
    if (req.files) {
      if (req.files.taxCard && req.files.taxCard[0]) {
        const taxCardFile = req.files.taxCard[0];
        user.taxCard = {
          filename: taxCardFile.originalname,
          contentType: taxCardFile.mimetype,
          data: taxCardFile.buffer,
          uploadedAt: new Date()
        };
      }
      if (req.files.logo && req.files.logo[0]) {
        const logoFile = req.files.logo[0];
        user.logo = {
          filename: logoFile.originalname,
          contentType: logoFile.mimetype,
          data: logoFile.buffer,
          uploadedAt: new Date()
        };
      }
    }

    await user.save();
    
    res.json({ 
      message: 'Documents uploaded successfully', 
      user: publicUser(user),
      hasDocuments: {
        taxCard: !!user.taxCard?.data,
        logo: !!user.logo?.data
      }
    });
  } catch (err) { 
    next(err); 
  }
}

// Get vendor document (tax card or logo)
export async function getVendorDocument(req, res, next) {
  try {
    const { id, type } = req.params; // id is user ID, type is 'taxCard' or 'logo'
    const user = await User.findById(id);
    
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    if (user.role !== 'vendor') {
      return res.status(403).json({ message: 'User is not a vendor' });
    }

    const document = user[type];
    
    if (!document || !document.data) {
      return res.status(404).json({ message: `${type} not found` });
    }

    res.set('Content-Type', document.contentType);
    res.set('Content-Disposition', `inline; filename="${document.filename}"`);
    res.send(document.data);
  } catch (err) { 
    next(err); 
  }
}

// Get vendor profile with document status (no binary data)
export async function getVendorProfile(req, res, next) {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).lean();
    
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    if (user.role !== 'vendor') {
      return res.status(403).json({ message: 'Only vendors can access this endpoint' });
    }

    // Return user data without binary file data
    const profile = {
      ...publicUser(user),
      hasDocuments: {
        taxCard: !!user.taxCard?.data,
        logo: !!user.logo?.data
      },
      documentInfo: {
        taxCard: user.taxCard?.data ? {
          filename: user.taxCard.filename,
          contentType: user.taxCard.contentType,
          uploadedAt: user.taxCard.uploadedAt
        } : null,
        logo: user.logo?.data ? {
          filename: user.logo.filename,
          contentType: user.logo.contentType,
          uploadedAt: user.logo.uploadedAt
        } : null
      }
    };
    
    res.json({ profile });
  } catch (err) { 
    next(err); 
  }
}

