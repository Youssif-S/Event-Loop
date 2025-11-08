import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FaCalendarAlt, FaMapMarkerAlt, FaClock, FaUsers, FaDollarSign, FaArrowLeft, FaCheckCircle, FaEdit } from 'react-icons/fa';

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
  const [userRating, setUserRating] = useState(0);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [loadingComments, setLoadingComments] = useState(false);
  const user = getUser();
  const isAdmin = user?.role === 'admin' || user?.role === 'event_office';

  useEffect(() => {
    fetchEventDetails();
    fetchComments();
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

  const fetchComments = async () => {
    setLoadingComments(true);
    try {
      const response = await fetch(`${API_BASE}/events/${id}/comments`);
      if (response.ok) {
        const data = await response.json();
        setComments(data.comments || []);
      }
    } catch (err) {
      console.error('Failed to load comments:', err);
    } finally {
      setLoadingComments(false);
    }
  };
  const handleRating = async (rating) => {
    const token = getToken(); 
    if (!token) {
      alert('Please login to rate this event');
      return;
    }
    
    setIsSubmittingRating(true);
    try {
      const response = await fetch(`${API_BASE}/events/${id}/rate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ rating })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to submit rating');
      }
      
      const data = await response.json();
      setUserRating(rating);
      
      // Update event's average rating in state
      setEvent(prev => ({
        ...prev,
        averageRating: data.averageRating,
        ratings: [...(prev.ratings || []), { userId: 'current', rating }]
      }));
      
      alert('Rating submitted successfully!');
    } catch (err) {
      alert(err.message);
    } finally {
      setIsSubmittingRating(false);
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    
    const token = getToken();
    if (!token) {
      alert('Please login to comment');
      return;
    }
    
    if (!newComment.trim()) {
      alert('Please enter a comment');
      return;
    }
    
    setIsSubmittingComment(true);
    try {
      const response = await fetch(`${API_BASE}/events/${id}/comment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ text: newComment })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to submit comment');
      }
      
      const data = await response.json();
      
      // Add new comment to the list
      setComments(prev => [data.comment, ...prev]);
      setNewComment('');
      alert('Comment added successfully!');
    } catch (err) {
      alert(err.message);
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) {
      return;
    }
    
    const token = getToken();
    try {
      const response = await fetch(`${API_BASE}/events/${id}/comments/${commentId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to delete comment');
      }
      
      // Remove comment from list
      setComments(prev => prev.filter(c => c._id !== commentId));
      alert('Comment deleted successfully!');
    } catch (err) {
      alert(err.message);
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
            onClick={() => {
              // Smart navigation - go back to appropriate dashboard
              if (user?.role === 'admin') {
                navigate('/admin/events');
              } else if (user?.role === 'event_office') {
                navigate('/events-office/events');
              } else {
                navigate('/events/browse');
              }
            }}
            className="btn btn-sm bg-white text-blue-600 hover:bg-blue-50 border-0 mb-4"
          >
            <FaArrowLeft className="mr-2" /> Back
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
        {/* Admin Actions Bar */}
        {isAdmin && (
          <div className="bg-gradient-to-r from-purple-500 to-indigo-600 rounded-2xl shadow-lg p-6 mb-6 text-white">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="text-white font-bold uppercase tracking-wide">
                  {user?.role === 'admin' ? 'ADMIN VIEW' : 'EVENTS OFFICE VIEW'}
                </div>
                <p className="text-sm opacity-90">
                  You have full management access to this event
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => navigate(`/events/${id}/edit`)}
                  className="btn btn-sm bg-purple-700 hover:bg-purple-600 text-white border-0"
                >
                  <FaEdit className="mr-1" /> Edit Event
                </button>
                {event.type === 'bazaar' && user?.role === 'admin' && (
                  <button
                    onClick={() => navigate(`/admin/bazaar/${id}/applications`)}
                    className="btn btn-sm bg-purple-700 hover:bg-purple-600 text-white border-0"
                  >
                    View Applications
                  </button>
                )}
                {event.type === 'bazaar' && user?.role === 'event_office' && (
                  <button
                    onClick={() => navigate(`/events-office/bazaar/${id}/applications`)}
                    className="btn btn-sm bg-purple-700 hover:bg-purple-600 text-white border-0"
                  >
                    View Applications
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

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

            {/* Rating Section */}
            {event && event.registeredUsers?.includes(user?.id) && (
              <div className="card bg-base-100 shadow-xl mt-6">
                <div className="card-body">
                  <h3 className="card-title text-base-content mb-4">Rate this Event</h3>
                  
                  {/* Display average rating */}
                  <div className="flex items-center gap-2 mb-4">
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map(star => (
                        <span key={star} className="text-2xl">
                          {star <= Math.round(event.averageRating || 0) ? '⭐' : '☆'}
                        </span>
                      ))}
                    </div>
                    <span className="text-base-content opacity-70">
                      {event.averageRating 
                        ? `${event.averageRating} (${event.ratings?.length || 0} ratings)` 
                        : 'No ratings yet'}
                    </span>
                  </div>
                  
                  {/* User rating input */}
                  <div>
                    <p className="text-sm text-base-content opacity-70 mb-2">
                      Your rating:
                    </p>
                    <div className="flex gap-2">
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => handleRating(star)}
                          disabled={isSubmittingRating}
                          className="text-3xl hover:scale-110 transition-transform disabled:opacity-50"
                        >
                          {star <= userRating ? '⭐' : '☆'}
                        </button>
                      ))}
                    </div>
                    {isSubmittingRating && (
                      <p className="text-sm text-base-content opacity-50 mt-2">
                        Submitting rating...
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
            {/* Comments Section - Now visible to admins even if not registered */}
            {event && (event.registeredUsers?.includes(user?.id) || isAdmin) && (
              <div className="bg-white rounded-2xl shadow-lg p-6">
                <h2 className="text-2xl font-bold mb-4 text-gray-800 flex items-center gap-2">
                  Comments
                  {isAdmin && (
                    <span className="badge badge-sm badge-info">Admin: Can moderate</span>
                  )}
                </h2>
                
                {/* Comment Form - Only for registered users, not just for viewing */}
                {event.registeredUsers?.includes(user?.id) && (
                  <form onSubmit={handleCommentSubmit} className="mb-6">
                    <textarea
                      className="textarea textarea-bordered w-full mb-2"
                      placeholder="Share your thoughts about this event..."
                      rows="3"
                      maxLength="500"
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      disabled={isSubmittingComment}
                    />
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-500">
                        {newComment.length}/500 characters
                      </span>
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={isSubmittingComment || !newComment.trim()}
                      >
                        {isSubmittingComment ? (
                          <span className="loading loading-spinner loading-sm"></span>
                        ) : (
                          'Post Comment'
                        )}
                      </button>
                    </div>
                  </form>
                )}
                
                {/* Admin Notice if just viewing */}
                {isAdmin && !event.registeredUsers?.includes(user?.id) && (
                  <div className="alert alert-info mb-4">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                    <span>You're viewing comments as an admin. You can delete inappropriate comments.</span>
                  </div>
                )}
                
                {/* Comments List */}
                <div className="space-y-4">
                  {loadingComments ? (
                    <div className="flex justify-center py-4">
                      <span className="loading loading-spinner loading-md"></span>
                    </div>
                  ) : comments.length === 0 ? (
                    <p className="text-center text-gray-500 py-4">
                      No comments yet. Be the first to share your thoughts!
                    </p>
                  ) : (
                    comments.map((comment) => (
                      <div key={comment._id} className="bg-gray-50 rounded-lg p-4">
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold">
                              {comment.userId?.firstName?.[0]}{comment.userId?.lastName?.[0]}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-800">
                                {comment.userId?.firstName} {comment.userId?.lastName}
                              </p>
                              <p className="text-xs text-gray-500">
                                {new Date(comment.createdAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </p>
                            </div>
                          </div>
                          {(user?.id === comment.userId?._id || isAdmin) && (
                            <button
                              onClick={() => handleDeleteComment(comment._id)}
                              className="btn btn-ghost btn-sm text-error"
                              title={isAdmin && user?.id !== comment.userId?._id ? "Delete comment (Admin)" : "Delete comment"}
                            >
                              ✕
                            </button>
                          )}
                        </div>
                        <p className="text-gray-700 ml-13">{comment.text}</p>
                      </div>
                    ))
                  )}
                </div>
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