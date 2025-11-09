import { Link } from 'react-router-dom';
import NotificationBell from '../NotificationBell'; // new: bell for dashboard users

export default function StudentDashboard({ user, onLogout, showAlert }) {
    return (
      <div className="container">
        <div className="header">
          <h1>Student Dashboard</h1>
          <div className="user-info items-center">
            <NotificationBell />
            <span className="leading-tight">Welcome, {user.firstName}!</span>
            <span className="role-badge bg-gray-700 text-white px-2 py-1 rounded-md text-[11px] leading-none capitalize self-center">{user.role}</span>
            <button onClick={onLogout} className="logout-btn">Logout</button>
          </div>
        </div>
  
        <div className="dashboard-content">
          <div className="user-panel">
            <h3>Your Profile</h3>
            <div className="profile-info">
              <p><strong>Name:</strong> {user.firstName} {user.lastName}</p>
              <p><strong>Email:</strong> {user.email}</p>
              <p><strong>University ID:</strong> {user.uniId}</p>
              <p><strong>Role:</strong> {user.role}</p>
            </div>
          </div>
  
          <div className="student-panel">
            <h3>🎓 Student Features</h3>
            <p>Welcome to the Event Loop platform! Here you can:</p>
            <ul>
              <li>Browse upcoming campus events</li>
              <li>Register for events</li>
              <li>View your event history</li>
              <li>Get notifications about new events</li>
            </ul>
            <div className="actions-row">
              <Link to="/events/browse">
                <button className="primary">Browse Events</button>
              </Link>
              <Link to="/events/calendar">
                <button className="primary">Event Calendar</button>
              </Link>
              <Link to="/my-events">
                <button className="primary">My Registrations</button>
              </Link>
              <Link to="/courts">
                <button className="primary">View & Reserve Courts</button>
              </Link>
              <Link to="/gym-schedule-viewer">
                <button className="primary">Gym Schedule</button>
              </Link>
              <Link to="/loyalty-programs">
                <button className="primary">🎁 GUC Loyalty Discounts</button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }