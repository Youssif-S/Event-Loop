/**
 * Test Script for Workshop Certificate Feature
 * 
 * This script helps test the certificate of attendance feature by:
 * 1. Creating a test workshop
 * 2. Registering a test user
 * 3. Setting the workshop as completed (past date)
 * 4. Testing certificate request
 * 
 * Usage: node test-certificate-feature.js
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Event } from './src/models/Event.js';
import { User } from './src/models/User.js';
import { generateCertificateHTML } from './src/services/certificateService.js';

dotenv.config();

async function testCertificateFeature() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Find or create a test user
    console.log('\n📝 Looking for test user...');
    let testUser = await User.findOne({ email: 'test@guc.edu.eg' });
    
    if (!testUser) {
      console.log('Creating test user...');
      testUser = await User.create({
        firstName: 'Test',
        lastName: 'Student',
        email: 'test@guc.edu.eg',
        passwordHash: 'hashedpassword123', // Not a real password, just for testing
        role: 'student',
        uniId: 'TEST123',
        isVerified: true
      });
      console.log('✅ Test user created:', testUser.email);
    } else {
      console.log('✅ Test user found:', testUser.email);
    }

    // Create a completed workshop
    console.log('\n🎓 Creating test workshop...');
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 7); // 7 days ago
    
    const endDate = new Date();
    endDate.setDate(endDate.getDate() - 5); // 5 days ago (workshop lasted 2 days)

    const workshop = await Event.create({
      title: 'Test Workshop - React Advanced',
      description: 'An advanced workshop on React development covering hooks, context, and performance optimization.',
      location: 'Building C, Room 301',
      startAt: pastDate,
      endAt: endDate,
      type: 'workshop',
      pendingApproval: 'Accepted',
      professors: ['Dr. Ahmed Hassan', 'Dr. Sarah Mohamed'],
      facultyResponsible: 'Faculty of Media Engineering and Technology',
      attendees: [testUser._id],
      registrationEnabled: true,
      capacity: 30
    });

    console.log('✅ Test workshop created:', workshop.title);
    console.log('   Workshop ID:', workshop._id);
    console.log('   Start Date:', workshop.startAt);
    console.log('   End Date:', workshop.endAt);
    console.log('   Registered Attendees:', workshop.attendees.length);

    // Generate test certificate
    console.log('\n🎨 Generating test certificate...');
    const certificateHTML = generateCertificateHTML({
      attendeeName: `${testUser.firstName} ${testUser.lastName}`,
      workshopTitle: workshop.title,
      startDate: workshop.startAt,
      endDate: workshop.endAt,
      location: workshop.location,
      professors: workshop.professors,
      facultyResponsible: workshop.facultyResponsible
    });

    // Save certificate to file for preview
    const fs = await import('fs');
    const path = await import('path');
    const __dirname = path.dirname(new URL(import.meta.url).pathname);
    const certPath = path.join(__dirname, 'test-certificate.html');
    
    fs.writeFileSync(certPath, certificateHTML);
    console.log('✅ Certificate HTML generated');
    console.log('   Saved to:', certPath);
    console.log('   Open this file in a browser to preview the certificate');

    // Summary
    console.log('\n📋 Test Setup Summary:');
    console.log('━'.repeat(60));
    console.log('✅ Test workshop created and set as completed');
    console.log('✅ Test user registered for the workshop');
    console.log('✅ Certificate HTML generated successfully');
    console.log('\n🧪 To test the API endpoint:');
    console.log('1. Start the server: npm run dev');
    console.log(`2. Login as: ${testUser.email}`);
    console.log(`3. Navigate to: http://localhost:5000/events/${workshop._id}`);
    console.log('4. Click "Get Certificate" button');
    console.log('5. Check your email for the certificate');
    console.log('\n🌐 Or use curl:');
    console.log(`curl -X POST http://localhost:4000/api/events/${workshop._id}/request-certificate \\`);
    console.log(`  -H "Authorization: Bearer YOUR_TOKEN_HERE" \\`);
    console.log(`  -H "Content-Type: application/json"`);
    console.log('\n━'.repeat(60));

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await mongoose.disconnect();
    console.log('\n👋 Disconnected from MongoDB');
  }
}

// Run the test
testCertificateFeature();
