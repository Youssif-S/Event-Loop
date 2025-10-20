import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';

async function main() {
  try {
    await connectDB();
    const res = await User.updateMany({}, { $set: { isVerified: true } });
    console.log(`Users matched: ${res.matchedCount ?? res.n}, modified: ${res.modifiedCount ?? res.nModified}`);
  } catch (err) {
    console.error('verify-all-users failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

main();
