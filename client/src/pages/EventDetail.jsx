import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FaCalendarAlt, FaMapMarkerAlt, FaClock, FaUsers, FaDollarSign, FaArrowLeft, FaCheckCircle } from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

const getUser = () => {
  try {
    const userStr = localStorage.getItem('user') || sessionStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
  } catch {
    return null;
  }
};

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isRegistered, setIsRegistered] = useState(false);
  const [processing, setProcessing] = useState(false);
  const user = getUser();

  useEffect(() => {
    fetchEventDetails();
  }, [id]);

  const fetchEventDetails = async () => {
    setLoading(true);
    setError('');

    try {
      const token = getToken();
      const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
      
      const response = await fetch(`${API_BASE}/events/${id}`, { headers });

      if (response.ok) {
        const data = await response.json();
        setEvent(data);
        
        // Check if current user is registered
        if (user && data.registeredUsers) {
          setIsRegistered(data.registeredUsers.includes(user.id));
        }
      } else {
        throw new Error('Failed to load event');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!user) {
      alert('Please login to register for events');
      navigate('/login');
      return;
    }

    setProcessing(true);
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/events/${id}/register`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (response.ok) {
        alert('Successfully registered for event!');
        setIsRegistered(true);
        fetchEventDetails(); // Refresh to get updated attendee count
      } else {
        alert(data.message || 'Failed to register');
      }
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleUnregister = async () => {
    if (!window.confirm('Are you sure you want to unregister from this event?')) {
      return;
    }

    setProcessing(true);
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/events/${id}/unregister`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (response.ok) {
        alert('Successfully unregistered from event');
        setIsRegistered(false);
        fetchEventDetails(); // Refresh to get updated attendee count
      } else {
        alert(data.message || 'Failed to unregister');
      }
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setProcessing(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="container mx-auto px-6 py-20">
        <div className="alert alert-error">
          <span>{error || 'Event not found'}</span>
        </div>
        <button onClick={() => navigate('/events/browse')} className="btn btn-ghost mt-4">
          <FaArrowLeft className="mr-2" /> Back to Events
        </button>
      </div>
    );
  }

  const isPastEvent = new Date(event.startAt) < new Date();
  const isFull = event.capacity && event.registeredUsers && event.registeredUsers.length >= event.capacity;
  const canRegister = !isPastEvent && !isFull && !isRegistered;
  const attendeeCount = event.registeredUsers ? event.registeredUsers.length : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      {/* Header */}
      <div style={{ 
        background: '#2563eb',
        boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
        padding: '24px 0',
        width: '100%'
      }}>
        <div className="container mx-auto px-6">
          <button
            onClick={() => navigate('/events/browse')}
            className="btn btn-sm bg-white text-blue-600 hover:bg-blue-50 border-0 mb-4"
          >
            <FaArrowLeft className="mr-2" /> Back to Events
          </button>
          <h1 style={{ 
            color: '#ffffff !important',
            fontSize: '36px',
            fontWeight: 'bold',
            marginBottom: '8px',
            textShadow: '2px 2px 4px rgba(0,0,0,0.3)'
          }}>
            {event.title}
          </h1>
          {event.type && (
            <span className="badge badge-lg bg-white text-blue-600 font-semibold">
              {event.type.toUpperCase()}
            </span>
          )}
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Description */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-2xl font-bold mb-4 text-gray-800">About This Event</h2>
              <p className="text-gray-700 leading-relaxed">
                {event.description || 'No description provided.'}
              </p>
            </div>

            {/* Details Grid */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h2 className="text-2xl font-bold mb-4 text-gray-800">Event Details</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-start gap-3">
                  <FaCalendarAlt className="text-blue-500 text-xl mt-1" />
                  <div>
                    <p className="text-sm text-gray-600">Start Date</p>
                    <p className="font-semibold text-gray-800">{formatDate(event.startAt)}</p>
                  </div>
                </div>

                {event.endAt && (
                  <div className="flex items-start gap-3">
                    <FaClock className="text-blue-500 text-xl mt-1" />
                    <div>
                      <p className="text-sm text-gray-600">End Date</p>
                      <p className="font-semibold text-gray-800">{formatDate(event.endAt)}</p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-3">
                  <FaMapMarkerAlt className="text-blue-500 text-xl mt-1" />
                  <div>
                    <p className="text-sm text-gray-600">Location</p>
                    <p className="font-semibold text-gray-800">{event.location || 'TBA'}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <FaUsers className="text-blue-500 text-xl mt-1" />
                  <div>
                    <p className="text-sm text-gray-600">Attendees</p>
                    <p className="font-semibold text-gray-800">
                      {event.capacity ? `${attendeeCount} / ${event.capacity}` : attendeeCount}
                      {isFull && <span className="badge badge-error ml-2">FULL</span>}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Additional Info for Workshops */}
            {event.type === 'workshop' && (
              <div className="bg-white rounded-2xl shadow-lg p-6">
                <h2 className="text-2xl font-bold mb-4 text-gray-800">Workshop Information</h2>
                
                {event.professors && event.professors.length > 0 && (
                  <div className="mb-4">
                    <p className="text-sm text-gray-600 mb-2">Instructors</p>
                    <div className="flex flex-wrap gap-2">
                      {event.professors.map((prof, idx) => (
                        <span key={idx} className="badge badge-info badge-lg">{prof}</span>
                      ))}
                    </div>
                  </div>
                )}

                {event.facultyResponsible && (
                  <div className="mb-4">
                    <p className="text-sm text-gray-600 mb-2">Faculty</p>
                    <p className="font-semibold text-gray-800">{event.facultyResponsible}</p>
                  </div>
                )}

                {event.fullAgenda && (
                  <div className="mb-4">
                    <p className="text-sm text-gray-600 mb-2">Agenda</p>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <p className="text-sm whitespace-pre-wrap">{event.fullAgenda}</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Attendee List - Only visible to workshop creator */}
            {event.attendeeDetails && event.attendeeDetails.length > 0 && (
              <div className="bg-white rounded-2xl shadow-lg p-6">
                <h2 className="text-2xl font-bold mb-4 text-gray-800">
                  Registered Attendees ({event.attendeeDetails.length})
                </h2>
                <div className="space-y-3">
                  {event.attendeeDetails.map((attendee) => (
                    <div 
                      key={attendee._id} 
                      className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex-shrink-0">
                        <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-lg">
                          {attendee.firstName?.[0]}{attendee.lastName?.[0]}
                        </div>
                      </div>
                      <div className="flex-grow min-w-0">
                        <p className="font-semibold text-gray-800">
                          {attendee.firstName} {attendee.lastName}
                          {attendee.username && (
                            <span className="text-sm text-gray-500 ml-2">@{attendee.username}</span>
                          )}
                        </p>
                        <p className="text-sm text-gray-600 truncate">{attendee.email}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg p-6 sticky top-6">
              <h2 className="text-xl font-bold mb-4 text-gray-800">Registration</h2>

              {/* Registration Status */}
              {isRegistered && (
                <div className="alert alert-success mb-4">
                  <FaCheckCircle />
                  <span>You're registered!</span>
                </div>
              )}

              {isPastEvent && (
                <div className="alert alert-info mb-4">
                  <span>This event has already occurred</span>
                </div>
              )}

              {isFull && !isRegistered && (
                <div className="alert alert-warning mb-4">
                  <span>This event is full</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="space-y-3">
                {!user && (
                  <button
                    onClick={() => navigate('/login')}
                    className="btn btn-primary w-full"
                  >
                    Login to Register
                  </button>
                )}

                {user && canRegister && (
                  <button
                    onClick={handleRegister}
                    disabled={processing}
                    className="btn btn-primary w-full"
                  >
                    {processing ? (
                      <span className="loading loading-spinner loading-sm"></span>
                    ) : (
                      'Register for Event'
                    )}
                  </button>
                )}

                {user && isRegistered && (
                  <button
                    onClick={handleUnregister}
                    disabled={processing}
                    className="btn btn-error w-full"
                  >
                    {processing ? (
                      <span className="loading loading-spinner loading-sm"></span>
                    ) : (
                      'Unregister'
                    )}
                  </button>
                )}
              </div>

              {/* Event Stats */}
              <div className="divider"></div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Type</span>
                  <span className="font-semibold">{event.type || 'Event'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Registered</span>
                  <span className="font-semibold">{attendeeCount}</span>
                </div>
                {event.capacity && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Capacity</span>
                    <span className="font-semibold">{event.capacity}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}