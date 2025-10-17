import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, '.env') });

const deleteAccount = async () => {
  try {
    // Connect to MongoDB
    const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/event-loop';
    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB');

    // Define User schema (minimal)
    const User = mongoose.model('User', new mongoose.Schema({}, { strict: false }));

    // Search for the account
    console.log('\n🔍 Searching for account with email: omar.safwat@student.guc.edu.eg');
    const users = await User.find({ 
      email: { $regex: 'omar.safwat', $options: 'i' } 
    }).select('email role firstName lastName');
    
    console.log(`Found ${users.length} matching account(s):`);
    users.forEach(user => {
      console.log(`  - Email: ${user.email}, Role: ${user.role}, Name: ${user.firstName} ${user.lastName}`);
    });

    if (users.length === 0) {
      console.log('\n❌ No accounts found with that email pattern');
      await mongoose.disconnect();
      process.exit(0);
    }

    // Delete all matching accounts
    console.log('\n🗑️  Deleting account(s)...');
    const result = await User.deleteMany({ 
      email: { $regex: 'omar.safwat', $options: 'i' } 
    });

    console.log(`✅ Successfully deleted ${result.deletedCount} account(s)`);

    // Disconnect
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

deleteAccount();
