// Usage (PowerShell): node ./src/scripts/verifyAndAssignRole.js --email=user@guc.edu.eg [--role=professor] [--dry]
// This script verifies a user and assigns them the role from their latest role request
// or an override provided via --role. It then marks the role request completed.
import { connectDB } from '../config/db.js';
import dotenv from 'dotenv';
import { User } from '../models/User.js';
import { RoleRequest } from '../models/RoleRequest.js';

dotenv.config();

function parseArgs() {
  const args = process.argv.slice(2);
  const out = {};
  for (const a of args) {
    const m = a.match(/^--([^=]+)=(.*)$/);
    if (m) out[m[1]] = m[2];
    else if (a === '--dry') out.dry = 'true';
  }
  return out;
}

async function run() {
  await connectDB();
  const { email, role: overrideRole, dry } = parseArgs();
  if (!email) {
    console.error('Missing --email argument');
    process.exit(1);
  }
  const lowerEmail = email.toLowerCase();
  const user = await User.findOne({ email: lowerEmail });
  if (!user) {
    console.error('User not found for email', lowerEmail);
    process.exit(1);
  }

  // Find latest non-completed role request if any
  const reqDoc = await RoleRequest.findOne({ userId: user._id, status: { $in: ['pending','email_sent'] } }).sort({ createdAt: -1 });

  let targetRole = overrideRole;
  if (!targetRole && reqDoc) {
    targetRole = reqDoc.assignedRole || reqDoc.requestedRole;
  }

  if (!targetRole) {
    console.warn('No role request found and no --role override provided. Will only verify the user.');
  }

  console.log('--- Verification Plan ---');
  console.log('User:', user.email);
  console.log('Current role:', user.role);
  console.log('Requested/Assigned role:', reqDoc ? (reqDoc.assignedRole || reqDoc.requestedRole) : 'N/A');
  console.log('Override role:', overrideRole || 'N/A');
  console.log('Final target role:', targetRole || user.role);
  console.log('Dry run:', dry ? 'YES' : 'NO');

  if (dry) {
    console.log('Dry run complete. No changes applied.');
    process.exit(0);
  }

  user.isVerified = true;
  if (targetRole && user.role !== targetRole) {
    user.role = targetRole;
  }
  await user.save();

  if (reqDoc) {
    reqDoc.status = 'completed';
    reqDoc.token = undefined;
    reqDoc.expiresAt = undefined;
    await reqDoc.save();
  }

  console.log('✅ User verified and role assignment applied.');
  console.log('Resulting user role:', user.role);
  process.exit(0);
}

run().catch(err => {
  console.error('Script error:', err);
  process.exit(1);
});