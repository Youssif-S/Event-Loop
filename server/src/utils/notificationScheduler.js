import cron from 'node-cron';
import { sendEventReminders } from '../controllers/notificationController.js';

export function startNotificationScheduler() {
  console.log('[Notification Scheduler] starting (every 15 minutes)');
  // run every 15 minutes
  cron.schedule('*/15 * * * *', async () => {
    console.log('[Notification Scheduler] running sendEventReminders check...');
    try {
      const sent = await sendEventReminders();
      console.log(`[Notification Scheduler] completed - total reminders created: ${sent}`);
    } catch (err) {
      console.error('[Notification Scheduler] error', err);
    }
  }, { scheduled: true });
}
