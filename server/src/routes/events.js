import express from 'express';
import { 
  listEvents, 
  getEvent, 
  createEvent, 
  updateEvent, 
  deleteEvent, 
  listUpcomingBazaars, 
  createWorkshop, 
  getMyWorkshops,
  getPendingWorkshops,
  approveWorkshop,
  rejectWorkshop,
  requestWorkshopEdits,
  archiveEvent,
  unarchiveEvent,
  registerForEvent,
  unregisterFromEvent,
  getMyEventRegistrations,
  rateEvent,
  addComment,
  getComments,
  deleteComment,
  requestCertificate,
  exportEventAttendees
} from '../controllers/eventController.js';
import { requireAuth, requireRoles, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', optionalAuth, listEvents);
router.get('/bazaars/upcoming', requireAuth, requireRoles('vendor'), listUpcomingBazaars);
router.get('/pending-workshops', requireAuth, requireRoles('event_office', 'admin'), getPendingWorkshops);
router.post('/', requireAuth, requireRoles('event_office','admin','professor'), createEvent);
router.post('/workshop', requireAuth, requireRoles('professor'), createWorkshop);
router.get('/my-workshops', requireAuth, getMyWorkshops);
router.get('/workshops/pending', requireAuth, requireRoles('event_office', 'admin'), getPendingWorkshops);
// Place specific routes BEFORE dynamic ':id' to avoid shadowing
router.get('/my-registrations', requireAuth, getMyEventRegistrations);
router.get('/:id', optionalAuth, getEvent);
router.patch('/:id', requireAuth, updateEvent);
router.patch('/:id/approve-workshop', requireAuth, requireRoles('event_office', 'admin'), approveWorkshop);
router.patch('/:id/reject-workshop', requireAuth, requireRoles('event_office', 'admin'), rejectWorkshop);
router.patch('/:id/request-edits', requireAuth, requireRoles('event_office', 'admin'), requestWorkshopEdits);
router.patch('/:id/archive', requireAuth, requireRoles('event_office', 'admin'), archiveEvent);
router.patch('/:id/unarchive', requireAuth, requireRoles('event_office', 'admin'), unarchiveEvent);
router.post('/:id/register', requireAuth, registerForEvent);
router.post('/:id/unregister', requireAuth, unregisterFromEvent);
router.post('/:id/rate', requireAuth, rateEvent);
router.post('/:id/comment', requireAuth, addComment);
router.get('/:id/comments', getComments);
router.delete('/:id/comments/:commentId', requireAuth, deleteComment);
router.post('/:id/request-certificate', requireAuth, requestCertificate);
router.get('/:id/export-attendees', requireAuth, requireRoles('event_office', 'admin'), exportEventAttendees);
router.delete('/:id', requireAuth, requireRoles('event_office','admin'), deleteEvent);

export default router;

