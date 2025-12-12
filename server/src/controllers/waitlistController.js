import { Event } from '../models/Event.js';
import { EventRegistration } from '../models/EventRegistration.js';
import { User } from '../models/User.js';
import { BazaarApplication } from '../models/BazaarApplication.js';
import { GymSession } from '../models/GymSession.js';
import Notification from '../models/Notification.js';
import mongoose from 'mongoose';

/**
 * Helper function to get total unique attendees from all sources
 * Same logic as in eventController.js
 */
async function getTotalUniqueAttendees(eventId, legacyAttendees = [], session = null) {
  const allEmails = new Set();
  
  // 1. EventRegistration (new system)
  const registrations = await EventRegistration.find({
    eventId: eventId,
    status: 'confirmed'
  }, 'email').session(session).lean();
  registrations.forEach(r => allEmails.add(r.email.toLowerCase()));
  
  // 2. BazaarApplication attendees (for bazaar/booth events)
  const bazaarApps = await BazaarApplication.find({
    bazaarId: eventId,
    status: 'approved'
  }, 'attendees').session(session).lean();
  bazaarApps.forEach(app => {
    if (app.attendees) {
      app.attendees.forEach(att => allEmails.add(att.email.toLowerCase()));
    }
  });
  
  // 3. GymSession bookings
  const gymSession = await GymSession.findById(eventId).populate('bookings', 'email').session(session).lean();
  if (gymSession && gymSession.bookings) {
    gymSession.bookings.forEach(user => {
      if (user && user.email) allEmails.add(user.email.toLowerCase());
    });
  }
  
  // 4. Legacy attendees from event.attendees array
  if (legacyAttendees && legacyAttendees.length > 0) {
    const legacyUsers = await User.find(
      { _id: { $in: legacyAttendees } },
      'email'
    ).session(session).lean();
    legacyUsers.forEach(u => allEmails.add(u.email.toLowerCase()));
  }
  
  return allEmails.size;
}

/**
 * Join the waitlist for an event
 * Only for free events that are at capacity
 */
export async function joinWaitlist(req, res) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { eventId } = req.params;
    const user = req.user;

    if (!user) {
      await session.abortTransaction();
      return res.status(401).json({ message: 'Authentication required' });
    }

    const event = await Event.findById(eventId).session(session);
    if (!event) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Event not found' });
    }

    // For paid events, check if user has sufficient balance
    if (event.price && event.price > 0) {
      const userRecord = await User.findById(user.id).session(session);
      if (!userRecord) {
        await session.abortTransaction();
        return res.status(404).json({ message: 'User not found' });
      }

      const userBalance = userRecord.wallet?.balance || 0;
      if (userBalance < event.price) {
        await session.abortTransaction();
        return res.status(400).json({ 
          message: `Insufficient balance to join waitlist. You need ${event.price} EGP but have ${userBalance} EGP`,
          required: event.price,
          available: userBalance
        });
      }
      // Balance is sufficient - allow joining waitlist without deducting yet
    }

    // Check if registration is still open
    if (!event.registrationEnabled) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Registration is closed for this event' });
    }

    if (event.registrationDeadline && new Date() > new Date(event.registrationDeadline)) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Registration deadline has passed' });
    }

    // Check if event is actually full
    if (!event.capacity) {
      // If there's no capacity limit, can't have a waitlist
      await session.abortTransaction();
      return res.status(400).json({ 
        message: 'This event has no capacity limit. Please register normally.'
      });
    }

    // Get total unique attendees from all sources (same as getEvent endpoint)
    const totalAttendees = await getTotalUniqueAttendees(eventId, event.attendees, session);

    console.log('🔍 Waitlist Join Check:', {
      eventId,
      eventTitle: event.title,
      capacity: event.capacity,
      totalAttendees,
      isFull: totalAttendees >= event.capacity
    });

    if (totalAttendees < event.capacity) {
      await session.abortTransaction();
      return res.status(400).json({ 
        message: 'Event is not yet full. Please register normally.',
        spotsAvailable: event.capacity - totalAttendees,
        capacity: event.capacity,
        currentAttendees: totalAttendees
      });
    }

    const emailLower = user.email.toLowerCase();

    // Check if already registered, on waitlist, or permanently removed for insufficient balance
    const existingRegistration = await EventRegistration.findOne({
      eventId,
      email: emailLower,
      status: { $in: ['confirmed', 'waitlisted', 'removed_insufficient_balance'] }
    }).session(session);

    if (existingRegistration) {
      await session.abortTransaction();
      if (existingRegistration.status === 'confirmed') {
        return res.status(400).json({ message: 'You are already registered for this event' });
      } else if (existingRegistration.status === 'waitlisted') {
        return res.status(400).json({ message: 'You are already on the waitlist for this event' });
      } else if (existingRegistration.status === 'removed_insufficient_balance') {
        return res.status(403).json({ 
          message: 'You were previously removed from the waitlist due to insufficient balance. Please top up your wallet and register when spots are available.',
          requiredBalance: event.price || 0,
          currentBalance: user.wallet?.balance || 0
        });
      }
    }

    // Add to waitlist
    const [waitlistEntry] = await EventRegistration.create([{
      eventId,
      name: `${user.firstName} ${user.lastName}`,
      email: emailLower,
      universityId: user.uniId || user.gucId || 'N/A',
      role: user.role,
      status: 'waitlisted',
      waitlistedAt: new Date()
    }], { session });

    // Calculate position in waitlist
    const position = await EventRegistration.countDocuments({
      eventId,
      status: 'waitlisted',
      waitlistedAt: { $lte: waitlistEntry.waitlistedAt }
    }).session(session);

    await session.commitTransaction();

    res.status(201).json({
      message: 'Successfully joined the waitlist',
      position,
      waitlistEntry: {
        _id: waitlistEntry._id,
        eventId: waitlistEntry.eventId,
        status: waitlistEntry.status,
        waitlistedAt: waitlistEntry.waitlistedAt
      }
    });

  } catch (error) {
    await session.abortTransaction();
    console.error('Join waitlist error:', error);
    res.status(500).json({ message: 'An error occurred while joining the waitlist' });
  } finally {
    session.endSession();
  }
}

/**
 * Leave the waitlist for an event
 */
export async function leaveWaitlist(req, res) {
  try {
    const { eventId } = req.params;
    const user = req.user;

    if (!user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const emailLower = user.email.toLowerCase();

    const waitlistEntry = await EventRegistration.findOne({
      eventId,
      email: emailLower,
      status: 'waitlisted'
    });

    if (!waitlistEntry) {
      return res.status(404).json({ message: 'You are not on the waitlist for this event' });
    }

    // Update status to cancelled
    waitlistEntry.status = 'cancelled';
    await waitlistEntry.save();

    res.json({ message: 'Successfully left the waitlist' });

  } catch (error) {
    console.error('Leave waitlist error:', error);
    res.status(500).json({ message: 'An error occurred while leaving the waitlist' });
  }
}

/**
 * Get user's position in the waitlist
 */
export async function getWaitlistPosition(req, res) {
  try {
    const { eventId } = req.params;
    const user = req.user;

    if (!user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const emailLower = user.email.toLowerCase();

    const waitlistEntry = await EventRegistration.findOne({
      eventId,
      email: emailLower,
      status: 'waitlisted'
    });

    if (!waitlistEntry) {
      return res.status(404).json({ 
        onWaitlist: false,
        message: 'You are not on the waitlist for this event' 
      });
    }

    // Calculate position (1-indexed)
    const position = await EventRegistration.countDocuments({
      eventId,
      status: 'waitlisted',
      waitlistedAt: { $lte: waitlistEntry.waitlistedAt }
    });

    // Get total waitlist size
    const totalWaitlist = await EventRegistration.countDocuments({
      eventId,
      status: 'waitlisted'
    });

    res.json({
      onWaitlist: true,
      position,
      totalWaitlist,
      waitlistedAt: waitlistEntry.waitlistedAt
    });

  } catch (error) {
    console.error('Get waitlist position error:', error);
    res.status(500).json({ message: 'An error occurred while fetching waitlist position' });
  }
}

/**
 * Get full waitlist for an event (organizers/admin only)
 */
export async function getEventWaitlist(req, res) {
  try {
    const { eventId } = req.params;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const waitlist = await EventRegistration.find({
      eventId,
      status: 'waitlisted'
    })
    .sort({ waitlistedAt: 1 })
    .select('name email universityId role waitlistedAt')
    .lean();

    // Add position to each entry
    const waitlistWithPosition = waitlist.map((entry, index) => ({
      ...entry,
      position: index + 1
    }));

    res.json({
      eventId,
      eventTitle: event.title,
      totalWaitlist: waitlist.length,
      waitlist: waitlistWithPosition
    });

  } catch (error) {
    console.error('Get event waitlist error:', error);
    res.status(500).json({ message: 'An error occurred while fetching the waitlist' });
  }
}

/**
 * Promote the next person from the waitlist to confirmed status
 * Called when someone cancels their registration
 * @param {string} eventId - The event ID
 * @param {Object} session - Mongoose session for transaction
 * @returns {Object} - Result of promotion attempt
 */
export async function promoteFromWaitlist(eventId, session = null) {
  const shouldManageSession = !session;
  if (shouldManageSession) {
    session = await mongoose.startSession();
    session.startTransaction();
  }

  try {
    const event = await Event.findById(eventId).session(session);
    if (!event) {
      if (shouldManageSession) await session.abortTransaction();
      return { success: false, message: 'Event not found' };
    }

    // Check if registration is still open
    if (!event.registrationEnabled) {
      if (shouldManageSession) await session.abortTransaction();
      return { success: false, message: 'Registration is closed' };
    }

    if (event.registrationDeadline && new Date() > new Date(event.registrationDeadline)) {
      if (shouldManageSession) await session.abortTransaction();
      return { success: false, message: 'Registration deadline has passed' };
    }

    // Check if there's actually space now (using same logic as getEvent endpoint)
    if (event.capacity) {
      const totalAttendees = await getTotalUniqueAttendees(eventId, event.attendees, session);

      if (totalAttendees >= event.capacity) {
        if (shouldManageSession) await session.abortTransaction();
        return { success: false, message: 'Event is still at capacity' };
      }
    }

    // Get the first person on the waitlist (FIFO)
    let nextInLine = await EventRegistration.findOne({
      eventId,
      status: 'waitlisted'
    })
    .sort({ waitlistedAt: 1 })
    .session(session);

    if (!nextInLine) {
      if (shouldManageSession) await session.abortTransaction();
      return { success: false, message: 'No one on the waitlist' };
    }

    // For paid events, check if the next person still has sufficient balance
    if (event.price && event.price > 0) {
      const userRecord = await User.findOne({ email: nextInLine.email.toLowerCase() }).session(session);
      
      if (!userRecord) {
        // User not found - remove from waitlist and try next person
        nextInLine.status = 'cancelled';
        await nextInLine.save({ session });
        
        // Commit this transaction before recursing
        if (shouldManageSession) {
          await session.commitTransaction();
          session.endSession();
        }
        
        // Recursively try to promote the next person (will create new transaction)
        return await promoteFromWaitlist(eventId, null);
      }

      const userBalance = userRecord.wallet?.balance || 0;
      
      if (userBalance < event.price) {
        // Insufficient balance - permanently remove from waitlist
        nextInLine.status = 'removed_insufficient_balance';
        await nextInLine.save({ session });
        
        console.log(`❌ User ${nextInLine.email} permanently removed from waitlist - insufficient balance (has ${userBalance}, needs ${event.price})`);
        
        // Commit this transaction before recursing
        if (shouldManageSession) {
          await session.commitTransaction();
          session.endSession();
        }
        
        // Try to promote the next person (will create new transaction)
        return await promoteFromWaitlist(eventId, null);
      }

      // Deduct payment for paid event
      if (!userRecord.wallet) {
        userRecord.wallet = { balance: 0, transactions: [] };
      }
      
      userRecord.wallet.balance -= event.price;
      userRecord.wallet.transactions.push({
        type: 'deduction',
        amount: event.price,
        description: `Payment for: ${event.title} (promoted from waitlist)`,
        eventId: event._id,
        createdAt: new Date()
      });
      await userRecord.save({ session });
      
      console.log(`💰 Charged ${event.price} EGP to ${nextInLine.email} for waitlist promotion`);
    }

    // Promote to confirmed
    nextInLine.status = 'confirmed';
    nextInLine.promotedFromWaitlistAt = new Date();
    nextInLine.registeredAt = new Date();
    await nextInLine.save({ session });

    // Add to event attendees array - reuse userRecord if it exists from paid event check
    let finalUserRecord = userRecord; // May already be loaded for paid events
    if (!finalUserRecord) {
      finalUserRecord = await User.findOne({ email: nextInLine.email.toLowerCase() }).session(session);
    }
    
    if (finalUserRecord) {
      await Event.findByIdAndUpdate(eventId, {
        $addToSet: { attendees: finalUserRecord._id }
      }).session(session);

      // Create in-app notification
      await Notification.create([{
        userId: finalUserRecord._id,
        type: 'waitlist_promoted',
        eventId: eventId,
        message: `Great news! A spot opened up and you've been registered for "${event.title}"!`,
        metadata: {
          eventTitle: event.title,
          eventDate: event.startAt,
          promotedAt: new Date(),
          amountCharged: event.price && event.price > 0 ? event.price : 0
        }
      }], { session });
    }

    // Send email notification (async, don't wait)
    sendWaitlistPromotionEmail(
      nextInLine.email, 
      nextInLine.name, 
      event,
      event.price && event.price > 0 ? event.price : null
    ).catch(err => {
      console.error('Failed to send waitlist promotion email:', err);
    });

    if (shouldManageSession) await session.commitTransaction();

    return {
      success: true,
      message: 'Successfully promoted from waitlist',
      promotedUser: {
        name: nextInLine.name,
        email: nextInLine.email
      },
      amountCharged: event.price && event.price > 0 ? event.price : 0
    };

  } catch (error) {
    console.error('Promote from waitlist error:', error);
    if (shouldManageSession) await session.abortTransaction();
    return { success: false, message: 'Error promoting from waitlist' };
  } finally {
    if (shouldManageSession) session.endSession();
  }
}

/**
 * Send email notification when user is promoted from waitlist
 */
async function sendWaitlistPromotionEmail(email, name, event, amountCharged = null) {
  try {
    // Dynamic import to avoid circular dependency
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

    const mailOptions = {
      from: `"GUC Event Loop" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: `🎉 You're In! Spot Available for "${event.title}"`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background-color: #f5f5f5;">
          <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); border-radius: 16px 16px 0 0; padding: 30px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px;">🎉 Great News!</h1>
              <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px;">A spot just opened up!</p>
            </div>
            
            <div style="background: white; padding: 30px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
              <p style="font-size: 16px; color: #333; margin-bottom: 20px;">
                Hi <strong>${name}</strong>,
              </p>
              
              <p style="font-size: 16px; color: #333; margin-bottom: 20px;">
                Someone cancelled their registration, and you were next on the waitlist! 
                <strong>You are now officially registered</strong> for:
              </p>
              
              <div style="background: #f0fdf4; border: 2px solid #10b981; border-radius: 12px; padding: 20px; margin: 20px 0;">
                <h2 style="color: #059669; margin: 0 0 10px 0; font-size: 20px;">${event.title}</h2>
                <p style="color: #333; margin: 5px 0;">📅 <strong>Date:</strong> ${eventDate}</p>
                ${event.location ? `<p style="color: #333; margin: 5px 0;">📍 <strong>Location:</strong> ${event.location}</p>` : ''}
                ${amountCharged ? `<p style="color: #333; margin: 10px 0 5px 0;">💰 <strong>Amount Charged:</strong> ${amountCharged} EGP</p>` : ''}
              </div>
              
              ${amountCharged ? `
              <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px;">
                <p style="margin: 0; color: #92400e; font-size: 14px;">
                  <strong>Payment Processed:</strong> ${amountCharged} EGP has been deducted from your wallet balance.
                </p>
              </div>
              ` : ''}
              
              <p style="font-size: 14px; color: #666; margin-top: 20px;">
                No action needed - you're all set! We'll see you there.
              </p>
              
              <div style="text-align: center; margin-top: 30px;">
                <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/events/${event._id}" 
                   style="display: inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; text-decoration: none; padding: 14px 30px; border-radius: 8px; font-weight: bold; font-size: 16px;">
                  View Event Details
                </a>
              </div>
            </div>
            
            <p style="text-align: center; color: #888; font-size: 12px; margin-top: 20px;">
              GUC Event Loop - Your Campus Event Platform
            </p>
          </div>
        </body>
        </html>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log(`✅ Waitlist promotion email sent to ${email}`);

  } catch (error) {
    console.error('Error sending waitlist promotion email:', error);
    throw error;
  }
}

/**
 * Clear expired waitlists (called by cron job)
 * Removes waitlist entries for events past registration deadline
 */
export async function clearExpiredWaitlists() {
  try {
    const now = new Date();

    // Find events with passed registration deadlines
    const expiredEvents = await Event.find({
      registrationDeadline: { $lt: now },
      // Only check events that might have waitlists (free events)
      $or: [{ price: null }, { price: 0 }, { price: { $exists: false } }]
    }).select('_id title');

    if (expiredEvents.length === 0) {
      return { cleared: 0, events: [] };
    }

    const eventIds = expiredEvents.map(e => e._id);

    // Cancel all waitlisted entries for these events
    const result = await EventRegistration.updateMany(
      {
        eventId: { $in: eventIds },
        status: 'waitlisted'
      },
      {
        $set: { status: 'cancelled' }
      }
    );

    console.log(`🧹 Cleared ${result.modifiedCount} expired waitlist entries from ${expiredEvents.length} events`);

    return {
      cleared: result.modifiedCount,
      events: expiredEvents.map(e => e.title)
    };

  } catch (error) {
    console.error('Clear expired waitlists error:', error);
    throw error;
  }
}

export default {
  joinWaitlist,
  leaveWaitlist,
  getWaitlistPosition,
  getEventWaitlist,
  promoteFromWaitlist,
  clearExpiredWaitlists
};
