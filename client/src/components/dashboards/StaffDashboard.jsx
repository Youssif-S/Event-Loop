import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import NotificationBell from '../NotificationBell'; // new: bell for staff/professor/event_office

const API_BASE = 'http://localhost:4000/api';

export default function StaffDashboard({ user, onLogout, showAlert }) {
    const navigate = useNavigate();
    const [workshopsNeedingRevision, setWorkshopsNeedingRevision] = useState([]);
    const [loadingWorkshops, setLoadingWorkshops] = useState(false);

    useEffect(() => {
      // Only fetch for professors
      if (user.role === 'professor') {
        fetchWorkshopsNeedingRevision();
      }
    }, [user.role]);

    const fetchWorkshopsNeedingRevision = async () => {
      setLoadingWorkshops(true);
      try {
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        const res = await fetch(`${API_BASE}/events/my-workshops`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          const needsRevision = (data.workshops || []).filter(w => w.needsRevision === true);
          setWorkshopsNeedingRevision(needsRevision);
        }
      } catch (err) {
        console.error('Failed to fetch workshops:', err);
      } finally {
        setLoadingWorkshops(false);
      }
    };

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
            buttons: [
              { label: 'Create Academic Event', link: '/events/create' },
              { label: 'Browse Events', link: '/events/browse' },
              { label: 'Create Workshop', link: '/events/workshop' },
              { label: 'View my workshops', link: '/events/my-workshops' }
            ]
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
            buttons: [
              { label: 'Browse Events', link: '/events/browse' },
              { label: 'Event Calendar', link: '/events/calendar' }
            ]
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
            buttons: [
              { label: 'Create Event', link: '/events/create' },
              { label: 'Event Calendar', link: '/events/calendar' }
            ]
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
            buttons: [
              { label: 'Create Event', link: '/events/create' },
              { label: 'Event Calendar', link: '/events/calendar' }
            ]
          };
      }
    };
  
    const roleInfo = getRoleFeatures();
  
    return (
      <div className="container">
        <div className="header flex items-center justify-between">
          <h1>{getRoleTitle()}</h1>
          <div className="flex items-center gap-3">
            {user && <NotificationBell />}
            <div className="user-info items-center">
              <span className="leading-tight">Welcome, {user.firstName}!</span>
              <span className="role-badge bg-gray-700 text-white px-2 py-1 rounded-md text-[11px] leading-none capitalize self-center">{user.role.replace('_', ' ')}</span>
              <button onClick={onLogout} className="logout-btn">Logout</button>
            </div>
          </div>
        </div>

        {/* Edit Requests Alert for Professors */}
        {user.role === 'professor' && workshopsNeedingRevision.length > 0 && (
          <div style={{ 
            backgroundColor: '#fff3cd', 
            border: '2px solid #ffc107',
            borderRadius: '8px',
            padding: '16px',
            margin: '16px 0',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <div style={{ display: 'flex', alignItems: 'start', gap: '12px' }}>
              <div style={{ fontSize: '24px' }}>⚠️</div>
              <div style={{ flex: 1 }}>
                <h3 style={{ margin: '0 0 8px 0', fontWeight: 'bold', color: '#856404' }}>
                  Attention Required: {workshopsNeedingRevision.length} Workshop{workshopsNeedingRevision.length > 1 ? 's' : ''} Need{workshopsNeedingRevision.length === 1 ? 's' : ''} Revision
                </h3>
                <p style={{ margin: '0 0 12px 0', color: '#856404' }}>
                  The Events Office has requested changes to the following workshop{workshopsNeedingRevision.length > 1 ? 's' : ''}:
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {workshopsNeedingRevision.map(workshop => (
                    <div 
                      key={workshop._id} 
                      style={{ 
                        backgroundColor: 'white',
                        padding: '12px',
                        borderRadius: '6px',
                        border: '1px solid #ffc107'
                      }}
                    >
                      <div style={{ fontWeight: 'bold', marginBottom: '4px', color: '#333' }}>
                        📝 {workshop.title}
                      </div>
                      {workshop.editFeedback && (
                        <div style={{ 
                          fontSize: '14px', 
                          color: '#666',
                          backgroundColor: '#fff8e1',
                          padding: '8px',
                          borderRadius: '4px',
                          marginTop: '8px',
                          fontStyle: 'italic'
                        }}>
                          <strong>Feedback:</strong> {workshop.editFeedback}
                        </div>
                      )}
                      <button
                        onClick={() => navigate(`/events/${workshop._id}/edit`)}
                        style={{
                          marginTop: '8px',
                          padding: '6px 12px',
                          backgroundColor: '#ffc107',
                          color: '#333',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontWeight: 'bold'
                        }}
                      >
                        Edit Workshop →
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => navigate('/events/my-workshops')}
                  style={{
                    marginTop: '12px',
                    padding: '8px 16px',
                    backgroundColor: '#856404',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontWeight: 'bold'
                  }}
                >
                  View All My Workshops →
                </button>
              </div>
            </div>
          </div>
        )}
  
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
  
          <div className="student-panel">
            <h3>{getRoleTitle()}</h3>
            <p>{roleInfo.description}</p>
            <ul>
              {roleInfo.features.map((feature, index) => (
                <li key={index}>{feature}</li>
              ))}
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
              {/* Role-specific extras */}
              {user.role === 'professor' && (
                <>
                  <Link to="/events/workshop">
                    <button className="primary">Create Workshop</button>
                  </Link>
                  <Link to="/events/my-workshops">
                    <button className="primary">My Workshops</button>
                  </Link>
                </>
              )}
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