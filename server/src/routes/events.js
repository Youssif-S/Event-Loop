import express from "express";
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
  acceptWorkshop,
  rejectWorkshop,
  requestEdits
} from "../controllers/eventController.js";
import { requireAuth, requireRoles } from "../middleware/auth.js";

const router = express.Router();

router.get('/', listEvents);
router.get('/bazaars/upcoming', requireAuth, requireRoles('vendor'), listUpcomingBazaars);
router.post('/', requireAuth, requireRoles('event_office','admin','professor'), createEvent);
router.post('/workshop', requireAuth, requireRoles('professor'), createWorkshop);
router.get('/my-workshops', requireAuth, getMyWorkshops);
router.get('/workshops/pending', requireAuth, requireRoles('event_office', 'admin'), getPendingWorkshops);
router.patch('/workshops/:id/accept', requireAuth, requireRoles('event_office', 'admin'), acceptWorkshop);
router.patch('/workshops/:id/reject', requireAuth, requireRoles('event_office', 'admin'), rejectWorkshop);
router.patch('/workshops/:id/request-edits', requireAuth, requireRoles('event_office', 'admin'), requestEdits);
router.get('/:id', getEvent);
router.patch('/:id', requireAuth, updateEvent);
router.delete('/:id', requireAuth, requireRoles('event_office','admin'), deleteEvent);

export default router;
