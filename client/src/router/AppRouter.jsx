import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Landing from '../pages/Landing';
import Login from '../pages/Login';
import Register from '../pages/Register';
import EventsBrowse from '../pages/EventsBrowse';
import EventDetail from '../pages/EventDetail';
import Dashboard from '../pages/Dashboard';
import MyEvents from '../pages/MyEvents';
import Profile from '../pages/Profile';
import EventCreate from '../pages/EventCreate';
import EventEdit from '../pages/EventEdit';
import EventsManage from '../pages/EventsManage';
import EventAttendees from '../pages/EventAttendees';
import VendorDashboard from '../pages/VendorDashboard';
import VendorEvents from '../pages/VendorEvents';
import AdminDashboard from '../pages/AdminDashboard';
import AdminUsers from '../pages/AdminUsers';
import AdminRoleRequests from '../pages/AdminRoleRequests';
import AdminEvents from '../pages/AdminEvents';
import AdminAccounts from '../pages/AdminAccounts';
import CourtListing from '../components/CourtListing';
import GymSchedule from '../pages/GymSchedule';
import GymScheduleViewer from '../pages/GymScheduleViewer';
import MyRegistrations from '../components/MyRegistrations';
import EventCalendar from '../pages/EventCalendar';
import BazaarsBrowse from '../pages/BazaarsBrowse';
import BazaarApply from '../pages/BazaarApply';
import MyBazaarApplications from '../pages/MyBazaarApplications';
import PlatformBoothApply from '../pages/PlatformBoothApply';
import MyPlatformApplications from '../pages/MyPlatformApplications';
import WorkshopCreate from '../pages/WorkshopCreate';
import MyWorkshops from '../pages/MyWorkshops';

export default function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/events/browse" element={<EventsBrowse />} />
      <Route path="/events/calendar" element={<EventCalendar />} />
      <Route path="/events/:id" element={<EventDetail />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/courts" element={<CourtListing />} />
      <Route path="/gym-schedule" element={<GymSchedule />} />
      <Route path="/gym-schedule-viewer" element={<GymScheduleViewer />} />
      <Route path="/my-events" element={<MyEvents />} />
      <Route path="/my-registrations" element={<MyRegistrations />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/events/create" element={<EventCreate />} />
      <Route path="/events/manage" element={<EventsManage />} />
      <Route path="/events/:id/edit" element={<EventEdit />} />
      <Route path="/events/workshop" element={<WorkshopCreate />} />
  <Route path="/events/my-workshops" element={<MyWorkshops />} />
      <Route path="/events/:id/attendees" element={<EventAttendees />} />
      <Route path="/vendor/dashboard" element={<VendorDashboard />} />
      <Route path="/vendor/events" element={<VendorEvents />} />
      <Route path="/bazaars" element={<BazaarsBrowse />} />
      <Route path="/bazaars/:bazaarId/apply" element={<BazaarApply />} />
      <Route path="/bazaars/my-applications" element={<MyBazaarApplications />} />
      <Route path="/platform-booth/apply" element={<PlatformBoothApply />} />
      <Route path="/platform-booth/my-applications" element={<MyPlatformApplications />} />
      <Route path="/admin/dashboard" element={<AdminDashboard />} />
      <Route path="/admin/users" element={<AdminUsers />} />
      <Route path="/admin/role-requests" element={<AdminRoleRequests />} />
      <Route path="/admin/events" element={<AdminEvents />} />
      <Route path="/admin/admins" element={<AdminAccounts />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}