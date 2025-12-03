/**
 * Calendar Synchronization Utilities
 * Generates .ics files and calendar URLs for event export
 */

/**
 * Format date to iCalendar format (YYYYMMDDTHHMMSSZ)
 * @param {Date|string} date - Date to format
 * @returns {string} Formatted date string
 */
const formatDateToICS = (date) => {
  const d = new Date(date);
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
};

/**
 * Escape special characters for iCalendar format
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
const escapeICSText = (text) => {
  if (!text) return '';
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n');
};

/**
 * Generate a unique ID for the event
 * @param {string} eventId - Event ID from database
 * @returns {string} Unique event identifier
 */
const generateUID = (eventId) => {
  return `${eventId}@event-loop.guc.edu.eg`;
};

/**
 * Generate iCalendar (.ics) file content
 * @param {Object} event - Event object with details
 * @param {string} event.id - Unique event identifier
 * @param {string} event.title - Event title
 * @param {string} event.description - Event description
 * @param {string} event.location - Event location
 * @param {string|Date} event.startAt - Event start date/time
 * @param {string|Date} event.endAt - Event end date/time (optional, defaults to startAt + 2 hours)
 * @param {string} event.type - Event type (workshop, trip, bazaar, etc.)
 * @returns {string} iCalendar file content
 */
export const generateICSContent = (event) => {
  const {
    id,
    _id,
    title,
    description = '',
    location = '',
    startAt,
    endAt,
    type = 'event'
  } = event;

  const eventId = id || _id;
  const startDate = new Date(startAt);
  // Default end time is 2 hours after start if not specified
  const endDate = endAt ? new Date(endAt) : new Date(startDate.getTime() + 2 * 60 * 60 * 1000);
  const now = new Date();

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Event-Loop//GUC Events//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${generateUID(eventId)}`,
    `DTSTAMP:${formatDateToICS(now)}`,
    `DTSTART:${formatDateToICS(startDate)}`,
    `DTEND:${formatDateToICS(endDate)}`,
    `SUMMARY:${escapeICSText(title)}`,
    `DESCRIPTION:${escapeICSText(description)}\\n\\nEvent Type: ${type}`,
    `LOCATION:${escapeICSText(location)}`,
    `URL:${window.location.origin}/events/${eventId}`,
    'STATUS:CONFIRMED',
    'SEQUENCE:0',
    // Add reminder 1 day before
    'BEGIN:VALARM',
    'TRIGGER:-P1D',
    'ACTION:DISPLAY',
    `DESCRIPTION:Reminder: ${escapeICSText(title)} is tomorrow!`,
    'END:VALARM',
    // Add reminder 1 hour before
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    `DESCRIPTION:Reminder: ${escapeICSText(title)} starts in 1 hour!`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  return icsContent;
};

/**
 * Download .ics file for an event
 * @param {Object} event - Event object
 */
export const downloadICSFile = (event) => {
  const icsContent = generateICSContent(event);
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  
  // Sanitize filename
  const sanitizedTitle = (event.title || 'event')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .replace(/\s+/g, '_')
    .substring(0, 50);
  
  link.download = `${sanitizedTitle}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  // Clean up
  URL.revokeObjectURL(url);
};

/**
 * Generate Google Calendar URL for adding an event
 * @param {Object} event - Event object
 * @returns {string} Google Calendar URL
 */
export const generateGoogleCalendarUrl = (event) => {
  const {
    id,
    _id,
    title,
    description = '',
    location = '',
    startAt,
    endAt,
    type = 'event'
  } = event;

  const eventId = id || _id;
  const startDate = new Date(startAt);
  const endDate = endAt ? new Date(endAt) : new Date(startDate.getTime() + 2 * 60 * 60 * 1000);

  // Format dates for Google Calendar (YYYYMMDDTHHMMSSZ)
  const formatGoogleDate = (date) => {
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  };

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    details: `${description}\n\nEvent Type: ${type}\nView on Event-Loop: ${window.location.origin}/events/${eventId}`,
    location: location,
    dates: `${formatGoogleDate(startDate)}/${formatGoogleDate(endDate)}`
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

/**
 * Generate Outlook Calendar URL for adding an event
 * @param {Object} event - Event object
 * @returns {string} Outlook Calendar URL
 */
export const generateOutlookCalendarUrl = (event) => {
  const {
    id,
    _id,
    title,
    description = '',
    location = '',
    startAt,
    endAt,
    type = 'event'
  } = event;

  const eventId = id || _id;
  const startDate = new Date(startAt);
  const endDate = endAt ? new Date(endAt) : new Date(startDate.getTime() + 2 * 60 * 60 * 1000);

  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: title,
    body: `${description}\n\nEvent Type: ${type}\nView on Event-Loop: ${window.location.origin}/events/${eventId}`,
    location: location,
    startdt: startDate.toISOString(),
    enddt: endDate.toISOString()
  });

  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
};

/**
 * Generate Yahoo Calendar URL for adding an event
 * @param {Object} event - Event object
 * @returns {string} Yahoo Calendar URL
 */
export const generateYahooCalendarUrl = (event) => {
  const {
    id,
    _id,
    title,
    description = '',
    location = '',
    startAt,
    endAt,
    type = 'event'
  } = event;

  const eventId = id || _id;
  const startDate = new Date(startAt);
  const endDate = endAt ? new Date(endAt) : new Date(startDate.getTime() + 2 * 60 * 60 * 1000);

  // Format dates for Yahoo Calendar (YYYYMMDDTHHMMSS)
  const formatYahooDate = (date) => {
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z/, '');
  };

  const params = new URLSearchParams({
    v: '60',
    title: title,
    desc: `${description}\n\nEvent Type: ${type}\nView on Event-Loop: ${window.location.origin}/events/${eventId}`,
    in_loc: location,
    st: formatYahooDate(startDate),
    et: formatYahooDate(endDate)
  });

  return `https://calendar.yahoo.com/?${params.toString()}`;
};

/**
 * Open calendar in a new window/tab
 * @param {string} url - Calendar URL to open
 */
export const openCalendarUrl = (url) => {
  window.open(url, '_blank', 'noopener,noreferrer');
};

export default {
  generateICSContent,
  downloadICSFile,
  generateGoogleCalendarUrl,
  generateOutlookCalendarUrl,
  generateYahooCalendarUrl,
  openCalendarUrl
};
