# Workshop Approval System - Testing Guide

## Overview
The workshop approval system allows Events Office to review, approve, reject, or request edits for workshops created by professors.

## Architecture

### Backend (✅ Complete)
- **Modified Controllers**: `server/src/controllers/eventController.js`
  - `updateEvent()`: Blocks event_office from editing workshops
  - `deleteEvent()`: Blocks event_office from deleting workshops
  - `getPendingWorkshops()`: Fetches workshops with status "Pending"
  - `approveWorkshop()`: Sets status to "Accepted"
  - `rejectWorkshop()`: Sets status to "Rejected" with optional reason
  - `requestWorkshopEdits()`: Sets needsRevision flag with feedback

- **Model Updates**: `server/src/models/Event.js`
  - Added `rejectionReason` (String)
  - Added `editFeedback` (String)
  - Added `needsRevision` (Boolean, default: false)

- **New Routes**: `server/src/routes/events.js`
  - `GET /api/events/pending-workshops` (event_office, admin)
  - `PATCH /api/events/:id/approve-workshop` (event_office, admin)
  - `PATCH /api/events/:id/reject-workshop` (event_office, admin)
  - `PATCH /api/events/:id/request-edits` (event_office, admin)

### Frontend (✅ Complete)
- **New Component**: `client/src/pages/EventsOfficePendingWorkshops.jsx`
  - Displays all pending workshops with full details
  - Three action buttons: Approve, Request Edits, Reject
  - Modals for rejection reason and edit feedback
  - Statistics showing pending count

- **Dashboard Updates**: `client/src/pages/EventsOfficeDashboard.jsx`
  - Added "Pending Workshops" statistic card (orange theme)
  - Added "Pending Workshops" quick action button with badge
  - Updated responsibilities section

- **Router**: `client/src/router/AppRouter.jsx`
  - Added route: `/events-office/pending-workshops`

## Testing Steps

### 1. Create a Workshop as Professor
1. Login as a professor account
2. Navigate to workshop creation page
3. Fill in workshop details:
   - Title: "Machine Learning Basics"
   - Description: "Introduction to ML concepts"
   - Date & Time: Future date
   - Location: "Lab 101"
   - Professors: Add names
   - Faculty: "Computer Science"
   - Capacity: 30
4. Submit workshop
5. **Expected**: Workshop saved with `pendingApproval = "Pending"`

### 2. View Pending Workshop (Events Office)
1. Logout and login as event_office account
2. Navigate to Events Office Dashboard
3. **Expected**: See "Pending Workshops" card showing count = 1
4. Click on "Pending Workshops" button
5. **Expected**: See the workshop listed with all details

### 3. Test Approve Action
1. On pending workshops page, click "Approve & Publish"
2. Confirm the action
3. **Expected**: 
   - Success alert
   - Workshop disappears from pending list
   - Workshop status = "Accepted"
   - Workshop visible to students in browse events

### 4. Test Reject Action
1. Create another workshop as professor
2. Login as event_office
3. Navigate to pending workshops
4. Click "Reject" button on the workshop
5. Enter rejection reason: "Budget constraints"
6. Click "Reject Workshop"
7. **Expected**:
   - Success alert
   - Workshop disappears from pending list
   - Workshop status = "Rejected"
   - Professor can see rejection reason

### 5. Test Request Edits Action
1. Create another workshop as professor
2. Login as event_office
3. Navigate to pending workshops
4. Click "Request Edits" button
5. Enter feedback: "Please add more details about prerequisites"
6. Click "Send Feedback"
7. **Expected**:
   - Success alert
   - Workshop disappears from pending list
   - Workshop `needsRevision = true`
   - Professor can see feedback and resubmit

### 6. Verify Permission Restrictions
1. Login as event_office
2. Try to navigate to edit page for a pending workshop
3. **Expected**: Cannot edit workshop content, only approve/reject
4. Try to delete a workshop
5. **Expected**: Error message directing to use approval system

## API Endpoints

### Get Pending Workshops
```
GET http://localhost:4000/api/events/pending-workshops
Authorization: Bearer <token>
```

### Approve Workshop
```
PATCH http://localhost:4000/api/events/:id/approve-workshop
Authorization: Bearer <token>
```

### Reject Workshop
```
PATCH http://localhost:4000/api/events/:id/reject-workshop
Authorization: Bearer <token>
Content-Type: application/json

{
  "reason": "Optional rejection reason"
}
```

### Request Edits
```
PATCH http://localhost:4000/api/events/:id/request-edits
Authorization: Bearer <token>
Content-Type: application/json

{
  "feedback": "Required feedback for professor"
}
```

## Features Implemented

✅ **Backend Permission System**
- Events Office cannot edit workshop content
- Events Office cannot delete workshops
- Only approve/reject/request edits allowed

✅ **Approval Workflow**
- Professor creates → Pending status
- Events Office reviews → Approve/Reject/Request Edits
- Approved workshops visible to students
- Rejected workshops stored with reason
- Edit requests stored with feedback

✅ **UI Components**
- Pending workshops list with full details
- Dashboard integration with statistics
- Action buttons with confirmation modals
- Badge showing pending count

✅ **Status Tracking**
- pendingApproval: "Pending", "Accepted", "Rejected"
- needsRevision flag for edit requests
- rejectionReason field for rejection tracking
- editFeedback field for edit request feedback

## Next Steps (Optional Enhancements)

### For Professor Dashboard:
1. Show workshop status indicators
   - Badge: "Pending Approval" (yellow)
   - Badge: "Approved" (green)
   - Badge: "Rejected" (red) with reason
   - Badge: "Needs Revision" (orange) with feedback

2. Allow resubmission after addressing feedback
   - Clear needsRevision flag
   - Reset to "Pending" status
   - Keep edit history

3. Show approval timeline
   - Created date
   - Reviewed date
   - Approved/Rejected date

### For Events Office:
1. Add filtering options
   - By faculty
   - By date range
   - By professor

2. Add sorting options
   - Newest first
   - Oldest first
   - By faculty

3. Add bulk actions
   - Approve multiple workshops
   - Export pending list

## Known Behaviors

1. **Admin Override**: Admin can still edit/delete workshops directly (bypasses approval system)
2. **Professor Edits**: Professors can edit their own pending workshops
3. **Automatic Pending**: All new workshops from professors start as "Pending"
4. **No Email Notifications**: Currently no email sent on approval/rejection (can be added)

## Troubleshooting

### Workshop Not Showing in Pending List
- Check workshop status: should be "Pending"
- Check workshop type: must be "workshop"
- Check user role: must be event_office or admin
- Check token validity

### Cannot Approve Workshop
- Verify user is logged in as event_office
- Check workshop exists and is type "workshop"
- Check for backend errors in server console

### Permission Errors
- Verify token is valid
- Check user role in JWT payload
- Ensure routes have requireRoles middleware

## Success Criteria

✅ Backend implementation complete
✅ Frontend components created
✅ Routes registered and protected
✅ No compilation errors
✅ Permission system enforced
✅ Dashboard integrated
✅ Statistics tracking

**Status**: Ready for testing and deployment!
