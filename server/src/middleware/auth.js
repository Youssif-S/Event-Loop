import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { BlacklistedToken } from '../models/BlacklistedToken.js';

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

  if (!token) {
    console.log('[AUTH] Missing token. Headers:', req.headers);
    return res.status(401).json({ message: 'Missing token' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    console.log('[AUTH] Token verified. Payload:', payload);
    // check blacklist
    try {
      const found = await BlacklistedToken.findOne({ token }).lean();
      if (found) {
        console.log('[AUTH] Token is blacklisted');
        return res.status(401).json({ message: 'Token revoked' });
      }
    } catch (err) {
      // if blacklist check fails, proceed with verification result
    }
    req.user = payload;
    return next();
  } catch (err) {
    console.log('[AUTH] Token verification failed:', err.message);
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
    console.log('[requireRoles] Checking roles. Allowed:', allowed, 'User role:', req.user?.role);
    if (!req.user) return res.status(401).json({ message: 'Missing user' });
    if (!allowed.includes(req.user.role)) {
      console.log('[requireRoles] Access denied. User role:', req.user.role, 'Allowed roles:', allowed);
      return res.status(403).json({ message: 'Insufficient role' });
    }
    console.log('[requireRoles] Access granted');
    return next();
  };
}

// Optional auth middleware - populates req.user if token is present, but doesn't require it
export async function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization || req.headers.Authorization || '';
  let token = null;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  }

  if (!token) {
    // No token provided, continue without user
    return next();
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check blacklist
    try {
      const found = await BlacklistedToken.findOne({ token }).lean();
      if (found) {
        // Token is blacklisted, continue without user
        return next();
      }
    } catch (err) {
      // Blacklist check failed, proceed
    }
    
    req.user = payload;
    return next();
  } catch (err) {
    // Invalid token, continue without user
    return next();
  }
}
