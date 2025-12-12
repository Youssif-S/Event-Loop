import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { FaHourglassHalf, FaClock, FaTicketAlt, FaTimes } from 'react-icons/fa';
import './MyRegistrations.css';
import AddToCalendarButton from './AddToCalendarButton';
import LinkedInCertificateButton from './LinkedInCertificateButton';

const MyRegistrations = () => {
  const navigate = useNavigate();
  const [registrations, setRegistrations] = useState({ upcoming: [], past: [] });
  const [waitlisted, setWaitlisted] = useState([]); // Separate state for waitlisted events
  const [listings, setListings] = useState([]); // User's ticket listings
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [email, setEmail] = useState('');
  const [emailSubmitted, setEmailSubmitted] = useState(false);

  const fetchRegistrations = async (userEmail) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await axios.get(
        `http://localhost:4000/api/registrations/my-registrations?email=${encodeURIComponent(userEmail)}`
      );
      
      setRegistrations(response.data);
      setEmailSubmitted(true);
    } catch (err) {
      setError(
        err.response?.data?.message || 
        'Failed to fetch registrations. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchAuthRegistrations = async (userEmail) => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const response = await axios.get(
        `http://localhost:4000/api/events/my-registrations`,
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      setRegistrations({ 
        upcoming: response.data.upcoming || [], 
        past: response.data.past || []
      });
      setWaitlisted(response.data.waitlisted || []);
      if (userEmail) setEmail(userEmail);
      setEmailSubmitted(true);
      
      // Also fetch user's ticket listings
      if (token) {
        try {
          const listingsRes = await axios.get(
            'http://localhost:4000/api/ticket-transfer/my-listings',
            { headers: { Authorization: `Bearer ${token}` } }
          );
          setListings(listingsRes.data.listings || []);
        } catch (listingsErr) {
          console.error('Failed to fetch listings:', listingsErr);
        }
      }
    } catch (err) {
      // If auth-based fetch fails (e.g., not logged in), fall back to email flow UI
      setError(err.response?.data?.message || 'Failed to load your registrations');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (email.trim()) {
      fetchRegistrations(email);
    }
  };

  // Auto-load registrations for the logged-in user (if available)
  useEffect(() => {
    try {
      const stored = localStorage.getItem('user') || sessionStorage.getItem('user');
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      if (stored) {
        const u = JSON.parse(stored);
        if (token) {
          fetchAuthRegistrations(u?.email);
        } else if (u?.email) {
          setEmail(u.email);
          fetchRegistrations(u.email);
        } else {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    } catch (_) {
      setLoading(false);
    }
  }, []);

  const handleCancelListing = async (listingId) => {
    if (!window.confirm('Are you sure you want to cancel this listing?')) return;
    
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      await axios.delete(`http://localhost:4000/api/ticket-transfer/listings/${listingId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Remove from state
      setListings(prev => prev.filter(l => l._id !== listingId));
      alert('Listing cancelled successfully');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to cancel listing');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const EventCard = ({ registration }) => {
    const eventObj = registration.event || {
      _id: registration.eventId || registration.id || registration._id,
      title: registration.title,
      type: registration.type,
      startAt: registration.startAt,
      endAt: registration.endAt,
      location: registration.location,
      description: registration.description,
    };
    return (
      <div className="event-card">
        <div className="event-header">
          <h3 className="event-title">{eventObj.title}</h3>
          {eventObj.type && (
            <span className={`event-type ${eventObj.type}`}>
              {eventObj.type}
            </span>
          )}
        </div>
        
        <div className="event-details">
          <div className="detail-item">
            <span className="detail-label">Date:</span>
            <span className="detail-value">{formatDate(eventObj.startAt)}</span>
          </div>
          
          {eventObj.endAt && (
            <div className="detail-item">
              <span className="detail-label">Ends:</span>
              <span className="detail-value">{formatDate(eventObj.endAt)}</span>
            </div>
          )}
          
          <div className="detail-item">
            <span className="detail-label">Location:</span>
            <span className="detail-value">{eventObj.location}</span>
          </div>
          
          {registration.role && (
            <div className="detail-item">
              <span className="detail-label">Registered as:</span>
              <span className="detail-value role-badge">{registration.role}</span>
            </div>
          )}
          
          {registration.registeredAt && (
            <div className="detail-item">
              <span className="detail-label">Registered on:</span>
              <span className="detail-value">{formatDate(registration.registeredAt)}</span>
            </div>
          )}
        </div>
        
        {eventObj.description && (
          <div className="event-description">
            <p>{eventObj.description}</p>
          </div>
        )}
      </div>
    );
  };

  if (!emailSubmitted) {
    return (
      <div className="my-registrations-container">
        <div className="header-section" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1>My Registrations</h1>
            <p className="form-description">Enter your email address to view your registered events</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="text-blue-600 hover:underline"
            style={{ background: 'transparent', padding: 0, border: 'none', boxShadow: 'none' }}
          >
            ← Back to Dashboard
          </button>
        </div>

        <div className="email-form-wrapper">
          <h2>View My Registrations</h2>
          <p className="form-description">
            Enter your email address to view your registered events
          </p>
          
          <form onSubmit={handleSubmit} className="email-form">
            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your.email@example.com"
                required
              />
            </div>
            
            <button type="submit" className="submit-button">
              View My Registrations
            </button>
          </form>
          
          {error && (
            <div className="alert alert-error">
              {error}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="my-registrations-container">
        <div className="loading">Loading your registrations...</div>
      </div>
    );
  }

  return (
    <div className="my-registrations-container">
      <div className="header-section" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1>My Registrations</h1>
          <p className="email-display">Showing registrations for: <strong>{email}</strong></p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="text-blue-600 hover:underline"
            style={{ background: 'transparent', padding: 0, border: 'none', boxShadow: 'none' }}
          >
            ← Back to Dashboard
          </button>
          <button 
          onClick={() => {
            setEmailSubmitted(false);
            setEmail('');
            setRegistrations({ upcoming: [], past: [] });
          }}
          className="change-email-button"
        >
          Change Email
        </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}

      {/* Upcoming Events Section */}
      <section className="events-section">
        <h2 className="section-title">
          Upcoming Events 
          <span className="count-badge">{registrations.upcoming?.length || 0}</span>
        </h2>
        
        {registrations.upcoming?.length > 0 ? (
          <div className="events-grid">
            {registrations.upcoming.map((registration) => {
              const eventId = registration.event?._id || registration.eventId || registration.id || registration._id;
              const eventObj = registration.event || {
                _id: eventId,
                title: registration.title,
                type: registration.type,
                startAt: registration.startAt,
                endAt: registration.endAt,
                location: registration.location,
                description: registration.description,
              };
              return (
                <div key={eventId}>
                  <EventCard registration={registration} />
                  <div style={{ marginTop: '8px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      className="submit-button"
                      onClick={() => navigate(`/events/${eventId}`)}
                    >
                      View Event
                    </button>
                    <AddToCalendarButton 
                      event={eventObj} 
                      variant="outline"
                      size="sm"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <p>No upcoming events registered.</p>
          </div>
        )}
      </section>

      {/* Waitlisted Events Section */}
      {waitlisted.length > 0 && (
        <section className="events-section">
          <h2 className="section-title">
            <FaHourglassHalf style={{ marginRight: '8px', color: '#f59e0b' }} />
            Waitlisted Events 
            <span className="count-badge" style={{ backgroundColor: '#fef3c7', color: '#92400e' }}>{waitlisted.length}</span>
          </h2>
          
          <div className="events-grid">
            {waitlisted.map((registration) => {
              const eventId = registration.event?._id || registration.eventId || registration.id || registration._id;
              const eventObj = registration.event || {
                _id: eventId,
                title: registration.title,
                type: registration.type,
                startAt: registration.startAt,
                endAt: registration.endAt,
                location: registration.location,
                description: registration.description,
              };
              return (
                <div key={eventId} style={{ position: 'relative' }}>
                  <div style={{
                    position: 'absolute',
                    top: '10px',
                    right: '10px',
                    backgroundColor: '#f59e0b',
                    color: 'white',
                    padding: '4px 10px',
                    borderRadius: '12px',
                    fontSize: '0.75rem',
                    fontWeight: '600',
                    zIndex: 10,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}>
                    <FaClock size={12} />
                    Position #{registration.position || registration.waitlistPosition || '?'}
                  </div>
                  <EventCard registration={registration} />
                  <div style={{ marginTop: '8px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      className="submit-button"
                      onClick={() => navigate(`/events/${eventId}`)}
                    >
                      View Event
                    </button>
                    <button
                      className="submit-button"
                      style={{ backgroundColor: '#ef4444' }}
                      onClick={async () => {
                        if (!window.confirm('Are you sure you want to leave this waitlist?')) return;
                        try {
                          const token = localStorage.getItem('token') || sessionStorage.getItem('token');
                          await axios.delete(`http://localhost:4000/api/waitlist/events/${eventId}/leave`, {
                            headers: { Authorization: `Bearer ${token}` }
                          });
                          setWaitlisted(prev => prev.filter(w => {
                            const wEventId = w.event?._id || w.eventId || w.id || w._id;
                            return wEventId !== eventId;
                          }));
                        } catch (err) {
                          console.error('Error leaving waitlist:', err);
                          alert('Failed to leave waitlist. Please try again.');
                        }
                      }}
                    >
                      Leave Waitlist
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* My Ticket Listings Section */}
      {listings.filter(l => l.status === 'active').length > 0 && (
        <section className="events-section">
          <h2 className="section-title">
            <FaTicketAlt style={{ marginRight: '8px', color: '#f59e0b' }} />
            My Ticket Listings 
            <span className="count-badge" style={{ backgroundColor: '#fef3c7', color: '#92400e' }}>
              {listings.filter(l => l.status === 'active').length}
            </span>
          </h2>
          
          <div className="events-grid">
            {listings.filter(l => l.status === 'active').map((listing) => (
              <div key={listing._id} className="event-card" style={{ position: 'relative' }}>
                <div style={{
                  position: 'absolute',
                  top: '10px',
                  right: '10px',
                  backgroundColor: '#10b981',
                  color: 'white',
                  padding: '4px 10px',
                  borderRadius: '12px',
                  fontSize: '0.75rem',
                  fontWeight: '600',
                  zIndex: 10
                }}>
                  For Sale
                </div>
                
                <div className="event-header">
                  <h3 className="event-title">{listing.event?.title || 'Unknown Event'}</h3>
                </div>
                
                <div className="event-details">
                  <div className="detail-item">
                    <span className="detail-label">Date:</span>
                    <span className="detail-value">{listing.event?.startAt ? formatDate(listing.event.startAt) : 'N/A'}</span>
                  </div>
                  {listing.event?.location && (
                    <div className="detail-item">
                      <span className="detail-label">Location:</span>
                      <span className="detail-value">{listing.event.location}</span>
                    </div>
                  )}
                  <div className="detail-item">
                    <span className="detail-label">Original Price:</span>
                    <span className="detail-value">{listing.originalPrice} EGP</span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Your Asking Price:</span>
                    <span className="detail-value" style={{ color: '#f59e0b', fontWeight: 'bold' }}>
                      {listing.askingPrice} EGP
                    </span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Listed:</span>
                    <span className="detail-value">{formatDate(listing.listedAt)}</span>
                  </div>
                </div>
                
                <div style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    className="submit-button"
                    onClick={() => navigate(`/events/${listing.event?._id}`)}
                  >
                    View Event
                  </button>
                  <button
                    className="submit-button"
                    style={{ backgroundColor: '#ef4444', display: 'flex', alignItems: 'center', gap: '4px' }}
                    onClick={() => handleCancelListing(listing._id)}
                  >
                    <FaTimes size={12} /> Cancel Listing
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Past Events Section */}
      <section className="events-section">
        <h2 className="section-title">
          Past Events 
          <span className="count-badge">{registrations.past?.length || 0}</span>
        </h2>
        
        {registrations.past?.length > 0 ? (
          <div className="events-grid">
            {registrations.past.map((registration) => {
              const eventId = registration.event?._id || registration.eventId || registration.id || registration._id;
              const eventObj = registration.event || {
                _id: eventId,
                title: registration.title,
                type: registration.type,
                startAt: registration.startAt,
                endAt: registration.endAt,
                location: registration.location,
                description: registration.description,
              };
              const isWorkshop = eventObj.type === 'workshop';
              return (
                <div key={eventId}>
                  <EventCard registration={registration} />
                  <div style={{ marginTop: '8px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      className="submit-button"
                      onClick={() => navigate(`/events/${eventId}`)}
                    >
                      View Event
                    </button>
                    {isWorkshop && (
                      <LinkedInCertificateButton
                        eventTitle={eventObj.title}
                        eventDate={eventObj.endAt || eventObj.startAt}
                        certificateId={eventId}
                        variant="primary"
                        size="sm"
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <p>No past events found.</p>
          </div>
        )}
      </section>

      {registrations.upcoming?.length === 0 && registrations.past?.length === 0 && waitlisted.length === 0 && (
        <div className="no-registrations">
          <h3>No Registrations Found</h3>
          <p>You haven't registered for any events yet.</p>
        </div>
      )}
    </div>
  );
};

export default MyRegistrations;
