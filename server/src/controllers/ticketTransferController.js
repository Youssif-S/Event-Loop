import { Event } from '../models/Event.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { TicketListing } from '../models/TicketListing.js';
import { User } from '../models/User.js';
import Notification from '../models/Notification.js';
import mongoose from 'mongoose';

/**
 * List a ticket for resale
 * Only available when:
 * - User has a confirmed registration
 * - Event is a paid event
 * - More than 1 hour until event starts
 * - Within the no-refund window (less than 2 weeks to event)
 */
export async function listTicketForSale(req, res) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { registrationId } = req.params;
    const { askingPrice } = req.body;
    const user = req.user;

    if (!user) {
      await session.abortTransaction();
      return res.status(401).json({ message: 'Authentication required' });
    }

    // Get the registration
    const registration = await EventRegistration.findById(registrationId)
      .populate('eventId')
      .session(session);

    if (!registration) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Registration not found' });
    }

    // Verify ownership
    if (registration.email.toLowerCase() !== user.email.toLowerCase()) {
      await session.abortTransaction();
      return res.status(403).json({ message: 'You can only sell your own tickets' });
    }

    // Check registration is confirmed
    if (registration.status !== 'confirmed') {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Only confirmed registrations can be listed for sale' });
    }

    const event = registration.eventId;
    if (!event) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Associated event not found' });
    }

    // Only paid events can have resale
    if (!event.price || event.price === 0) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Ticket resale is only available for paid events' });
    }

    // Check time constraints
    const now = new Date();
    const eventStart = new Date(event.startAt);
    const oneHourInMs = 60 * 60 * 1000;
    const twoWeeksInMs = 14 * 24 * 60 * 60 * 1000;

    // Must be within 1 hour of event
    if (eventStart - now < oneHourInMs) {
      await session.abortTransaction();
      return res.status(400).json({ 
        message: 'Cannot list ticket for sale less than 1 hour before the event' 
      });
    }

    // Optional: Only allow listing after refund window closes
    // This ensures the feature is used for its intended purpose
    // Uncomment if you want to enforce this:
    /*
    if (eventStart - now >= twoWeeksInMs) {
      await session.abortTransaction();
      return res.status(400).json({ 
        message: 'You can still cancel for a full refund. Resale is only available within 2 weeks of the event.' 
      });
    }
    */

    // Validate asking price
    const price = parseFloat(askingPrice);
    if (isNaN(price) || price < 0) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Invalid asking price' });
    }

    if (price > event.price) {
      await session.abortTransaction();
      return res.status(400).json({ 
        message: `Asking price cannot exceed the original ticket price of ${event.price} EGP` 
      });
    }

    // Check if already listed
    const existingListing = await TicketListing.findOne({
      registrationId,
      status: 'active'
    }).session(session);

    if (existingListing) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'This ticket is already listed for sale' });
    }

    // Create the listing
    const listing = new TicketListing({
      registrationId,
      eventId: event._id,
      sellerId: user.id,
      sellerEmail: user.email.toLowerCase(),
      sellerName: registration.name,
      originalPrice: event.price,
      askingPrice: price,
      status: 'active',
      listedAt: new Date()
    });

    await listing.save({ session });

    await session.commitTransaction();

    res.status(201).json({
      message: 'Ticket listed for sale successfully',
      listing: {
        _id: listing._id,
        eventId: event._id,
        eventTitle: event.title,
        originalPrice: event.price,
        askingPrice: price,
        status: 'active',
        listedAt: listing.listedAt
      }
    });

  } catch (error) {
    await session.abortTransaction();
    console.error('List ticket for sale error:', error);
    res.status(500).json({ message: 'An error occurred while listing the ticket' });
  } finally {
    session.endSession();
  }
}

/**
 * Cancel a ticket listing
 */
export async function cancelListing(req, res) {
  try {
    const { listingId } = req.params;
    const user = req.user;

    if (!user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const listing = await TicketListing.findById(listingId);

    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    // Verify ownership
    if (listing.sellerEmail.toLowerCase() !== user.email.toLowerCase()) {
      return res.status(403).json({ message: 'You can only cancel your own listings' });
    }

    if (listing.status !== 'active') {
      return res.status(400).json({ message: `Cannot cancel a listing that is ${listing.status}` });
    }

    listing.status = 'cancelled';
    listing.cancelledAt = new Date();
    await listing.save();

    res.json({ message: 'Listing cancelled successfully' });

  } catch (error) {
    console.error('Cancel listing error:', error);
    res.status(500).json({ message: 'An error occurred while cancelling the listing' });
  }
}

/**
 * Get active resale listings for an event
 */
export async function getEventListings(req, res) {
  try {
    const { eventId } = req.params;
    const user = req.user;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if user meets role requirements
    if (user && event.allowedRoles && event.allowedRoles.length > 0) {
      if (!event.allowedRoles.includes(user.role)) {
        return res.status(403).json({ 
          message: 'You do not meet the role requirements for this event',
          allowedRoles: event.allowedRoles
        });
      }
    }

    const listings = await TicketListing.find({
      eventId,
      status: 'active'
    })
    .sort({ askingPrice: 1 }) // Cheapest first
    .select('_id askingPrice originalPrice sellerName listedAt');

    res.json({
      eventId,
      eventTitle: event.title,
      originalPrice: event.price,
      listings,
      count: listings.length
    });

  } catch (error) {
    console.error('Get event listings error:', error);
    res.status(500).json({ message: 'An error occurred while fetching listings' });
  }
}

/**
 * Purchase a resale ticket
 */
export async function purchaseResaleTicket(req, res) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { listingId } = req.params;
    const user = req.user;

    if (!user) {
      await session.abortTransaction();
      return res.status(401).json({ message: 'Authentication required' });
    }

    // Get the listing
    const listing = await TicketListing.findById(listingId)
      .populate('eventId')
      .populate('registrationId')
      .session(session);

    if (!listing) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Listing not found' });
    }

    if (listing.status !== 'active') {
      await session.abortTransaction();
      return res.status(400).json({ message: 'This listing is no longer available' });
    }

    const event = listing.eventId;
    const originalRegistration = listing.registrationId;

    if (!event || !originalRegistration) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Event or registration data not found' });
    }

    // Check time constraint - must be more than 1 hour before event
    const now = new Date();
    const eventStart = new Date(event.startAt);
    const oneHourInMs = 60 * 60 * 1000;

    if (eventStart - now < oneHourInMs) {
      await session.abortTransaction();
      // Also expire the listing
      listing.status = 'expired';
      await listing.save({ session });
      await session.commitTransaction();
      return res.status(400).json({ message: 'This listing has expired (less than 1 hour until event)' });
    }

    // Check role restrictions
    if (event.allowedRoles && event.allowedRoles.length > 0) {
      if (!event.allowedRoles.includes(user.role)) {
        await session.abortTransaction();
        return res.status(403).json({ 
          message: `This event is restricted to: ${event.allowedRoles.join(', ')}`,
          allowedRoles: event.allowedRoles
        });
      }
    }

    // Check if buyer is the seller (can't buy your own listing)
    if (listing.sellerEmail.toLowerCase() === user.email.toLowerCase()) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'You cannot purchase your own listing' });
    }

    // Check if buyer is already registered for this event
    const existingRegistration = await EventRegistration.findOne({
      eventId: event._id,
      email: user.email.toLowerCase(),
      status: 'confirmed'
    }).session(session);

    if (existingRegistration) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'You are already registered for this event' });
    }

    // Get buyer's full user record for wallet
    const buyer = await User.findById(user.id).session(session);
    if (!buyer) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Buyer user record not found' });
    }

    // Get seller's user record for wallet credit
    const seller = await User.findOne({ email: listing.sellerEmail }).session(session);
    if (!seller) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Seller user record not found' });
    }

    // Initialize buyer wallet if not exists
    if (!buyer.wallet) {
      buyer.wallet = { balance: 0, transactions: [] };
    }

    // Check buyer has enough balance
    const buyerBalance = buyer.wallet?.balance || 0;
    if (buyerBalance < listing.askingPrice) {
      await session.abortTransaction();
      return res.status(400).json({ 
        message: `Insufficient wallet balance. You need ${listing.askingPrice} EGP but have ${buyerBalance} EGP`,
        required: listing.askingPrice,
        available: buyerBalance
      });
    }

    // Process payment: Deduct from buyer
    buyer.wallet.balance -= listing.askingPrice;
    buyer.wallet.transactions.push({
      type: 'deduction',
      amount: listing.askingPrice,
      description: `Purchased resale ticket for: ${event.title}`,
      eventId: event._id,
      createdAt: new Date()
    });
    await buyer.save({ session });

    // Initialize seller wallet if not exists and credit them
    if (!seller.wallet) {
      seller.wallet = { balance: 0, transactions: [] };
    }
    seller.wallet.balance += listing.askingPrice;
    seller.wallet.transactions.push({
      type: 'credit',
      amount: listing.askingPrice,
      description: `Sold ticket for: ${event.title}`,
      eventId: event._id,
      createdAt: new Date()
    });
    await seller.save({ session });

    // Transfer the registration: Update original registration to buyer's info
    originalRegistration.name = `${buyer.firstName || ''} ${buyer.lastName || ''}`.trim() || buyer.email;
    originalRegistration.email = buyer.email.toLowerCase();
    originalRegistration.universityId = buyer.uniId || '';
    originalRegistration.role = buyer.role;
    originalRegistration.transferredAt = new Date();
    originalRegistration.transferredFrom = listing.sellerEmail;
    await originalRegistration.save({ session });

    // Update event attendees: Remove seller, add buyer (do separately to avoid conflicts)
    await Event.findByIdAndUpdate(
      event._id,
      { $pull: { attendees: seller._id } },
      { session }
    );
    
    await Event.findByIdAndUpdate(
      event._id,
      { $addToSet: { attendees: buyer._id } },
      { session }
    );

    // Update listing status
    listing.status = 'sold';
    listing.buyerId = buyer._id;
    listing.buyerEmail = buyer.email.toLowerCase();
    listing.soldAt = new Date();
    await listing.save({ session });

    // Create notifications
    // For buyer
    await Notification.create([{
      userId: buyer._id,
      type: 'ticket_purchased',
      eventId: event._id,
      message: `You successfully purchased a ticket for "${event.title}" for ${listing.askingPrice} EGP`,
      metadata: {
        eventTitle: event.title,
        price: listing.askingPrice,
        sellerName: listing.sellerName
      }
    }], { session });

    // For seller
    await Notification.create([{
      userId: seller._id,
      type: 'ticket_sold',
      eventId: event._id,
      message: `Your ticket for "${event.title}" was sold for ${listing.askingPrice} EGP`,
      metadata: {
        eventTitle: event.title,
        price: listing.askingPrice,
        buyerName: buyer.firstName ? `${buyer.firstName} ${buyer.lastName || ''}`.trim() : 'A user'
      }
    }], { session });

    await session.commitTransaction();

    // Send emails (async, don't wait)
    sendTransferEmails(buyer, seller, event, listing.askingPrice).catch(err => {
      console.error('Failed to send transfer emails:', err);
    });

    res.json({
      message: 'Ticket purchased successfully!',
      purchase: {
        eventId: event._id,
        eventTitle: event.title,
        pricePaid: listing.askingPrice,
        eventDate: event.startAt,
        location: event.location
      }
    });

  } catch (error) {
    await session.abortTransaction();
    console.error('Purchase resale ticket error:', error);
    res.status(500).json({ message: 'An error occurred while purchasing the ticket' });
  } finally {
    session.endSession();
  }
}

/**
 * Get user's active listings (as seller)
 */
export async function getMyListings(req, res) {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const listings = await TicketListing.find({
      sellerEmail: user.email.toLowerCase()
    })
    .populate('eventId', 'title startAt location price')
    .sort({ listedAt: -1 });

    const formattedListings = listings.map(listing => ({
      _id: listing._id,
      event: listing.eventId ? {
        _id: listing.eventId._id,
        title: listing.eventId.title,
        startAt: listing.eventId.startAt,
        location: listing.eventId.location,
        originalPrice: listing.eventId.price
      } : null,
      askingPrice: listing.askingPrice,
      originalPrice: listing.originalPrice,
      status: listing.status,
      listedAt: listing.listedAt,
      soldAt: listing.soldAt,
      cancelledAt: listing.cancelledAt
    }));

    res.json({
      listings: formattedListings,
      count: formattedListings.length
    });

  } catch (error) {
    console.error('Get my listings error:', error);
    res.status(500).json({ message: 'An error occurred while fetching your listings' });
  }
}

/**
 * Update listing price
 */
export async function updateListingPrice(req, res) {
  try {
    const { listingId } = req.params;
    const { askingPrice } = req.body;
    const user = req.user;

    if (!user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const listing = await TicketListing.findById(listingId).populate('eventId');

    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    if (listing.sellerEmail.toLowerCase() !== user.email.toLowerCase()) {
      return res.status(403).json({ message: 'You can only update your own listings' });
    }

    if (listing.status !== 'active') {
      return res.status(400).json({ message: `Cannot update a listing that is ${listing.status}` });
    }

    const price = parseFloat(askingPrice);
    if (isNaN(price) || price < 0) {
      return res.status(400).json({ message: 'Invalid asking price' });
    }

    if (price > listing.originalPrice) {
      return res.status(400).json({ 
        message: `Asking price cannot exceed the original ticket price of ${listing.originalPrice} EGP` 
      });
    }

    listing.askingPrice = price;
    await listing.save();

    res.json({ 
      message: 'Listing price updated successfully',
      listing: {
        _id: listing._id,
        askingPrice: listing.askingPrice,
        originalPrice: listing.originalPrice
      }
    });

  } catch (error) {
    console.error('Update listing price error:', error);
    res.status(500).json({ message: 'An error occurred while updating the listing' });
  }
}

/**
 * Check if user has an active listing for a registration
 */
export async function checkListingStatus(req, res) {
  try {
    const { registrationId } = req.params;
    const user = req.user;

    if (!user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const listing = await TicketListing.findOne({
      registrationId,
      sellerEmail: user.email.toLowerCase(),
      status: 'active'
    });

    res.json({
      isListed: !!listing,
      listing: listing ? {
        _id: listing._id,
        askingPrice: listing.askingPrice,
        originalPrice: listing.originalPrice,
        listedAt: listing.listedAt
      } : null
    });

  } catch (error) {
    console.error('Check listing status error:', error);
    res.status(500).json({ message: 'An error occurred' });
  }
}

/**
 * Send email notifications for ticket transfer
 */
async function sendTransferEmails(buyer, seller, event, price) {
  try {
    const nodemailer = await import('nodemailer');
    const { google } = await import('googleapis');
    
    const OAuth2 = google.auth.OAuth2;
    const oauth2Client = new OAuth2(
      process.env.GMAIL_CLIENT_ID,
      process.env.GMAIL_CLIENT_SECRET,
      process.env.GMAIL_REDIRECT_URI || 'https://developers.google.com/oauthplayground'
    );

    oauth2Client.setCredentials({
      refresh_token: process.env.GMAIL_REFRESH_TOKEN
    });

    const accessTokenResponse = await oauth2Client.getAccessToken();
    const accessToken = accessTokenResponse?.token || accessTokenResponse?.access_token || accessTokenResponse;

    const transporter = nodemailer.default.createTransport({
      service: 'gmail',
      auth: {
        type: 'OAuth2',
        user: process.env.GMAIL_USER,
        clientId: process.env.GMAIL_CLIENT_ID,
        clientSecret: process.env.GMAIL_CLIENT_SECRET,
        refreshToken: process.env.GMAIL_REFRESH_TOKEN,
        accessToken
      }
    });

    const eventDate = new Date(event.startAt).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });

    // Email to buyer
    const buyerMail = {
      from: `"GUC Event Loop" <${process.env.GMAIL_USER}>`,
      to: buyer.email,
      subject: `🎫 Ticket Confirmed: ${event.title}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"></head>
        <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background-color: #f5f5f5;">
          <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); border-radius: 16px 16px 0 0; padding: 30px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px;">🎫 Ticket Purchased!</h1>
            </div>
            <div style="background: white; padding: 30px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
              <p style="font-size: 16px; color: #333;">Hi ${buyer.firstName || 'there'},</p>
              <p style="font-size: 16px; color: #333;">Your ticket purchase was successful!</p>
              
              <div style="background: #f0fdf4; border: 2px solid #10b981; border-radius: 12px; padding: 20px; margin: 20px 0;">
                <h2 style="color: #059669; margin: 0 0 10px 0;">${event.title}</h2>
                <p style="color: #333; margin: 5px 0;">📅 ${eventDate}</p>
                ${event.location ? `<p style="color: #333; margin: 5px 0;">📍 ${event.location}</p>` : ''}
                <p style="color: #333; margin: 5px 0;">💰 Paid: ${price} EGP</p>
              </div>
              
              <p style="font-size: 14px; color: #666;">You're all set! See you at the event.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    // Email to seller
    const sellerMail = {
      from: `"GUC Event Loop" <${process.env.GMAIL_USER}>`,
      to: seller.email,
      subject: `💰 Your Ticket Sold: ${event.title}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"></head>
        <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background-color: #f5f5f5;">
          <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%); border-radius: 16px 16px 0 0; padding: 30px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px;">💰 Ticket Sold!</h1>
            </div>
            <div style="background: white; padding: 30px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
              <p style="font-size: 16px; color: #333;">Hi ${seller.firstName || 'there'},</p>
              <p style="font-size: 16px; color: #333;">Great news! Your ticket has been sold.</p>
              
              <div style="background: #eff6ff; border: 2px solid #3b82f6; border-radius: 12px; padding: 20px; margin: 20px 0;">
                <h2 style="color: #1d4ed8; margin: 0 0 10px 0;">${event.title}</h2>
                <p style="color: #333; margin: 5px 0;">💰 Amount received: <strong>${price} EGP</strong></p>
                <p style="color: #333; margin: 5px 0;">📥 Credited to your wallet</p>
              </div>
              
              <p style="font-size: 14px; color: #666;">The funds have been added to your wallet balance.</p>
            </div>
          </div>
        </body>
        </html>
      `
    };

    await Promise.all([
      transporter.sendMail(buyerMail),
      transporter.sendMail(sellerMail)
    ]);

    console.log('✅ Transfer emails sent successfully');
  } catch (error) {
    console.error('Failed to send transfer emails:', error);
    throw error;
  }
}

/**
 * Expire listings for events starting within 1 hour
 * Called by cron job
 */
export async function expireOldListings() {
  try {
    const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);
    
    // Find all active listings for events starting within 1 hour
    const activeListings = await TicketListing.find({ status: 'active' })
      .populate('eventId', 'startAt');

    let expiredCount = 0;
    for (const listing of activeListings) {
      if (listing.eventId && new Date(listing.eventId.startAt) <= oneHourFromNow) {
        listing.status = 'expired';
        await listing.save();
        expiredCount++;
      }
    }

    if (expiredCount > 0) {
      console.log(`⏰ Expired ${expiredCount} ticket listings (events starting within 1 hour)`);
    }

    return { expiredCount };
  } catch (error) {
    console.error('Error expiring old listings:', error);
    return { expiredCount: 0, error: error.message };
  }
}
