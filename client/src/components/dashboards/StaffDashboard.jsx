export default function StaffDashboard({ user, onLogout, showAlert }) {
    const getRoleTitle = () => {
      switch(user.role) {
        case 'professor': return '👨‍🏫 Professor Dashboard';
        case 'ta': return '👨‍🎓 Teaching Assistant Dashboard';
        case 'staff': return '👥 Staff Dashboard';
        case 'event_office': return '📅 Event Office Dashboard';
        default: return '👥 Staff Dashboard';
      }
    };
  
    const getRoleFeatures = () => {
      switch(user.role) {
        case 'professor':
          return {
            description: 'Manage your courses and academic events:',
            features: [
              'Create course-related events',
              'Schedule office hours',
              'Manage student groups',
              'Approve student events'
            ],
            buttons: ['Create Academic Event', 'My Courses']
          };
        case 'ta':
          return {
            description: 'Support your teaching responsibilities:',
            features: [
              'Schedule study sessions',
              'Create tutorial events',
              'Manage lab sessions',
              'Assist with course events'
            ],
            buttons: ['Schedule Session', 'My Classes']
          };
        case 'event_office':
          return {
            description: 'Manage all campus events:',
            features: [
              'Approve all campus events',
              'Manage event calendar',
              'Coordinate with departments',
              'Handle event logistics'
            ],
            buttons: ['Review Events', 'Event Calendar']
          };
        default:
          return {
            description: 'Manage your department activities:',
            features: [
              'Create departmental events',
              'Coordinate with students',
              'Manage facilities',
              'Support campus activities'
            ],
            buttons: ['Create Event', 'Department Calendar']
          };
      }
    };
  
    const roleInfo = getRoleFeatures();
  
    return (
      <div className="container">
        <div className="header">
          <h1>{getRoleTitle()}</h1>
          <div className="user-info">
            <span>Welcome, {user.firstName}!</span>
            <span className="role-badge">{user.role.replace('_', ' ')}</span>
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
              <p><strong>Role:</strong> {user.role.replace('_', ' ')}</p>
            </div>
          </div>
  
          <div className="staff-panel">
            <h3>{getRoleTitle()}</h3>
            <p>{roleInfo.description}</p>
            <ul>
              {roleInfo.features.map((feature, index) => (
                <li key={index}>{feature}</li>
              ))}
            </ul>
            <div style={{ marginTop: '16px' }}>
              <button className="primary" style={{ marginRight: '8px' }}>
                {roleInfo.buttons[0]}
              </button>
              <button style={{ marginRight: '8px' }}>{roleInfo.buttons[1]}</button>
              <a href="/gym-schedule">
                <button>Gym Schedule</button>
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }