/**
 * Schedule Conflict Detection Utility
 * 
 * Checks for time overlaps between events to warn users about double-booking.
 * Two events are considered conflicting if they overlap by more than 1 minute.
 */

/**
 * Check if two time ranges overlap by more than 1 minute
 * @param {Date} start1 - Start time of first event
 * @param {Date} end1 - End time of first event
 * @param {Date} start2 - Start time of second event
 * @param {Date} end2 - End time of second event
 * @returns {boolean} - True if events overlap by more than 1 minute
 */
export function checkTimeOverlap(start1, end1, start2, end2) {
  // Convert to timestamps for easier comparison
  const s1 = new Date(start1).getTime();
  const e1 = new Date(end1).getTime();
  const s2 = new Date(start2).getTime();
  const e2 = new Date(end2).getTime();

  // Calculate overlap
  const overlapStart = Math.max(s1, s2);
  const overlapEnd = Math.min(e1, e2);
  
  // Check if there's an overlap greater than 1 minute (60000 ms)
  const overlapDuration = overlapEnd - overlapStart;
  return overlapDuration > 60000; // More than 1 minute overlap
}

/**
 * Get default end time if event doesn't have one
 * Assumes 2-hour duration as default
 * @param {Date} startAt - Event start time
 * @returns {Date} - Estimated end time
 */
export function getDefaultEndTime(startAt) {
  const endTime = new Date(startAt);
  endTime.setHours(endTime.getHours() + 2); // Default 2-hour duration
  return endTime;
}

/**
 * Check if a target event conflicts with any events in a list
 * @param {Object} targetEvent - The event user wants to register for
 * @param {Array} registeredEvents - List of events user is already registered for
 * @returns {Array} - List of conflicting events with details
 */
export function findConflictingEvents(targetEvent, registeredEvents) {
  const conflicts = [];
  
  const targetStart = new Date(targetEvent.startAt);
  const targetEnd = targetEvent.endAt 
    ? new Date(targetEvent.endAt) 
    : getDefaultEndTime(targetStart);

  for (const event of registeredEvents) {
    // Skip if same event
    if (event._id.toString() === targetEvent._id.toString()) {
      continue;
    }

    const eventStart = new Date(event.startAt);
    const eventEnd = event.endAt 
      ? new Date(event.endAt) 
      : getDefaultEndTime(eventStart);

    if (checkTimeOverlap(targetStart, targetEnd, eventStart, eventEnd)) {
      conflicts.push({
        _id: event._id,
        title: event.title,
        startAt: event.startAt,
        endAt: event.endAt || eventEnd,
        location: event.location,
        type: event.type
      });
    }
  }

  return conflicts;
}

export default {
  checkTimeOverlap,
  getDefaultEndTime,
  findConflictingEvents
};
