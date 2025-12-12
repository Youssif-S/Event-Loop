import express from 'express';
import morgan from 'morgan';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import eventsRoutes from './routes/events.js';
import bazaarApplicationRoutes from './routes/bazaarApplications.js';
import platformBoothRoutes from './routes/platformBooth.js';
import courtsRoutes from './routes/courts.js';
import loyaltyProgramRoutes from './routes/loyaltyProgram.js';
import vendorPollRoutes from './routes/vendorPollRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import path from 'path';
import { fileURLToPath } from 'url';
import gymSessionRouter from './routes/GymSessionRouter.js';
import { GymSession } from './models/GymSession.js';
import notificationRoutes from './routes/notifications.js'; // added
import vendorAttendeeIdRoutes from './routes/vendorAttendeeIds.js';
import bazaarRoutes from './routes/bazaars.js';
import userRoutes from './routes/userRoutes.js';
import registrationRoutes from './routes/registrationRoutes.js';
import waitlistRoutes from './routes/waitlistRoutes.js';
import ticketTransferRoutes from './routes/ticketTransferRoutes.js';
import vendorPaymentsRouter from './routes/vendorPayments.js';
import stripeRoutes from './routes/stripeRoutes.js';

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(morgan('dev'));
app.use(express.json());
// Enable CORS for the test client running on port 5000
// Enable CORS. During development allow any localhost origin (different dev ports)
const clientOrigin = process.env.CLIENT_ORIGIN;
const isLocalhostOrigin = (origin) => {
  if (!origin) return true; // allow non-browser tools like curl/postman
  try {
    const u = new URL(origin);
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') return true;
  } catch (err) {
    // if origin is malformed, deny by default
  }
  return false;
};

app.use(cors({
  origin: (origin, callback) => {
    // allow explicit CLIENT_ORIGIN
    if (clientOrigin && origin === clientOrigin) return callback(null, true);
    // in development accept any localhost origin (handles Vite using alternate ports)
    if (process.env.NODE_ENV !== 'production' && isLocalhostOrigin(origin)) return callback(null, true);
    // deny by default
    return callback(new Error('CORS not allowed'), false);
  },
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use('/api/auth', authRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api', bazaarApplicationRoutes);
app.use('/api', platformBoothRoutes);
app.use('/api/courts', courtsRoutes);
app.use('/api/sessions', gymSessionRouter);
app.use('/api/loyalty-program', loyaltyProgramRoutes);
app.use('/api/notifications', notificationRoutes); // added
app.use('/api/vendor-attendee-ids', vendorAttendeeIdRoutes);
app.use('/api/bazaars', bazaarRoutes);
app.use('/api/bazaar-applications', bazaarApplicationRoutes);
app.use('/uploads', express.static('uploads'));
app.use('/api/notifications', notificationRoutes);
app.use('/api/users', userRoutes);
app.use('/api/registrations', registrationRoutes);
app.use('/api/waitlist', waitlistRoutes);
app.use('/api/ticket-transfer', ticketTransferRoutes);
app.use('/api/vendor/payment', vendorPaymentsRouter);
app.use('/api/stripe', stripeRoutes);
app.use('/api/vendor-polls', vendorPollRoutes);
app.use('/api/documents', documentRoutes);

// TEMP: Seed mock gym sessions for quick testing
app.post('/api/sessions/seed', async (req, res) => {
  try {
    const now = new Date();
    const body = req.body || {};
    const year = Number.isFinite(+body.year) ? +body.year : now.getFullYear();
    const month = Number.isFinite(+body.month) ? +body.month : (now.getMonth() + 1); // 1-12
    const reset = !!body.reset;

    const monthStart = new Date(year, month - 1, 1);
    const monthEnd = new Date(year, month, 1);

    if (reset) {
      await GymSession.deleteMany({ date: { $gte: monthStart, $lt: monthEnd } });
    }

    const mk = (name, type, day, startTime, endTime) => ({
      name,
      type,
      date: new Date(year, month - 1, day),
      startTime,
      endTime,
      bookings: []
    });

    const docs = [
      mk('Yoga', 'Mind-Body', 2, '10:00', '11:00'),
      mk('Pilates', 'Mind-Body', 3, '12:00', '13:00'),
      mk('Aerobics', 'Cardio', 5, '09:00', '10:00'),
      mk('Zumba', 'Dance', 8, '17:00', '18:00'),
      mk('Cross Circuit', 'HIIT', 12, '18:00', '19:00'),
      mk('Kick-boxing', 'Combat', 16, '19:00', '20:00'),
      mk('Yoga', 'Mind-Body', 20, '08:00', '09:00'),
      mk('Zumba', 'Dance', 22, '16:00', '17:00')
    ];

    const inserted = await GymSession.insertMany(docs);
    return res.status(201).json({
      message: 'Seeded gym sessions',
      seeded: inserted.length,
      month,
      year
    });
  } catch (err) {
    console.error('Seed error:', err);
    return res.status(500).json({ message: err.message || 'Seed failed' });
  }
});

// Serve client in production
if (process.env.NODE_ENV === 'production') {
  const clientDist = path.resolve(__dirname, '../../client/dist');
  app.use(express.static(clientDist));
  // Catch-all for client-side routes (exclude API)
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Not found
app.use((req, res, next) => {
  res.status(404).json({ message: 'Not Found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Server Error' });
});

// Mount other routers

export default app;