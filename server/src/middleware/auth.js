import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { BlacklistedToken } from '../models/BlacklistedToken.js';

export const protect = async (req, res, next) => {
  try {
    let token;

    // Check for token in Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    // Check if token exists
    if (!token) {
      return res.status(401).json({ message: 'Not authorized, no token provided' });
    }

    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret');

      // Add user info to request
      req.user = {
        id: decoded.id,
        email: decoded.email
      };

      next();
    } catch (error) {
      console.error('Token validation error:', error);
      res.status(401).json({ message: 'Not authorized, invalid token' });
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ message: 'Server error in authentication' });
  }
};

export async function requireAuth(req, res, next) {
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

  if (!token) return res.status(401).json({ message: 'Missing token' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    // check blacklist
    try {
      const found = await BlacklistedToken.findOne({ token }).lean();
      if (found) return res.status(401).json({ message: 'Token revoked' });
    } catch (err) {
      // if blacklist check fails, proceed with verification result
    }
    req.user = payload;
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user) return res.status(401).json({ message: 'Missing user' });
  if (req.user.role !== 'admin') return res.status(403).json({ message: 'Admin required' });
  return next();
}

export function requireRoles(...allowed) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'Missing user' });
    if (!allowed.includes(req.user.role)) return res.status(403).json({ message: 'Insufficient role' });
    return next();
  };
}