import cron from 'node-cron';
import { sendEventReminders } from '../controllers/notificationController.js';
import { clearExpiredWaitlists } from '../controllers/waitlistController.js';
import { expireOldListings } from '../controllers/ticketTransferController.js';

export function startNotificationScheduler() {
  console.log('[Notification Scheduler] starting (every 10 minutes)');
  
  // Run immediately on startup to catch any pending reminders
  console.log('[Notification Scheduler] running initial check...');
  sendEventReminders()
    .then(sent => console.log(`[Notification Scheduler] initial check completed - total reminders created: ${sent}`))
    .catch(err => console.error('[Notification Scheduler] initial check error', err));
  
  // Run every 10 minutes for more frequent checks
  cron.schedule('*/10 * * * *', async () => {
    console.log('[Notification Scheduler] running sendEventReminders check...');
    try {
      const sent = await sendEventReminders();
      console.log(`[Notification Scheduler] completed - total reminders created: ${sent}`);
    } catch (err) {
      console.error('[Notification Scheduler] error', err);
    }
  }, { scheduled: true });

  // Clear expired waitlists every hour
  cron.schedule('0 * * * *', async () => {
    console.log('[Waitlist Cleanup] running clearExpiredWaitlists...');
    try {
      const result = await clearExpiredWaitlists();
      console.log(`[Waitlist Cleanup] completed - cleared ${result.cleared} entries`);
    } catch (err) {
      console.error('[Waitlist Cleanup] error', err);
    }
  }, { scheduled: true });

  // Expire ticket listings for events starting within 1 hour - run every 15 minutes
  cron.schedule('*/15 * * * *', async () => {
    console.log('[Ticket Listings] checking for expired listings...');
    try {
      const result = await expireOldListings();
      if (result.expiredCount > 0) {
        console.log(`[Ticket Listings] expired ${result.expiredCount} listings`);
      }
    } catch (err) {
      console.error('[Ticket Listings] error', err);
    }
  }, { scheduled: true });
}
