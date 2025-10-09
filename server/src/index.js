import dotenv from 'dotenv';
dotenv.config();
import app from './app.js';
import { connectDB } from './config/db.js';
import { User } from './models/User.js';
import { Event } from './models/Event.js';
import bcrypt from 'bcryptjs';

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
  // seed some sample events if none exist so client can view upcoming events during development
  try {
    const count = await Event.countDocuments();
    if (count === 0) {
      const now = new Date();
      const sampleEvents = [
        {
          title: 'Guest Lecture: AI Ethics',
          description: 'A talk about ethical considerations in AI.',
          location: 'Auditorium A',
          startAt: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 7), // in 7 days
          type: 'lecture'
        },
        {
          title: 'Workshop: Node.js Basics',
          description: 'Hands-on workshop for beginners.',
          location: 'Lab 2',
          startAt: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 1), // in 1 day
          type: 'workshop'
        }
      ];
      await Event.create(sampleEvents);
      console.log('Seeded sample events');
    }
  } catch (err) {
    console.warn('Failed to seed events:', err.message);
  }
  app.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
  });
}
bootstrap();