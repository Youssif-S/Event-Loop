import cron from 'node-cron';
import { sendEventReminders } from '../controllers/notificationController.js';
import { clearExpiredWaitlists } from '../controllers/waitlistController.js';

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
}
