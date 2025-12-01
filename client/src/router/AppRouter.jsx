import React from 'react';
<<<<<<< HEAD
import { Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayoutOutlet from './DashboardLayoutOutlet';
import MainLayoutOutlet from './MainLayoutOutlet';
=======
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a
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
import VendorProfile from '../pages/VendorProfile';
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
import VendorBazaarApply from '../pages/VendorBazaarApply';
import VendorPlatformApply from '../pages/VendorPlatformApply';
import VendorApplications from '../pages/VendorApplications';
import VendorLoyaltyApply from '../pages/VendorLoyaltyApply';
import VendorLoyaltyStatus from '../pages/VendorLoyaltyStatus';
import LoyaltyProgramsBrowse from '../pages/LoyaltyProgramsBrowse';
import AdminBazaarApplications from '../pages/AdminBazaarApplications';
import AdminPlatformApplications from '../pages/AdminPlatformApplications';
import AdminLoyaltyApplications from '../pages/AdminLoyaltyApplications';
import EventsOfficeDashboard from '../pages/EventsOfficeDashboard';
import EventsOfficeEvents from '../pages/EventsOfficeEvents';
import EventsOfficePlatformApplications from '../pages/EventsOfficePlatformApplications';
import EventsOfficeBazaarApplications from '../pages/EventsOfficeBazaarApplications';
import EventsOfficePendingWorkshops from '../pages/EventsOfficePendingWorkshops';
import EventsOfficeLoyaltyApplications from '../pages/EventsOfficeLoyaltyApplications';
import GymSessionsManage from '../pages/GymSessionsManage';
import EventsAttendeeReport from '../pages/EventsAttendeeReport';
import VendorPolls from '../pages/VendorPolls';
import VendorPollCreate from '../pages/VendorPollCreate';
import VendorPollsManage from '../pages/VendorPollsManage';
import EventsRevenueReport from '../pages/EventsRevenueReport';
import ProtectedRoute from '../components/ProtectedRoute.jsx';
import NotificationsPage from '../pages/NotificationsPage';
import ErrorBoundary from '../components/ErrorBoundary';
import VendorPayments from '../pages/VendorPayments';
import Wallet from '../pages/Wallet';

import MainLayout from '../components/layout/MainLayout';
import DashboardLayout from '../components/layout/DashboardLayout';

const MainLayoutOutlet = () => (
  <MainLayout>
    <Outlet />
  </MainLayout>
);

const DashboardLayoutOutlet = () => (
  <DashboardLayout>
    <Outlet />
  </DashboardLayout>
);

export default function AppRouter() {
  return (
    <Routes>
<<<<<<< HEAD
      {/* LANDING PAGE - This is the homepage before login */}
      <Route path="/" element={<Landing />} />

      {/* Auth Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Public Routes with MainLayout */}
      <Route element={<MainLayoutOutlet />}>
        <Route path="/events/browse" element={<EventsBrowse />} />
        <Route path="/events/calendar" element={<EventCalendar />} />
        <Route path="/events/:id" element={<EventDetail />} />
        <Route path="/loyalty-programs" element={<LoyaltyProgramsBrowse />} />
      </Route>

      {/* Dashboard Routes - DashboardLayout */}
      <Route element={<DashboardLayoutOutlet />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/courts" element={<CourtListing />} />
        <Route path="/gym-schedule" element={<GymSchedule />} />
        <Route path="/gym-schedule-viewer" element={<GymScheduleViewer />} />
        <Route path="/my-events" element={<MyEvents />} />
        <Route path="/my-registrations" element={<MyRegistrations />} />
        <Route path="/profile" element={<Profile />} />
=======
      {/* Public Routes - MainLayout */}
      <Route element={<MainLayoutOutlet />}>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/events/browse" element={<EventsBrowse />} />
        <Route path="/events/calendar" element={<EventCalendar />} />
        <Route path="/events/:id" element={<EventDetail />} />
        <Route path="/loyalty-programs" element={<LoyaltyProgramsBrowse />} />
        <Route path="/courts" element={<CourtListing />} />
        <Route path="/gym-schedule" element={<GymSchedule />} />
        <Route path="/gym-schedule-viewer" element={<GymScheduleViewer />} />
      </Route>

      {/* Dashboard Routes - DashboardLayout */}
      <Route element={<DashboardLayoutOutlet />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/my-events" element={<MyEvents />} />
        <Route path="/my-registrations" element={<MyRegistrations />} />
        <Route path="/wallet" element={<Wallet />} />
        <Route path="/notifications" element={<NotificationsPage />} />

        {/* Event Management */}
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a
        <Route path="/events/create" element={<EventCreate />} />
        <Route path="/events/manage" element={<EventsManage />} />
        <Route path="/events/:id/edit" element={<EventEdit />} />
        <Route path="/events/workshop" element={<WorkshopCreate />} />
        <Route path="/events/my-workshops" element={<MyWorkshops />} />
        <Route path="/events/:id/attendees" element={<EventAttendees />} />

        {/* Vendor Routes */}
        <Route path="/vendor/dashboard" element={<VendorDashboard />} />
        <Route path="/vendor/applications" element={<VendorApplications />} />
        <Route path="/vendor/payments" element={<VendorPayments />} />
        <Route path="/vendor/bazaar/:bazaarId/apply" element={<VendorBazaarApply />} />
        <Route path="/vendor/platform/apply" element={<PlatformBoothApply />} />
        <Route path="/vendor/profile" element={<VendorProfile />} />
        <Route path="/vendor/loyalty/apply" element={<VendorLoyaltyApply />} />
        <Route path="/vendor/loyalty/status" element={<VendorLoyaltyStatus />} />
<<<<<<< HEAD
=======
        <Route path="/vendor-polls" element={<VendorPolls />} />
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a

        {/* Admin Routes */}
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/admin/role-requests" element={<AdminRoleRequests />} />
<<<<<<< HEAD
        <Route path="/wallet" element={<Wallet />} />
=======
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a
        <Route path="/admin/events" element={<AdminEvents />} />
        <Route path="/admin/admins" element={<AdminAccounts />} />
        <Route path="/admin/bazaar/:bazaarId/applications" element={<AdminBazaarApplications />} />
        <Route path="/admin/platform-applications" element={<AdminPlatformApplications />} />
        <Route path="/admin/loyalty-applications" element={<AdminLoyaltyApplications />} />

        {/* Events Office Routes */}
        <Route path="/events-office/dashboard" element={<EventsOfficeDashboard />} />
        <Route path="/events-office/events" element={<EventsOfficeEvents />} />
        <Route path="/events-office/platform-applications" element={<EventsOfficePlatformApplications />} />
        <Route path="/events-office/bazaar/:bazaarId/applications" element={<EventsOfficeBazaarApplications />} />
        <Route path="/events-office/pending-workshops" element={<EventsOfficePendingWorkshops />} />
        <Route path="/events-office/loyalty-applications" element={<EventsOfficeLoyaltyApplications />} />
        <Route path="/events-office/gym-sessions" element={<GymSessionsManage />} />
<<<<<<< HEAD

        {/* Vendor Polls Routes */}
        <Route path="/vendor-polls" element={<VendorPolls />} />
        <Route path="/events-office/vendor-polls" element={<VendorPollsManage />} />
        <Route path="/events-office/vendor-polls/create" element={<VendorPollCreate />} />

=======
        <Route path="/events-office/vendor-polls" element={<VendorPollsManage />} />
        <Route path="/events-office/vendor-polls/create" element={<VendorPollCreate />} />

        {/* Reports (Protected) */}
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a
        <Route
          path="/admin/attendee-reports"
          element={
            <ProtectedRoute allowedRoles={['admin', 'event_office']}>
              <EventsAttendeeReport />
            </ProtectedRoute>
          }
        />
<<<<<<< HEAD

=======
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a
        <Route
          path="/events-office/attendee-report"
          element={
            <ProtectedRoute allowedRoles={['admin', 'event_office']}>
              <EventsAttendeeReport />
            </ProtectedRoute>
          }
        />
<<<<<<< HEAD

=======
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a
        <Route
          path="/admin/revenue-reports"
          element={
            <ProtectedRoute allowedRoles={['admin', 'event_office']}>
              <EventsRevenueReport />
            </ProtectedRoute>
          }
        />
<<<<<<< HEAD

=======
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a
        <Route
          path="/events-office/revenue-report"
          element={
            <ProtectedRoute allowedRoles={['admin', 'event_office']}>
              <EventsRevenueReport />
            </ProtectedRoute>
          }
        />
<<<<<<< HEAD

        <Route path="/notifications" element={<NotificationsPage />} />
=======
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}