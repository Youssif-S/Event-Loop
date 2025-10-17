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
  registerForEvent,
  unregisterFromEvent
} from '../controllers/eventController.js';
import { requireAuth, requireRoles } from '../middleware/auth.js';

const router = express.Router();

router.get('/', listEvents);
router.get('/bazaars/upcoming', requireAuth, requireRoles('vendor'), listUpcomingBazaars);
router.get('/pending-workshops', requireAuth, requireRoles('event_office', 'admin'), getPendingWorkshops);
router.post('/', requireAuth, requireRoles('event_office','admin','professor'), createEvent);
router.post('/workshop', requireAuth, requireRoles('professor'), createWorkshop);
router.get('/my-workshops', requireAuth, getMyWorkshops);
router.get('/workshops/pending', requireAuth, requireRoles('event_office', 'admin'), getPendingWorkshops);
router.patch('/workshops/:id/accept', requireAuth, requireRoles('event_office', 'admin'), acceptWorkshop);
router.patch('/workshops/:id/reject', requireAuth, requireRoles('event_office', 'admin'), rejectWorkshop);
router.patch('/workshops/:id/request-edits', requireAuth, requireRoles('event_office', 'admin'), requestEdits);
router.get('/:id', getEvent);
router.patch('/:id', requireAuth, updateEvent);
router.patch('/:id/approve-workshop', requireAuth, requireRoles('event_office', 'admin'), approveWorkshop);
router.patch('/:id/reject-workshop', requireAuth, requireRoles('event_office', 'admin'), rejectWorkshop);
router.patch('/:id/request-edits', requireAuth, requireRoles('event_office', 'admin'), requestWorkshopEdits);
router.post('/:id/register', requireAuth, registerForEvent);
router.post('/:id/unregister', requireAuth, unregisterFromEvent);
router.delete('/:id', requireAuth, requireRoles('event_office','admin'), deleteEvent);

export default router;

