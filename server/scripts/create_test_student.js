// Helper script: create a verified student user for testing workshop registration
// Usage: node server/scripts/create_test_student.js

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import { User } from '../src/models/User.js';

dotenv.config({ path: './.env' });

const MONGO = process.env.MONGO_URI || 'mongodb://localhost:27017/event-loop';
const JWT_SECRET = process.env.JWT_SECRET || 'devsecret';

async function main() {
  await mongoose.connect(MONGO);
  console.log('Connected to MongoDB');

  const email = 'student.test@student.guc.edu.eg';
  const password = 'StudentPass123';
  const uniId = 'STU123456';

  let user = await User.findOne({ email });
  if (user) {
    console.log('Student already exists. Updating to verified student...');
    user.role = 'student';
    user.isVerified = true;
    user.uniId = uniId;
    user.firstName = user.firstName || 'Test';
    user.lastName = user.lastName || 'Student';
    if (!user.passwordHash) {
      user.passwordHash = await bcrypt.hash(password, 10);
    }
    await user.save();
  } else {
    const passwordHash = await bcrypt.hash(password, 10);
    user = await User.create({
      firstName: 'Test',
      lastName: 'Student',
      email,
      uniId,
      role: 'student',
      passwordHash,
      isVerified: true
    });
    console.log('Created student user.');
  }

  const token = jwt.sign({ 
    id: user._id.toString(), 
    firstName: user.firstName, 
    lastName: user.lastName, 
    uniId: user.uniId, 
    role: user.role 
  }, JWT_SECRET, { expiresIn: '30d' });

  console.log('\n---STUDENT CREDENTIALS---');
  console.log('Email:', email);
  console.log('Password:', password);
  console.log('JWT:', token);
  console.log('User ID:', user._id.toString());
  console.log('\n---NEXT STEPS---');
  console.log('1. Login with these credentials via POST /api/auth/login');
  console.log('2. Or use the JWT directly in Authorization header');
  console.log('3. Register for a workshop via POST /api/events/:workshopId/register');
  console.log('   (Note: You may need to implement the registration endpoint if it doesn\'t exist)');

  await mongoose.disconnect();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
