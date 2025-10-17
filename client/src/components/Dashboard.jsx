import AdminDashboard from './dashboards/AdminDashboard';
import StudentDashboard from './dashboards/StudentDashboard';
import VendorDashboard from './dashboards/VendorDashboard';
import StaffDashboard from './dashboards/StaffDashboard';
import EventsOfficeDashboard from '../pages/EventsOfficeDashboard';

export default function Dashboard({ user, onLogout, showAlert }) {
  switch(user.role) {
    case 'admin':
      return <AdminDashboard user={user} onLogout={onLogout} showAlert={showAlert} />;
    case 'event_office':
      return <EventsOfficeDashboard user={user} onLogout={onLogout} showAlert={showAlert} />;
    case 'student':
      return <StudentDashboard user={user} onLogout={onLogout} showAlert={showAlert} />;
    case 'vendor':
      return <VendorDashboard user={user} onLogout={onLogout} showAlert={showAlert} />;
    case 'professor':
    case 'ta':
    case 'staff':
      return <StaffDashboard user={user} onLogout={onLogout} showAlert={showAlert} />;
    default:
      return <StudentDashboard user={user} onLogout={onLogout} showAlert={showAlert} />;
  }
}