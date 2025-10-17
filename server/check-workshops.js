import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
dotenv.config({ path: join(__dirname, '.env') });

const checkWorkshops = async () => {
  try {
    // Connect to MongoDB
    const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/event-loop';
    await mongoose.connect(uri);
    console.log('✅ Connected to MongoDB\n');

    // Define Event schema (minimal)
    const Event = mongoose.model('Event', new mongoose.Schema({}, { strict: false }));

    // Find all workshops
    console.log('🔍 Searching for all workshops...\n');
    const workshops = await Event.find({ type: 'workshop' })
      .select('title pendingApproval needsRevision rejectionReason editFeedback createdBy')
      .sort({ createdAt: -1 })
      .limit(10);
    
    console.log(`Found ${workshops.length} workshop(s):\n`);
    
    workshops.forEach((workshop, index) => {
      console.log(`--- Workshop ${index + 1} ---`);
      console.log(`Title: ${workshop.title}`);
      console.log(`Status: ${workshop.pendingApproval || 'N/A'}`);
      console.log(`Needs Revision: ${workshop.needsRevision || false}`);
      console.log(`Created By: ${workshop.createdBy?.email || 'Unknown'}`);
      if (workshop.rejectionReason) {
        console.log(`❌ Rejection Reason: ${workshop.rejectionReason}`);
      }
      if (workshop.editFeedback) {
        console.log(`📝 Edit Feedback: ${workshop.editFeedback}`);
      }
      console.log('');
    });

    // Disconnect
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
    process.exit(0);

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
};

checkWorkshops();
