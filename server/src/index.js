import dotenv from 'dotenv';
dotenv.config();
import app from './app.js';
import { connectDB } from './config/db.js';
import { User } from './models/User.js';
import { Event } from './models/Event.js';
import bcrypt from 'bcryptjs';
import { startNotificationScheduler } from './utils/notificationScheduler.js'; // added

const PORT = process.env.PORT || 4000;

async function bootstrap() {
  await connectDB();
  // seed base admin if env vars provided
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    const existing = await User.findOne({ email: adminEmail.toLowerCase() });
    if (!existing) {
      const passwordHash = await bcrypt.hash(adminPassword, 10);
      await User.create({ email: adminEmail.toLowerCase(), passwordHash, role: 'admin' });
      console.log('Seeded base admin:', adminEmail);
    }
  }
  // Start notification scheduler (safe no-op if scheduler not configured)
  try {
    startNotificationScheduler();
    console.log('🔔 Notification scheduler started');
  } catch (err) {
    console.error('❌ Failed to start notification scheduler:', err);
  }
  app.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
  });
}

bootstrap();