# 🔒 Role-Based Event Restrictions Feature

## Overview
Events Office and Admin staff can now restrict events to specific user roles. This allows precise control over who can view and register for events based on their role (student, staff, TA, professor, vendor).

## Feature Details

### Allowed Roles
Events can be restricted to one or more of the following roles:
- `student` - University students
- `staff` - University staff members
- `ta` - Teaching Assistants
- `professor` - Professors/Faculty
- `vendor` - External vendors

### How It Works

#### Open Events (Default)
- If `allowedRoles` is **empty** or **not set**, the event is **open to all roles**
- Everyone can view and register (subject to other restrictions like capacity, etc.)

#### Restricted Events
- If `allowedRoles` contains specific roles, **only those roles** can:
  - View the event in listings
  - Access the event detail page
  - Register for the event

#### Privileged Access
The following roles can **always** view and manage all events regardless of restrictions:
- `admin` - Full access to all events
- `event_office` - Full access to all events
- `professor` - Can view all events (useful for workshop creators)

---

## API Usage

### Creating an Event with Role Restrictions

**Endpoint:** `POST /api/events`  
**Authorization:** Events Office or Admin only

**Request Body:**
```json
{
  "title": "Advanced Programming Workshop",
  "description": "Workshop for CS students only",
  "location": "Lab 3",
  "startAt": "2025-12-15T10:00:00Z",
  "type": "workshop",
  "allowedRoles": ["student"],
  "capacity": 30
}
```

**Example: Event for Staff Only**
```json
{
  "title": "Faculty Training Session",
  "description": "Professional development for staff",
  "location": "Conference Room A",
  "startAt": "2025-12-20T14:00:00Z",
  "type": "other",
  "allowedRoles": ["staff", "professor", "ta"]
}
```

**Example: Open to All (Default)**
```json
{
  "title": "University Bazaar",
  "description": "Open to everyone",
  "location": "Main Plaza",
  "startAt": "2025-12-25T09:00:00Z",
  "type": "bazaar",
  "allowedRoles": []
}
```

### Updating Event Restrictions

**Endpoint:** `PATCH /api/events/:id`  
**Authorization:** Events Office or Admin only

**Request Body:**
```json
{
  "allowedRoles": ["student", "ta"]
}
```

---

## Behavior by User Role

### Students
- **Can see:** Events with no restrictions OR events where `allowedRoles` includes `"student"`
- **Cannot see:** Events restricted to other roles only (staff, professor, etc.)
- **Registration:** Blocked if their role is not in `allowedRoles`

### Staff / TA / Professor
- **Professors:** Can view all events (but can only register if allowed)
- **Staff/TA:** Can see events where their role is included OR no restrictions
- **Registration:** Checked against `allowedRoles`

### Admin / Events Office
- **Can see:** ALL events regardless of restrictions
- **Can manage:** Create, update, delete any event
- **Registration:** Admins and Events Office cannot register for events (system policy)

### Vendors
- **Can see:** Events with no restrictions OR events where `allowedRoles` includes `"vendor"`
- **Registration:** Checked against `allowedRoles`

---

## Frontend Integration

### Event Cards / Lists
Events not matching the user's role will be automatically filtered out from listings.

### Event Detail Page
If a user tries to access a restricted event directly (via URL):
- **403 Forbidden** response with message:
  ```json
  {
    "message": "This event is restricted to specific user roles.",
    "allowedRoles": ["student"]
  }
  ```

### Registration
If a user tries to register for a restricted event:
- **403 Forbidden** response with message:
  ```json
  {
    "message": "This event is restricted to: student, staff",
    "allowedRoles": ["student", "staff"]
  }
  ```

### UI Recommendations

#### Event Creation Form
Add a multi-select dropdown for Events Office:
```jsx
<label>Restrict to Roles (optional)</label>
<select multiple name="allowedRoles">
  <option value="">Open to All</option>
  <option value="student">Students Only</option>
  <option value="staff">Staff Only</option>
  <option value="ta">TAs Only</option>
  <option value="professor">Professors Only</option>
  <option value="vendor">Vendors Only</option>
</select>
<p>Leave empty or select nothing for open access</p>
```

#### Event Display
Show restriction badge on event cards:
```jsx
{event.allowedRoles && event.allowedRoles.length > 0 && (
  <div className="badge badge-warning">
    Restricted to: {event.allowedRoles.join(', ')}
  </div>
)}
```

---

## Use Cases

### 1. Student-Only Workshop
```json
{
  "title": "Intro to Machine Learning",
  "type": "workshop",
  "allowedRoles": ["student"],
  "capacity": 50
}
```
**Result:** Only students can see and register

### 2. Faculty Event
```json
{
  "title": "Research Symposium",
  "type": "conference",
  "allowedRoles": ["professor", "ta"]
}
```
**Result:** Only professors and TAs can view

### 3. Staff Training
```json
{
  "title": "Administrative Workshop",
  "type": "workshop",
  "allowedRoles": ["staff"]
}
```
**Result:** Only staff members can participate

### 4. Mixed Access Event
```json
{
  "title": "Academic Excellence Awards",
  "type": "other",
  "allowedRoles": ["student", "professor", "staff"]
}
```
**Result:** Students, professors, and staff can attend (vendors excluded)

### 5. Open Event (Everyone)
```json
{
  "title": "Holiday Bazaar",
  "type": "bazaar",
  "allowedRoles": []
}
```
**Result:** Everyone can see and participate

---

## Database Schema

### Event Model Addition
```javascript
allowedRoles: [{ 
  type: String, 
  enum: ['student', 'staff', 'ta', 'professor', 'vendor'],
  trim: true 
}]
```

### Validation
- Array of strings
- Each string must be one of the allowed enum values
- Empty array = no restrictions (open to all)
- Null/undefined = same as empty array

---

## Security Considerations

### Access Control Layers

1. **Listing Filter** - Events filtered at query level
2. **Detail View** - Access checked when fetching individual event
3. **Registration** - Role verified before allowing registration
4. **Privileged Override** - Admin/Events Office/Professor can always view

### Bypass Prevention
- Frontend hiding is supplemented by backend validation
- Direct API access is blocked for unauthorized roles
- Database queries filter at source

---

## Testing Checklist

### As Events Office
- ✅ Create event with `allowedRoles: ["student"]`
- ✅ Verify only students can see it in their event list
- ✅ Verify staff/vendors cannot see it
- ✅ Update event to add more roles
- ✅ Verify newly allowed roles can now see it

### As Student
- ✅ View events (should only see open events + student-allowed events)
- ✅ Try to register for student-allowed event → Success
- ✅ Try to access staff-only event directly → 403 Forbidden
- ✅ Try to register for staff-only event → 403 Forbidden

### As Staff
- ✅ View events (should see open events + staff-allowed events)
- ✅ Cannot see student-only events
- ✅ Can register for staff-allowed events

### As Professor
- ✅ Can view all events (privileged access)
- ✅ Registration still checked against allowedRoles
- ✅ Can create workshops

### As Admin
- ✅ Can view all events
- ✅ Can create/update/delete any event
- ✅ Can set/modify allowedRoles on any event

---

## Error Messages

### Viewing Restricted Event
```json
{
  "message": "This event is restricted to specific user roles.",
  "allowedRoles": ["student"]
}
```

### Registering for Restricted Event
```json
{
  "message": "This event is restricted to: student, staff",
  "allowedRoles": ["student", "staff"]
}
```

---

## Migration Notes

### Existing Events
All existing events will have `allowedRoles` as empty array or undefined:
- **Behavior:** All existing events remain **open to everyone**
- **No breaking changes** to current functionality
- Events Office can add restrictions to existing events via update API

### Backwards Compatibility
- ✅ Old events without `allowedRoles` work normally
- ✅ Frontend can safely ignore this field if not implemented yet
- ✅ API accepts `allowedRoles` as optional parameter

---

## Future Enhancements

### Potential Features
1. **Department Restrictions** - Restrict to specific departments/faculties
2. **Year Level Restrictions** - For students (e.g., "3rd year and above")
3. **Combined Restrictions** - Role + Department + Year
4. **Invitation-Only Events** - Restrict to specific user IDs
5. **Application-Based Access** - Request approval to view/register

---

## Implementation Summary

### Files Modified
1. **`/server/src/models/Event.js`**
   - Added `allowedRoles` field to Event schema

2. **`/server/src/controllers/eventController.js`**
   - Updated `createEvent()` - Accept and validate `allowedRoles`
   - Updated `updateEvent()` - Allow updating `allowedRoles`
   - Updated `listEvents()` - Filter events by role
   - Updated `getEvent()` - Check role access
   - Updated `registerForEvent()` - Validate role before registration

### API Changes
- **`POST /api/events`** - Accepts `allowedRoles` array
- **`PATCH /api/events/:id`** - Can update `allowedRoles`
- **`GET /api/events`** - Filters by user role
- **`GET /api/events/:id`** - Returns 403 if role not allowed
- **`POST /api/events/:id/register`** - Returns 403 if role not allowed

---

**Status:** ✅ IMPLEMENTED  
**Date:** November 30, 2025  
**Version:** 1.0
