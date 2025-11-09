import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { addToFavorites, removeFromFavorites, getFavorites, getWallet, addWalletFunds } from '../controllers/userController.js';
const router = express.Router();

// All routes require authentication
router.use(requireAuth);

// Favorites routes
router.post('/favorites/:eventId', addToFavorites);
router.delete('/favorites/:eventId', removeFromFavorites);
router.get('/favorites', getFavorites);
// Wallet routes
router.get('/wallet', getWallet);
router.post('/wallet/add-funds', addWalletFunds);

export default router;