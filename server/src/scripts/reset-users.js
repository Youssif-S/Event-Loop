import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';

const ADMIN_EMAIL = 'admin@guc.edu.eg';
const PROF_EMAIL = 'professor@landau.guc.edu.eg';

async function ensureProfessor() {
  let prof = await User.findOne({ email: PROF_EMAIL });
  if (!prof) {
    const password = process.env.DEFAULT_PROF_PASSWORD || 'Professor123!';
    const passwordHash = await bcrypt.hash(password, 10);
    prof = await User.create({
      email: PROF_EMAIL,
      passwordHash,
      role: 'professor',
      firstName: 'Professor',
      lastName: 'User',
      isVerified: true,
    });
    console.log(`Created professor account ${PROF_EMAIL} with default password.`);
  } else {
    const update = { role: 'professor' };
    // Ensure required names for professor role
    if (!prof.firstName) update.firstName = 'Professor';
    if (!prof.lastName) update.lastName = 'User';
    await User.updateOne({ _id: prof._id }, { $set: update });
    console.log(`Updated ${PROF_EMAIL} to role=professor.`);
  }
}

async function clearOtherUsers() {
  const res = await User.deleteMany({ email: { $nin: [ADMIN_EMAIL, PROF_EMAIL] } });
  console.log(`Deleted ${res.deletedCount} users (kept ${ADMIN_EMAIL} and ${PROF_EMAIL}).`);
}

async function main() {
  try {
    await connectDB();
    await ensureProfessor();
    await clearOtherUsers();
  } catch (err) {
    console.error('Reset users script failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

main();
