import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import Joi from 'joi';
import { User } from '../models/User.js';
import { BlacklistedToken } from '../models/BlacklistedToken.js';
import { RoleRequest } from '../models/RoleRequest.js';
import crypto from 'crypto';

const registerSchema = Joi.object({
  firstName: Joi.string().min(1).max(60).required(),
  lastName: Joi.string().min(1).max(60).required(),
  email: Joi.string()
    .email()
    .pattern(/guc\.edu\.eg$/i)
    .required()
    .messages({ 'string.pattern.base': 'Email must end with guc.edu.eg' }),
  password: Joi.string().min(6).required(),
  uniId: Joi.string().min(3).required(),
  role: Joi.string().valid('student','staff','ta','professor').default('student')
});

const vendorRegisterSchema = Joi.object({
  email: Joi.string()
    .email()
    .pattern(/guc\.edu\.eg$/i)
    .required()
    .messages({ 'string.pattern.base': 'Email must end with guc.edu.eg' }),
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
    
    // Auto-verify students, others remain unverified
    const isStudent = !value.role || value.role === 'student';

    // always create as student initially
    const user = await User.create({
      firstName: value.firstName,
      lastName: value.lastName,
      email: value.email,
      uniId: value.uniId,
      role: 'student',
      passwordHash,
      isVerified: isStudent // Auto-verify students
    });
    
    // if user requested another role, create a role request for admins to review
    if (value.role && value.role !== 'student') {
      await RoleRequest.create({ userId: user._id, requestedRole: value.role, status: 'pending' });
    }
    
    const token = signToken(user);
    res.status(201).json({ token, user: publicUser(user) });
  } catch (err) { next(err); }
}

export async function registerVendor(req, res, next) {
  try {
    const { value, error } = vendorRegisterSchema.validate(req.body);
    if (error) return res.status(400).json({ message: error.message });

    value.email = value.email.toLowerCase();

    const existing = await User.findOne({ email: value.email });
    if (existing) return res.status(409).json({ message: 'Email already used' });

    const passwordHash = await bcrypt.hash(value.password, 10);
    const user = await User.create({
      email: value.email,
      passwordHash,
      companyName: value.companyName,
      role: 'vendor'
    });
    const token = signToken(user);
    res.status(201).json({ token, user: publicUser(user) });
  } catch (err) { next(err); }
}

const loginSchema = Joi.object({
  email: Joi.string()
    .email()
    .pattern(/guc\.edu\.eg$/i)
    .required()
    .messages({ 'string.pattern.base': 'Email must end with guc.edu.eg' }),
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

    // Allow admin AND students to bypass verification check
    // Only require verification for Staff/TA/Professor
    if (!user.isVerified && !['admin', 'student'].includes(user.role)) {
      return res.status(403).json({ message: 'Account not verified. Please check your email for a verification link.' });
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
    res.json({ requests: requests.map(r => ({ id: r._id.toString(), user: publicUser(r.userId), requestedRole: r.requestedRole, status: r.status })) });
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

    const verificationLink = `${process.env.API_URL || 'http://localhost:4000/api/auth'}/verify-role?token=${token}`;
    const user = reqDoc.userId;

    // Provide data for EmailJS on the frontend
    res.json({
      message: 'Token generated',
      verificationLink,
      recipient: {
        name: `${user.firstName} ${user.lastName}`,
        email: user.email
      }
    });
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

    const verificationLink = `${process.env.API_URL || 'http://localhost:4000/api/auth'}/verify-role?token=${token}`;
    const user = reqDoc.userId;

    // Provide data for EmailJS on the frontend
    res.json({
      message: 'Token generated',
      verificationLink,
      recipient: {
        name: `${user.firstName} ${user.lastName}`,
        email: user.email
      }
    });
  } catch (err) { next(err); }
}

// public verification endpoint (can be web route)
export async function verifyRole(req, res, next) {
  try {
    const token = req.query.token || req.body.token;
    if (!token) return res.status(400).json({ message: 'Missing token' });
    const reqDoc = await RoleRequest.findOne({ token }).populate('userId');
    if (!reqDoc) return res.status(404).json({ message: 'Invalid token' });
    if (reqDoc.expiresAt && reqDoc.expiresAt < new Date()) return res.status(400).json({ message: 'Token expired' });
    
    // Update user role and set as verified
    const user = await User.findById(reqDoc.userId._id);
    user.role = reqDoc.assignedRole || reqDoc.requestedRole;
    user.isVerified = true; // Mark user as verified
    await user.save();

    reqDoc.status = 'completed';
    reqDoc.token = undefined; // Clear token after use
    reqDoc.expiresAt = undefined;
    await reqDoc.save();
    // Redirect to the login page on the client
    res.redirect(`${process.env.CLIENT_ORIGIN || 'http://localhost:5000'}?view=login`);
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
