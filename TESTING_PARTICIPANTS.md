# Testing Workshop Participants Feature

## Prerequisites
- MongoDB running (locally or remote)
- Server running on port 4000
- Client running (if testing via UI)

## Option 1: Quick Test Using Scripts (Recommended)

### Step 1: Create Test Student User

Run this command from the repository root:

```powershell
node .\server\scripts\create_test_student.js
```

This will create (or update) a test student with:
- **Email**: `student.test@student.guc.edu.eg`
- **Password**: `StudentPass123`
- **University ID**: `STU123456`

The script will output the JWT token you can use for testing.

### Step 2: Register Student for a Workshop

You have two options:

#### Option A: Via Postman

1. **Get a Workshop ID**
   - Login as professor (or use professor JWT from previous script)
   - GET `http://localhost:4000/api/events/my-workshops`
   - Copy a workshop `_id` from the response

2. **Register the Student**
   - Method: `POST`
   - URL: `http://localhost:4000/api/events/{workshopId}/register`
   - Headers: None needed (public endpoint)
   - Body (JSON):
   ```json
   {
     "name": "Test Student",
     "email": "student.test@student.guc.edu.eg",
     "universityId": "STU123456",
     "role": "student"
   }
   ```

#### Option B: Create a Quick Registration Script

Create `server/scripts/register_student_for_workshop.js`:

```javascript
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Event } from '../src/models/Event.js';
import { EventRegistration } from '../src/models/EventRegistration.js';

dotenv.config({ path: './.env' });

const MONGO = process.env.MONGO_URI || 'mongodb://localhost:27017/event-loop';

async function main() {
  await mongoose.connect(MONGO);
  console.log('Connected to MongoDB');

  // Get the first workshop
  const workshop = await Event.findOne({ type: 'workshop' }).sort({ createdAt: -1 });
  
  if (!workshop) {
    console.log('No workshops found. Create a workshop first.');
    await mongoose.disconnect();
    return;
  }

  console.log('Found workshop:', workshop.title);
  console.log('Workshop ID:', workshop._id.toString());

  // Register student
  const registration = await EventRegistration.create({
    eventId: workshop._id,
    name: 'Test Student',
    email: 'student.test@student.guc.edu.eg',
    universityId: 'STU123456',
    role: 'student'
  });

  console.log('✓ Student registered successfully!');
  console.log('Registration ID:', registration._id.toString());

  await mongoose.disconnect();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
```

Then run: `node .\server\scripts\register_student_for_workshop.js`

### Step 3: View Participants as Professor

1. **Via Postman**:
   - Method: `GET`
   - URL: `http://localhost:4000/api/events/{workshopId}/attendees`
   - Headers:
     ```
     Authorization: Bearer {professor-jwt-token}
     ```

2. **Via UI**:
   - Login as professor
   - Go to "My Workshops"
   - Click "Participants" button on any workshop
   - You should see the test student in the list

## Option 2: Full Manual Test via UI

### Step 1: Create Professor Account
1. Register via UI at `/register` or use the professor script
2. Login with professor credentials

### Step 2: Create a Workshop
1. Navigate to professor dashboard
2. Click "Create Workshop"
3. Fill in all required fields
4. Submit the form

### Step 3: Create Student Account
1. Logout from professor account
2. Register as a student at `/register`
   - Use `@student.guc.edu.eg` email
   - Select "Student" role
3. Students are auto-verified, so you can login immediately

### Step 4: Register for Workshop
1. Login as student
2. Browse events or navigate to the workshop
3. Click "Register" button (if registration UI exists)
4. Fill in registration form

### Step 5: View Participants
1. Logout and login as professor
2. Go to "My Workshops"
3. Click "Participants" button
4. See the student in the attendees list

## Expected Results

When viewing participants, you should see:

### Stats Cards:
- **Total Capacity**: The workshop capacity (e.g., 50)
- **Registered**: Number of participants (e.g., 1)
- **Remaining Spots**: Calculated value (e.g., 49)

### Participants Table:
| # | Name | Email | University ID |
|---|------|-------|---------------|
| 1 | Test Student | student.test@student.guc.edu.eg | STU123456 |

## Troubleshooting

### Issue: "You do not own this workshop"
- Make sure you're using the JWT of the professor who created the workshop
- Check that the workshop's `createdBy` field matches your professor user ID

### Issue: "Event not found"
- Verify the workshop ID is correct
- Check that the workshop exists in the database

### Issue: "Registration deadline has passed"
- Update the workshop's `registrationDeadline` to a future date
- Use PATCH `/api/events/{workshopId}` to update

### Issue: "Event is at full capacity"
- The workshop has reached its capacity limit
- Either increase capacity or remove some registrations

## Additional Test Scenarios

### Test Multiple Students
Repeat the registration with different emails:
```json
{
  "name": "Alice Smith",
  "email": "alice.smith@student.guc.edu.eg",
  "universityId": "STU111111",
  "role": "student"
}
```

### Test Capacity Limits
1. Create a workshop with capacity: 2
2. Register 2 students
3. Try to register a 3rd student - should fail with capacity error
4. Check participants page shows "0 Remaining Spots"

### Test Authorization
1. Create two professor accounts
2. Professor A creates a workshop
3. Try to view participants as Professor B - should get 403 error

### Test Empty State
- View participants for a workshop with no registrations
- Should see "No participants have registered yet."

## API Reference

### Get Workshop Attendees
```
GET /api/events/:id/attendees
Authorization: Bearer {jwt-token}

Response:
{
  "eventId": "6723abc...",
  "eventTitle": "Introduction to React",
  "capacity": 50,
  "attendeeCount": 1,
  "remainingSpots": 49,
  "attendees": [
    {
      "_id": "6723def...",
      "firstName": "Test",
      "lastName": "Student",
      "email": "student.test@student.guc.edu.eg",
      "uniId": "STU123456"
    }
  ]
}
```

### Register for Event
```
POST /api/events/:eventId/register
Content-Type: application/json

Body:
{
  "name": "Test Student",
  "email": "student.test@student.guc.edu.eg",
  "universityId": "STU123456",
  "role": "student"
}

Response:
{
  "message": "Successfully registered for the event",
  "registration": {
    "id": "6723xyz...",
    "eventId": "6723abc...",
    "name": "Test Student",
    "email": "student.test@student.guc.edu.eg",
    "universityId": "STU123456",
    "role": "student",
    "registeredAt": "2025-11-10T10:30:00.000Z",
    "status": "confirmed"
  }
}
```
