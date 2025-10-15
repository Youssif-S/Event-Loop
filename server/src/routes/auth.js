import { Router } from 'express';
import { register, registerVendor, login, me, logout, listAdmins, createAdmin, deleteAdmin, listRoleRequests, denyRoleRequest, sendRoleVerification, verifyRole, deleteRoleRequest, resendRoleVerification, listUsers, blockUser, unblockUser } from '../controllers/authController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.post('/register', register);
router.post('/register/vendor', registerVendor);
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

// user management
router.get('/users', requireAuth, requireAdmin, listUsers);
router.post('/users/:id/block', requireAuth, requireAdmin, blockUser);
router.post('/users/:id/unblock', requireAuth, requireAdmin, unblockUser);

export default router;
