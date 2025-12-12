import express from 'express';
import {
  listTicketForSale,
  cancelListing,
  getEventListings,
  purchaseResaleTicket,
  getMyListings,
  updateListingPrice,
  checkListingStatus,
  expireOldListings
} from '../controllers/ticketTransferController.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// User routes

// List a ticket for sale
router.post('/registrations/:registrationId/list', requireAuth, listTicketForSale);

// Cancel a listing
router.delete('/listings/:listingId', requireAuth, cancelListing);

// Update listing price
router.patch('/listings/:listingId', requireAuth, updateListingPrice);

// Get user's own listings
router.get('/my-listings', requireAuth, getMyListings);

// Check if a registration is currently listed
router.get('/registrations/:registrationId/listing-status', requireAuth, checkListingStatus);

// Public/semi-public routes

// Get active listings for an event (requires auth to check role eligibility)
router.get('/events/:eventId/listings', requireAuth, getEventListings);

// Purchase a resale ticket
router.post('/listings/:listingId/purchase', requireAuth, purchaseResaleTicket);

// Admin route to manually expire old listings (also runs via cron)
router.post('/expire-listings', requireAuth, requireAdmin, async (req, res) => {
  try {
    const result = await expireOldListings();
    res.json({
      message: 'Old listings expired',
      ...result
    });
  } catch (error) {
    res.status(500).json({ message: 'Error expiring listings' });
  }
});

export default router;
