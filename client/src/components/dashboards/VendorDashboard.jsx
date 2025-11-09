import { Link } from 'react-router-dom';
import NotificationBell from '../NotificationBell';

export default function VendorDashboard({ user, onLogout, showAlert }) {
    return (
      <div className="container">
        <div className="header">
          <h1>Vendor Dashboard</h1>
          <div className="user-info items-center">
            <NotificationBell />
            <span className="leading-tight">Welcome, {user.companyName || user.email}!</span>
            <span className="role-badge bg-gray-700 text-white px-2 py-1 rounded-md text-[11px] leading-none capitalize self-center">{user.role}</span>
            <button onClick={onLogout} className="logout-btn">Logout</button>
          </div>
        </div>
  
        <div className="dashboard-content">
          <div className="user-panel">
            <h3>Vendor Profile</h3>
            <div className="profile-info">
              <p><strong>Company:</strong> {user.companyName}</p>
              {user.firstName && user.lastName && (
                <p><strong>Contact:</strong> {user.firstName} {user.lastName}</p>
              )}
              <p><strong>Email:</strong> {user.email}</p>
              <p><strong>Role:</strong> {user.role}</p>
            </div>
          </div>
  
          <div className="vendor-panel">
            <h3>🏢 Vendor Features</h3>
            <p>Manage your company's presence on campus:</p>
            <ul>
              <li>View upcoming bazaar opportunities</li>
              <li>Apply for event booths</li>
              <li>Manage your applications</li>
              <li>Update company documents</li>
            </ul>
            <div className="actions-row">
              <Link to="/vendor/dashboard">
                <button className="primary">View Bazaars</button>
              </Link>
              <Link to="/vendor/applications">
                <button className="primary">My Applications</button>
              </Link>
              <Link to="/vendor/profile">
                <button className="primary">My Profile</button>
              </Link>
              <Link to="/events/browse">
                <button className="primary">Browse All Events</button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }