import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';

const TA_EMAIL = 'ta@guc.edu.eg';
const STAFF_EMAIL = 'staff@guc.edu.eg';

async function ensureUserWithRole(email, role, defaults) {
  let user = await User.findOne({ email });
  if (!user) {
    const password = process.env.DEFAULT_USER_PASSWORD || 'Password123!';
    const passwordHash = await bcrypt.hash(password, 10);
    user = await User.create({
      email,
      passwordHash,
      role,
      firstName: defaults.firstName,
      lastName: defaults.lastName,
      isVerified: true,
    });
    console.log(`Created ${role} account ${email} with default password.`);
  } else {
    const update = { role };
    if (!user.firstName) update.firstName = defaults.firstName;
    if (!user.lastName) update.lastName = defaults.lastName;
    await User.updateOne({ _id: user._id }, { $set: update });
    console.log(`Updated ${email} to role=${role}.`);
  }
}

async function main() {
  try {
    await connectDB();
    await ensureUserWithRole(TA_EMAIL, 'ta', { firstName: 'Teaching', lastName: 'Assistant' });
    await ensureUserWithRole(STAFF_EMAIL, 'staff', { firstName: 'Campus', lastName: 'Staff' });
  } catch (err) {
    console.error('ensure-roles failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

main();
