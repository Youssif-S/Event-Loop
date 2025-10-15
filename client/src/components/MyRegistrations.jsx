import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './MyRegistrations.css';

const MyRegistrations = () => {
  const [registrations, setRegistrations] = useState({ upcoming: [], past: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [email, setEmail] = useState('');
  const [emailSubmitted, setEmailSubmitted] = useState(false);

  const fetchRegistrations = async (userEmail) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await axios.get(
        `http://localhost:4000/api/registrations/my?email=${encodeURIComponent(userEmail)}`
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

  const handleSubmit = (e) => {
    e.preventDefault();
    if (email.trim()) {
      fetchRegistrations(email);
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

  const EventCard = ({ registration }) => (
    <div className="event-card">
      <div className="event-header">
        <h3 className="event-title">{registration.event.title}</h3>
        <span className={`event-type ${registration.event.type}`}>
          {registration.event.type}
        </span>
      </div>
      
      <div className="event-details">
        <div className="detail-item">
          <span className="detail-label">Date:</span>
          <span className="detail-value">{formatDate(registration.event.startAt)}</span>
        </div>
        
        {registration.event.endAt && (
          <div className="detail-item">
            <span className="detail-label">Ends:</span>
            <span className="detail-value">{formatDate(registration.event.endAt)}</span>
          </div>
        )}
        
        <div className="detail-item">
          <span className="detail-label">Location:</span>
          <span className="detail-value">{registration.event.location}</span>
        </div>
        
        <div className="detail-item">
          <span className="detail-label">Registered as:</span>
          <span className="detail-value role-badge">{registration.role}</span>
        </div>
        
        <div className="detail-item">
          <span className="detail-label">Registered on:</span>
          <span className="detail-value">{formatDate(registration.registeredAt)}</span>
        </div>
      </div>
      
      {registration.event.description && (
        <div className="event-description">
          <p>{registration.event.description}</p>
        </div>
      )}
    </div>
  );

  if (!emailSubmitted) {
    return (
      <div className="my-registrations-container">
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
      <div className="header-section">
        <h1>My Registrations</h1>
        <p className="email-display">Showing registrations for: <strong>{email}</strong></p>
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
            {registrations.upcoming.map((registration) => (
              <EventCard 
                key={registration._id} 
                registration={registration} 
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>No upcoming events registered.</p>
          </div>
        )}
      </section>

      {/* Past Events Section */}
      <section className="events-section">
        <h2 className="section-title">
          Past Events 
          <span className="count-badge">{registrations.past?.length || 0}</span>
        </h2>
        
        {registrations.past?.length > 0 ? (
          <div className="events-grid">
            {registrations.past.map((registration) => (
              <EventCard 
                key={registration._id} 
                registration={registration} 
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>No past events found.</p>
          </div>
        )}
      </section>

      {registrations.upcoming?.length === 0 && registrations.past?.length === 0 && (
        <div className="no-registrations">
          <h3>No Registrations Found</h3>
          <p>You haven't registered for any events yet.</p>
        </div>
      )}
    </div>
  );
};

export default MyRegistrations;
