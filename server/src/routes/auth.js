import { Router } from 'express';
import multer from 'multer';
import { register, registerVendor, login, me, logout, listAdmins, createAdmin, deleteAdmin, listRoleRequests, denyRoleRequest, sendRoleVerification, verifyRole, verifyEmail, deleteRoleRequest, resendRoleVerification, listUsers, blockUser, unblockUser, verifyVendor, uploadVendorDocuments, getVendorDocument, getVendorProfile } from '../controllers/authController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

// Sanitize incoming URLs to avoid CR/LF causing 404s (e.g., %0A%0A)
router.use((req, _res, next) => {
  if (typeof req.url === 'string') {
    req.url = req.url
      .replace(/%0A/gi, '')
      .replace(/%0D/gi, '')
      .replace(/[\r\n]/g, '')
      .trim();
  }
  next();
});

// Configure multer for file uploads (store in memory for now)
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

router.post('/register', register);
router.post('/register/vendor', upload.fields([
  { name: 'taxCard', maxCount: 1 },
  { name: 'logo', maxCount: 1 }
]), registerVendor);
router.post('/login', login);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, me);
// admin management
router.get('/admins', requireAuth, requireAdmin, listAdmins);
router.post('/admins', requireAuth, requireAdmin, createAdmin);
router.delete('/admins/:id', requireAuth, requireAdmin, deleteAdmin);

// role request management
router.get('/role-requests', requireAuth, requireAdmin, listRoleRequests);
router.post('/role-requests/:id/deny', requireAuth, requireAdmin, denyRoleRequest);
router.post('/role-requests/:id/send', requireAuth, requireAdmin, sendRoleVerification);
router.post('/role-requests/:id/resend', requireAuth, requireAdmin, resendRoleVerification);
router.delete('/role-requests/:id', requireAuth, requireAdmin, deleteRoleRequest);

// public verification endpoint (can be GET)
router.get('/verify-role', verifyRole);

// Student email verification (public endpoint)
router.get('/verify-email', verifyEmail);

// user management
router.get('/users', requireAuth, requireAdmin, listUsers);
router.post('/users/:id/block', requireAuth, requireAdmin, blockUser);
router.post('/users/:id/unblock', requireAuth, requireAdmin, unblockUser);
router.post('/users/:id/verify-vendor', requireAuth, requireAdmin, verifyVendor);

// Vendor document management
router.get('/vendor/profile', requireAuth, getVendorProfile);
router.post('/vendor/documents', requireAuth, upload.fields([
  { name: 'taxCard', maxCount: 1 },
  { name: 'logo', maxCount: 1 }
]), uploadVendorDocuments);
router.get('/vendor/:id/document/:type', getVendorDocument); // type: 'taxCard' or 'logo'

export default router;
