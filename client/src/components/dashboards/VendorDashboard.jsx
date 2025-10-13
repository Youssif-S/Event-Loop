export default function VendorDashboard({ user, onLogout, showAlert }) {
    return (
      <div className="container">
        <div className="header">
          <h1>Vendor Dashboard</h1>
          <div className="user-info">
            <span>Welcome, {user.firstName}!</span>
            <span className="role-badge">{user.role}</span>
            <button onClick={onLogout} className="logout-btn">Logout</button>
          </div>
        </div>
  
        <div className="dashboard-content">
          <div className="user-panel">
            <h3>Vendor Profile</h3>
            <div className="profile-info">
              <p><strong>Company:</strong> {user.companyName}</p>
              <p><strong>Contact:</strong> {user.firstName} {user.lastName}</p>
              <p><strong>Email:</strong> {user.email}</p>
              <p><strong>Role:</strong> {user.role}</p>
            </div>
          </div>
  
          <div className="vendor-panel">
            <h3>🏢 Vendor Features</h3>
            <p>Manage your company's presence on campus:</p>
            <ul>
              <li>Create sponsored events</li>
              <li>Manage vendor booths</li>
              <li>View event analytics</li>
              <li>Contact student organizations</li>
            </ul>
            <div style={{ marginTop: '16px' }}>
              <button className="primary" style={{ marginRight: '8px' }}>
                Create Event
              </button>
              <button>My Events</button>
            </div>
          </div>
        </div>
      </div>
    );
  }