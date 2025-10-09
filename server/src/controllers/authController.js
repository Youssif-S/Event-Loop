import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import Joi from 'joi';
import { User } from '../models/User.js';
import { BlacklistedToken } from '../models/BlacklistedToken.js';
import { Router } from 'express';
import { RoleRequest } from '../models/RoleRequest.js';
import crypto from 'crypto';
import nodemailer from 'nodemailer';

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
    // always create as student initially
    const user = await User.create({
      firstName: value.firstName,
      lastName: value.lastName,
      email: value.email,
      uniId: value.uniId,
      role: 'student',
      passwordHash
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
  // normalize email to lowercase for consistent lookup
  value.email = value.email.toLowerCase();
    const user = await User.findOne({ email: value.email });
    if (!user) return res.status(401).json({ message: 'Invalid email or password' });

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
    role: u.role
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
      role: value.role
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

export async function sendRoleVerification(req, res, next) {
  try {
    const id = req.params.id;
    const reqDoc = await RoleRequest.findById(id).populate('userId');
    if (!reqDoc) return res.status(404).json({ message: 'Not found' });
    if (reqDoc.status !== 'pending') return res.status(400).json({ message: 'Invalid status' });
    // generate token
    const token = crypto.randomBytes(24).toString('hex');
    reqDoc.token = token;
    reqDoc.expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24); // 24h
    reqDoc.status = 'email_sent';
    await reqDoc.save();

    // send email (basic transporter using environment config)
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: process.env.SMTP_PORT,
      secure: process.env.SMTP_SECURE === 'true',
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });
    const verifyUrl = `${process.env.CLIENT_ORIGIN || 'http://localhost:5000'}/verify-role?token=${token}`;
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || 'no-reply@example.com',
      to: reqDoc.userId.email,
      subject: 'Role verification',
      text: `Click to verify your role: ${verifyUrl}`,
      html: `<p>Click to verify your role: <a href="${verifyUrl}">${verifyUrl}</a></p>`
    });

    res.json({ message: 'Email sent', info });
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
    // assign role
    const user = await User.findById(reqDoc.userId._id);
    user.role = reqDoc.requestedRole;
    await user.save();
    reqDoc.status = 'completed';
    await reqDoc.save();
    res.json({ message: 'Role verified' });
  } catch (err) { next(err); }
}
