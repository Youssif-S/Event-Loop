import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

const API_BASE = 'http://localhost:4000/api';

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [registering, setRegistering] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);
  const [showRegisterForm, setShowRegisterForm] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  
  // Registration form fields (auto-filled from user account)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [universityId, setUniversityId] = useState('');
  const [role, setRole] = useState('student');

  useEffect(() => {
    fetchCurrentUser();
    fetchEvent();
  }, [id]);

  const fetchCurrentUser = async () => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const response = await fetch(`${API_BASE}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        const user = data.user;
        setCurrentUser(user);
        
        // Auto-fill registration form with user details
        if (user) {
          setName(`${user.firstName || ''} ${user.lastName || ''}`.trim());
          setEmail(user.email || '');
          setUniversityId(user.uniId || '');
          setRole(user.role || 'student');
        }
      }
    } catch (err) {
      console.error('Failed to fetch user:', err);
    }
  };

  const fetchEvent = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`${API_BASE}/events/${id}`);
      if (!response.ok) throw new Error('Failed to fetch event');
      const data = await response.json();
      setEvent(data);
      
      // Check if current user is already registered
      await checkIfAlreadyRegistered();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const checkIfAlreadyRegistered = async () => {
    if (!currentUser || !currentUser.email) return;

    try {
      // Check registrations by email
      const response = await fetch(`${API_BASE}/registrations/my?email=${encodeURIComponent(currentUser.email)}`);
      if (response.ok) {
        const data = await response.json();
        // Check if any registration matches this event (check both upcoming and past)
        const allRegistrations = [...(data.upcoming || []), ...(data.past || [])];
        const hasRegistration = allRegistrations.some(reg => 
          reg.eventId === id
        );
        setAlreadyRegistered(hasRegistration);
      }
    } catch (err) {
      console.error('Failed to check registration status:', err);
    }
  };

  const handleRegister = async () => {
    if (!currentUser) {
      setError('You must be logged in to register for events');
      navigate('/login');
      return;
    }

    if (alreadyRegistered) {
      setError('You are already registered for this event');
      return;
    }

    setRegistering(true);
    setError('');

    try {
      const response = await fetch(`${API_BASE}/events/${id}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim(),
          email: currentUser.email.toLowerCase(),
          universityId: currentUser.uniId || '',
          role: currentUser.role || 'student'
        })
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || 'Registration failed');
      }

      setRegistered(true);
      setAlreadyRegistered(true);
      alert('Successfully registered for the event!');
      fetchEvent(); // Refresh event details
    } catch (err) {
      setError(err.message);
    } finally {
      setRegistering(false);
    }
  };

  const canRegister = () => {
    if (!event) return false;
    if (!['workshop', 'trip'].includes(event.type)) return false;
    if (!event.registrationEnabled) return false;
    if (event.registrationDeadline && new Date() > new Date(event.registrationDeadline)) return false;
    if (event.capacity && event.attendees?.length >= event.capacity) return false;
    
    // Prevent professor from registering in their own workshop
    if (currentUser && event.type === 'workshop' && event.createdBy === currentUser.id) {
      return false;
    }
    
    return true;
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-center items-center min-h-[400px]">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      </div>
    );
  }

  if (error && !event) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="alert alert-error">
          <span>{error}</span>
        </div>
        <button className="btn btn-ghost mt-4" onClick={() => navigate('/events')}>
          ← Back to Events
        </button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <button className="btn btn-ghost btn-sm mb-4" onClick={() => navigate(-1)}>
          ← Back
        </button>

        {event && (
          <>
            <div className="card bg-base-100 shadow-xl mb-6">
              <div className="card-body">
                <div className="flex justify-between items-start mb-4">
                  <h1 className="text-4xl font-bold">{event.title}</h1>
                  <span className={`badge badge-lg ${
                    event.type === 'workshop' ? 'badge-info' :
                    event.type === 'trip' ? 'badge-accent' :
                    event.type === 'conference' ? 'badge-secondary' :
                    'badge-primary'
                  }`}>
                    {event.type}
                  </span>
                </div>

                {event.description && (
                  <p className="text-lg mb-6">{event.description}</p>
                )}

                {/* Show approval status for workshop creators */}
                {currentUser && event.type === 'workshop' && event.createdBy === currentUser.id && (
                  <div className="mb-6">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="font-semibold">Approval Status:</span>
                      <span className={`badge ${
                        event.pendingApproval === 'Accepted' ? 'badge-success' : 
                        event.pendingApproval === 'Rejected' ? 'badge-error' : 
                        event.pendingApproval === 'Pending' ? 'badge-warning' : 
                        'badge-ghost'
                      }`}>
                        {event.pendingApproval || 'N/A'}
                      </span>
                    </div>

                    {event.adminFeedback && (
                      <div className="alert alert-info mb-3">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        <div>
                          <div className="font-bold">Admin Feedback:</div>
                          <div className="text-sm">{event.adminFeedback}</div>
                        </div>
                      </div>
                    )}

                    {event.requestedEdits && (
                      <div className="alert alert-warning mb-3">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <div>
                          <div className="font-bold">Requested Edits:</div>
                          <div className="text-sm">{event.requestedEdits}</div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                  {event.location && (
                    <div className="flex items-center gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span><strong>Location:</strong> {event.location}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span><strong>Start:</strong> {formatDate(event.startAt)}</span>
                  </div>

                  {event.endAt && (
                    <div className="flex items-center gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span><strong>End:</strong> {formatDate(event.endAt)}</span>
                    </div>
                  )}

                  {event.registrationDeadline && (
                    <div className="flex items-center gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span><strong>Register by:</strong> {formatDate(event.registrationDeadline)}</span>
                    </div>
                  )}

                  {event.capacity && (
                    <div className="flex items-center gap-2">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      <span><strong>Capacity:</strong> {event.attendees?.length || 0} / {event.capacity}</span>
                    </div>
                  )}
                </div>

                {event.fullAgenda && (
                  <div className="mb-6">
                    <h3 className="text-xl font-semibold mb-2">Agenda</h3>
                    <p className="whitespace-pre-wrap">{event.fullAgenda}</p>
                  </div>
                )}

                {event.website && (
                  <div className="mb-4">
                    <a href={event.website} target="_blank" rel="noopener noreferrer" className="link link-primary">
                      Visit Event Website →
                    </a>
                  </div>
                )}

                {/* Registration Section */}
                {canRegister() && !alreadyRegistered && !registered && (
                  <div className="mt-6">
                    {error && (
                      <div className="alert alert-error mb-4">
                        <span>{error}</span>
                      </div>
                    )}
                    {!currentUser ? (
                      <div>
                        <p className="mb-4 text-base-content opacity-70">
                          You must be logged in to register for this event.
                        </p>
                        <button 
                          className="btn btn-primary btn-lg"
                          onClick={() => navigate('/login')}
                        >
                          Login to Register
                        </button>
                      </div>
                    ) : (
                      <div>
                        <div className="mb-4 p-4 bg-base-200 rounded-lg">
                          <p className="text-sm opacity-70 mb-2">Registering as:</p>
                          <p className="font-semibold">{currentUser.firstName} {currentUser.lastName}</p>
                          <p className="text-sm">{currentUser.email}</p>
                          <p className="text-sm">ID: {currentUser.uniId}</p>
                        </div>
                        <button 
                          className="btn btn-primary btn-lg"
                          onClick={handleRegister}
                          disabled={registering}
                        >
                          {registering ? (
                            <>
                              <span className="loading loading-spinner"></span>
                              Registering...
                            </>
                          ) : (
                            'Register for This Event'
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {alreadyRegistered && (
                  <div className="alert alert-info mt-6">
                    <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>You are already registered for this event</span>
                  </div>
                )}

                {!canRegister() && ['workshop', 'trip'].includes(event.type) && (
                  <div className="alert alert-warning mt-6">
                    <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <span>
                      {currentUser && event.type === 'workshop' && event.createdBy === currentUser.id ? 'You cannot register for your own workshop' :
                       !event.registrationEnabled ? 'Registration is currently closed' :
                       event.registrationDeadline && new Date() > new Date(event.registrationDeadline) ? 'Registration deadline has passed' :
                       event.capacity && event.attendees?.length >= event.capacity ? 'This event is at full capacity' :
                       'Registration is not available for this event type'}
                    </span>
                  </div>
                )}

                {registered && (
                  <div className="alert alert-success mt-6">
                    <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span>You have successfully registered for this event!</span>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}