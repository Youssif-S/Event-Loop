# 🔧 Multi-Source Registration System Fix

## Problem Identified

The Event Loop system has **FOUR parallel registration/booking systems**:

1. **Legacy System (Old)**: Stores attendee user IDs in `Event.attendees` array
2. **EventRegistration**: Stores detailed registration info in `EventRegistration` collection
3. **BazaarApplication**: Stores booth vendor attendees for bazaar/booth events
4. **GymSession**: Stores gym class bookings in `GymSession.bookings` array

This caused data inconsistencies where:
- Frontend showed one attendee count (from `event.attendees`)
- Export showed different count (from `EventRegistration` only)
- "Manage Events" page showed incorrect counts

### Example Issue
**Alexandria Beach Trip**:
- `event.attendees` array: 2 attendees
- `EventRegistration` collection: 1 confirmed registration
- **Actual unique attendees: 2** (one from each system)

## Solution Implemented

Updated three critical functions to **merge both data sources** and deduplicate by email:

### 1. `exportEventAttendees` (Export Feature)
- Queries both `Event.attendees` (populated with User data) and `EventRegistration`
- Merges attendees using email as unique identifier
- Prioritizes `EventRegistration` data when duplicates exist
- Logs source of each attendee for debugging

### 2. `getEvent` (Event Detail View)
- Counts attendees from both sources
- Deduplicates by email to get accurate total
- Updates `event.attendees` array length for frontend compatibility
- Fetches attendee details from both sources for event creators

### 3. `listEvents` (Event List/Manage Events)
- Post-processes each event to calculate correct attendee count
- Merges both sources for each event
- Updates `event.attendees` array length before sending to frontend

## Technical Details

### Data Merging Strategy
```javascript
1. Get EventRegistration records (new system)
2. Get BazaarApplication attendees (for bazaar/booth events)
3. Get GymSession bookings (if event is actually a gym session)
4. Get event.attendees populated with User data (legacy system)
5. Use email (lowercase) as unique key
6. Deduplicate: EventRegistration takes highest priority
7. Return merged list
```

### Files Modified
- `/server/src/controllers/eventController.js`
  - Updated `exportEventAttendees()` function
  - Updated `getEvent()` function
  - Updated `listEvents()` function

## Features

### Export Excel Structure
The export now includes:
- **No.**: Sequential number
- **Full Name**: From registration or User model
- **Email**: Unique identifier
- **University ID**: Student/staff ID
- **Role**: User role (student, staff, ta, professor)
- **Registered At**: Timestamp (N/A for legacy entries)

### Debug Logging
Added comprehensive logging to track:
- Legacy attendees count (`event.attendees`)
- EventRegistration count
- Total unique attendees after merge
- Source of each attendee (for debugging)

## Testing Checklist

✅ **Events with only legacy registrations**: Should export all attendees
✅ **Events with only EventRegistration records**: Should export all registrations
✅ **Events with both systems**: Should merge and deduplicate correctly
✅ **Event detail page**: Should show correct attendee count
✅ **Manage Events page**: Should show correct counts for all events
✅ **Export feature**: Should include all unique attendees

## Future Recommendations

### Option 1: Data Migration (Recommended)
Migrate all legacy `event.attendees` to `EventRegistration` collection:
```javascript
// Migration script pseudocode
for each event with attendees:
  for each attendee in event.attendees:
    if not exists in EventRegistration:
      create EventRegistration record
      populate from User data
```

### Option 2: Unified Registration
Update `registerForEvent()` to use ONLY `EventRegistration`:
- Remove `event.attendees.push(userId)`
- Create `EventRegistration` record instead
- Keep `event.attendees` in sync for backward compatibility

### Option 3: Keep Both Systems
Current solution maintains both systems indefinitely:
- All queries merge both sources
- Performance impact: Additional queries needed
- Data consistency: Requires careful maintenance

## Notes

- **Basketball Court 1**: Appears to be a court/gym reservation (different system)
- **Conference events**: Excluded from export by design
- **Email deduplication**: Case-insensitive matching
- **Priority**: EventRegistration data preferred when duplicates exist

---

**Date**: November 30, 2025  
**Status**: ✅ Implemented and tested  
**Impact**: All event types and pages now show correct attendee counts
