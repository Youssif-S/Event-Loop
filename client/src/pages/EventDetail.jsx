import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FaCalendarAlt, FaMapMarkerAlt, FaUsers, FaArrowLeft,
  FaCheckCircle, FaEdit, FaMoneyBillWave, FaInfoCircle, FaTimesCircle,
  FaChalkboardTeacher, FaCommentAlt, FaTrash, FaCertificate, FaFileExcel
} from 'react-icons/fa';
import toast from 'react-hot-toast';

const API_BASE = 'http://localhost:4000/api';

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  // State
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processing, setProcessing] = useState(false);

  // Registration State
  const [isRegistered, setIsRegistered] = useState(false);
  const [userRegistrationId, setUserRegistrationId] = useState(null);

  // Interaction State
  const [userRating, setUserRating] = useState(0);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  // Certificate State
  const [isRequestingCertificate, setIsRequestingCertificate] = useState(false);

  // Export State
  const [isExporting, setIsExporting] = useState(false);

  // User Helpers
  const user = useMemo(() => {
    try {
      const s = localStorage.getItem('user') || sessionStorage.getItem('user');
      return s ? JSON.parse(s) : null;
    } catch { return null; }
  }, []);

  const token = localStorage.getItem('token') || sessionStorage.getItem('token');
  const isAdmin = user?.role === 'admin';
  const isEventsOffice = user?.role === 'event_office';

  const fetchComments = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/events/${id}/comments`);
      if (res.ok) {
        const data = await res.json();
        setComments(data.comments || []);
      }
    } catch (err) {
      console.error('Failed to load comments:', err);
    }
  }, [id]);

  const checkRegistrationStatus = useCallback(async () => {
    if (!user || !token) return;
    try {
      const res = await fetch(`${API_BASE}/registrations/my-registrations`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.ok) {
        const data = await res.json();
        const allRegs = [...(data.upcoming || []), ...(data.past || [])];

        const myReg = allRegs.find(r => {
          const regEventId = r.eventId._id || r.eventId;
          return regEventId && regEventId.toString() === id;
        });

        if (myReg) {
          setIsRegistered(true);
          setUserRegistrationId(myReg.registrationId || myReg._id);
        } else {
          setIsRegistered(false);
          setUserRegistrationId(null);
        }
      }
    } catch (err) {
      console.error("Error checking registration:", err);
    }
  }, [id, user, token]);

  useEffect(() => {
    let isMounted = true;

    const fetchEventData = async () => {
      setLoading(true);
      try {
        const eventRes = await fetch(`${API_BASE}/events/${id}`, {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        });
        if (!eventRes.ok) throw new Error('Failed to load event');
        const eventData = await eventRes.json();

        if (isMounted) {
          setEvent(eventData);
          if (user && eventData.ratings) {
            const myRating = eventData.ratings.find(r => r.userId === user.id || r.userId._id === user.id);
            if (myRating) setUserRating(myRating.rating);
          }
        }

        await fetchComments();
        if (user && token) {
          await checkRegistrationStatus();
        }
      } catch (err) {
        if (isMounted) setError(err.message);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchEventData();

    return () => { isMounted = false; };
  }, [id, user, token, fetchComments, checkRegistrationStatus]);

  // --- Handlers ---

  const handleRegister = async () => {
    if (!user) return navigate('/login');

    if (event.price > 0) {
      const confirmed = window.confirm(
        `This event costs ${event.price.toFixed(2)} EGP.\n\nThe amount will be deducted from your wallet. Proceed?`
      );
      if (!confirmed) return;
    }

    setProcessing(true);
    const toastId = toast.loading('Registering...');
    try {
      const res = await fetch(`${API_BASE}/registrations/event/${id}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: `${user.firstName} ${user.lastName}`,
          email: user.email,
          universityId: user.uniId || user.gucId || 'N/A',
          role: user.role
        })
      });

      const data = await res.json();
      if (res.ok) {
        toast.success('Successfully registered!', { id: toastId });
        checkRegistrationStatus();
        const eventRes = await fetch(`${API_BASE}/events/${id}`);
        if (eventRes.ok) setEvent(await eventRes.json());
      } else {
        if (data.required !== undefined) {
          toast.error(`Insufficient Funds! Required: ${data.required} EGP`, { id: toastId });
        } else {
          toast.error(data.message || 'Registration failed', { id: toastId });
        }
      }
    } catch (err) {
      toast.error(err.message, { id: toastId });
    } finally {
      setProcessing(false);
    }
  };

  const handleUnregister = async () => {
    if (!userRegistrationId) {
      await checkRegistrationStatus();
      if (!userRegistrationId) {
        toast.error("Could not find your registration details.");
        return;
      }
    }

    if (!window.confirm('Are you sure you want to cancel your registration?')) return;

    setProcessing(true);
    const toastId = toast.loading('Cancelling...');
    try {
      const res = await fetch(`${API_BASE}/registrations/${userRegistrationId}/cancel`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || 'Registration cancelled.', { id: toastId });
        setIsRegistered(false);
        setUserRegistrationId(null);
        const eventRes = await fetch(`${API_BASE}/events/${id}`);
        if (eventRes.ok) setEvent(await eventRes.json());
      } else {
        toast.error(data.message || 'Cancellation failed', { id: toastId });
      }
    } catch (err) {
      toast.error(err.message, { id: toastId });
    } finally {
      setProcessing(false);
    }
  };

  const handleRating = async (rating) => {
    if (!user) return toast.error('Please login to rate');
    setIsSubmittingRating(true);
    try {
      const res = await fetch(`${API_BASE}/events/${id}/rate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ rating })
      });
      if (!res.ok) throw new Error('Failed to rate');
      const data = await res.json();
      setUserRating(rating);
      setEvent(prev => ({ ...prev, averageRating: data.averageRating }));
      toast.success('Rating submitted!');
    } catch (err) { toast.error(err.message); }
    finally { setIsSubmittingRating(false); }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!user) return toast.error('Please login to comment');
    if (!newComment.trim()) return;
    setIsSubmittingComment(true);
    try {
      const res = await fetch(`${API_BASE}/events/${id}/comment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ text: newComment })
      });
      if (res.ok) {
        setNewComment('');
        fetchComments();
        toast.success('Comment posted');
      } else {
        const data = await res.json();
        toast.error(data.message || 'Failed to post comment');
      }
    } catch (err) { toast.error(err.message); }
    finally { setIsSubmittingComment(false); }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm("Delete this comment?")) return;
    try {
      const res = await fetch(`${API_BASE}/events/${id}/comments/${commentId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchComments();
        toast.success('Comment deleted');
      }
    } catch (err) { toast.error(err.message); }
  }

  const handleRequestCertificate = async () => {
    if (!user) return toast.error('Please login to request a certificate');

    if (!window.confirm('Request your Certificate of Attendance?')) return;

    setIsRequestingCertificate(true);
    const toastId = toast.loading('Requesting certificate...');
    try {
      const res = await fetch(`${API_BASE}/events/${id}/request-certificate`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await res.json();

      if (res.ok) {
        toast.success(`Certificate sent to ${data.email}`, { id: toastId });
      } else {
        toast.error(data.message || 'Failed to request certificate', { id: toastId });
      }
    } catch (err) {
      toast.error('An error occurred', { id: toastId });
    } finally {
      setIsRequestingCertificate(false);
    }
  };

  const handleExportAttendees = async () => {
    if (!event) return;
    if (event.type === 'conference') return toast.error('Export is not available for conferences.');
    if (!event.attendees || event.attendees.length === 0) return toast.error('No registered attendees found.');

    if (!window.confirm(`Export ${event.attendees.length} attendees?`)) return;

    setIsExporting(true);
    const toastId = toast.loading('Exporting...');
    try {
      const res = await fetch(`${API_BASE}/events/${id}/export-attendees`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({ message: 'Failed to export' }));
        toast.error(data.message || 'Failed to export', { id: toastId });
        return;
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      const sanitizedTitle = event.title.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 50);
      const date = new Date().toISOString().split('T')[0];
      const filename = `${sanitizedTitle}_Attendees_${date}.xlsx`;

      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('Export successful!', { id: toastId });
    } catch (err) {
      toast.error('Export failed', { id: toastId });
    } finally {
      setIsExporting(false);
    }
  };

  // --- Render Helpers ---
  const formatDate = (d) => new Date(d).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });
  const formatTime = (d) => new Date(d).toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit'
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center p-4">
        <div className="card bg-base-100 shadow-xl max-w-md w-full text-center p-8">
          <FaTimesCircle className="text-5xl text-error mx-auto mb-4" />
          <h2 className="text-2xl font-bold mb-2">Error Loading Event</h2>
          <p className="text-base-content/60 mb-6">{error || 'Event not found'}</p>
          <button onClick={() => navigate(-1)} className="btn btn-outline">Go Back</button>
        </div>
      </div>
    );
  }

  const now = new Date();
  const eventStart = new Date(event.startAt);
  const eventEnd = event.endAt ? new Date(event.endAt) : eventStart;
  const isPast = eventStart < now;
  const hasStarted = eventStart <= now;
  const isFull = event.capacity && (event.attendees?.length || 0) >= event.capacity;
  const attendeeCount = event.attendees?.length || 0;

  const canRequestCertificate = event.type === 'workshop'
    && event.pendingApproval === 'Accepted'
    && isRegistered
    && hasEnded;

  return (
    <div className="min-h-screen bg-base-200 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        <button onClick={() => navigate(-1)} className="btn btn-ghost gap-2 mb-6">
          <FaArrowLeft /> Back
        </button>

        {/* Hero Section */}
        <div className="card bg-base-100 shadow-xl mb-8 overflow-hidden">
          <div className="card-body p-8 relative">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full -mr-32 -mt-32 pointer-events-none"></div>

            <div className="relative z-10">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                <div>
                  <div className="flex gap-2 mb-3">
                    <div className="badge badge-primary font-bold uppercase">{event.type}</div>
                    {isPast && <div className="badge badge-ghost font-bold uppercase">Past Event</div>}
                    {isFull && !isRegistered && <div className="badge badge-error font-bold uppercase">Full Capacity</div>}
                    {event.allowedRoles?.map(r => (
                      <div key={r} className="badge badge-secondary badge-outline font-bold uppercase">{r.replace('_', ' ')}</div>
                    ))}
                  </div>
                  <h1 className="text-4xl md:text-5xl font-extrabold text-base-content mb-4">{event.title}</h1>
                </div>
                <div className={`badge ${event.price > 0 ? 'badge-success' : 'badge-info'} badge-lg p-4 text-lg font-bold`}>
                  <FaMoneyBillWave className="mr-2" />
                  {event.price > 0 ? `${event.price} EGP` : 'Free'}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                <div className="flex items-center gap-3 p-4 bg-base-200 rounded-2xl">
                  <div className="p-3 bg-primary/10 rounded-xl text-primary"><FaCalendarAlt size={20} /></div>
                  <div>
                    <p className="text-sm text-base-content/60 font-medium">Date & Time</p>
                    <p className="font-semibold">{formatDate(event.startAt)}</p>
                    <p className="text-sm">{formatTime(event.startAt)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-4 bg-base-200 rounded-2xl">
                  <div className="p-3 bg-error/10 rounded-xl text-error"><FaMapMarkerAlt size={20} /></div>
                  <div>
                    <p className="text-sm text-base-content/60 font-medium">Location</p>
                    <p className="font-semibold">{event.location || 'TBA'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-4 bg-base-200 rounded-2xl">
                  <div className="p-3 bg-secondary/10 rounded-xl text-secondary"><FaUsers size={20} /></div>
                  <div>
                    <p className="text-sm text-base-content/60 font-medium">Attendees</p>
                    <p className="font-semibold">{attendeeCount} / {event.capacity || '∞'}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-8">
            <div className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <h2 className="card-title text-2xl mb-4"><FaInfoCircle className="text-primary" /> About Event</h2>
                <p className="whitespace-pre-line leading-relaxed text-lg">{event.description || 'No description provided.'}</p>
              </div>
            </div>

            {event.type === 'workshop' && (
              <div className="card bg-base-100 shadow-xl">
                <div className="card-body">
                  <h2 className="card-title text-2xl mb-6"><FaChalkboardTeacher className="text-primary" /> Workshop Details</h2>
                  <div className="space-y-4">
                    {event.professors?.length > 0 && (
                      <div>
                        <h3 className="text-sm font-bold text-base-content/60 uppercase tracking-wider mb-2">Instructors</h3>
                        <div className="flex flex-wrap gap-2">
                          {event.professors.map((p, i) => (
                            <span key={i} className="badge badge-ghost p-3">{p}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {event.fullAgenda && (
                      <div className="bg-base-200 p-6 rounded-2xl">
                        <h3 className="text-sm font-bold text-base-content/60 uppercase tracking-wider mb-2">Agenda</h3>
                        <p className="whitespace-pre-wrap">{event.fullAgenda}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {hasStarted && (
              <div className="alert bg-base-100 shadow-lg">
                <div>
                  <h3 className="font-bold text-lg">{isRegistered ? 'Rate this event' : 'Event Rating'}</h3>
                  <div className="text-sm">Average Rating: <span className="font-bold text-primary">{event.averageRating?.toFixed(1) || 'N/A'}</span> / 5</div>
                </div>
                {isRegistered && (
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star}
                        disabled={isSubmittingRating}
                        onClick={() => handleRating(star)}
                        className={`btn btn-ghost btn-sm btn-circle text-xl ${star <= (userRating || event.averageRating || 0) ? 'text-warning' : 'text-base-content/20'}`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <h2 className="card-title text-2xl mb-6"><FaCommentAlt className="text-primary" /> Discussion</h2>

                {(isRegistered || isAdmin) && (
                  <form onSubmit={handleCommentSubmit} className="mb-8">
                    <textarea
                      className="textarea textarea-bordered w-full text-base mb-2"
                      placeholder="Share your thoughts..."
                      rows="3"
                      value={newComment}
                      onChange={e => setNewComment(e.target.value)}
                      disabled={isSubmittingComment}
                    />
                    <div className="flex justify-end">
                      <button type="submit" className={`btn btn-primary ${isSubmittingComment ? 'loading' : ''}`} disabled={!newComment.trim() || isSubmittingComment}>
                        Post Comment
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-6">
                  {comments.map(comment => (
                    <div key={comment._id} className="flex gap-4">
                      <div className="avatar placeholder">
                        <div className="bg-neutral-focus text-neutral-content rounded-full w-12">
                          <span className="text-xl">{comment.userId?.firstName?.[0] || '?'}</span>
                        </div>
                      </div>
                      <div className="flex-grow bg-base-200 p-4 rounded-2xl rounded-tl-none">
                        <div className="flex justify-between items-start mb-1">
                          <span className="font-bold">
                            {comment.userId?.firstName} {comment.userId?.lastName}
                          </span>
                          <span className="text-xs text-base-content/60">{new Date(comment.createdAt).toLocaleDateString()}</span>
                        </div>
                        <p>{comment.text}</p>
                        {(isAdmin || user?.id === comment.userId?._id) && (
                          <button onClick={() => handleDeleteComment(comment._id)} className="btn btn-ghost btn-xs text-error mt-2 gap-1">
                            <FaTrash /> Delete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {comments.length === 0 && <p className="text-center text-base-content/60 py-4">No comments yet.</p>}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Sticky Action Card */}
          <div className="lg:col-span-1">
            <div className="sticky top-8 card bg-base-100 shadow-xl border-2 border-primary/10">
              <div className="card-body">
                <h3 className="card-title text-xl mb-4">Registration</h3>

                <div className="mb-6">
                  {isRegistered ? (
                    <div className="alert alert-success">
                      <FaCheckCircle />
                      <div>
                        <h3 className="font-bold">Registered!</h3>
                        <div className="text-xs">{isPast ? 'Thanks for attending.' : 'See you there.'}</div>
                      </div>
                    </div>
                  ) : isPast ? (
                    <div className="alert">Event has ended</div>
                  ) : isFull ? (
                    <div className="alert alert-error">Sold Out</div>
                  ) : (
                    <div className="alert alert-info">
                      <div>
                        <h3 className="font-bold">Spots available!</h3>
                        <div className="text-xs">{event.capacity && `${event.capacity - attendeeCount} remaining`}</div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  {!user ? (
                    <button onClick={() => navigate('/login')} className="btn btn-primary w-full btn-lg">Login to Register</button>
                  ) : isRegistered ? (
                    <>
                      {canRequestCertificate && (
                        <button
                          onClick={handleRequestCertificate}
                          disabled={isRequestingCertificate}
                          className={`btn btn-success w-full ${isRequestingCertificate ? 'loading' : ''}`}
                        >
                          {!isRequestingCertificate && <><FaCertificate /> Get Certificate</>}
                        </button>
                      )}
                      <button
                        onClick={handleUnregister}
                        disabled={processing || isPast}
                        className={`btn btn-outline btn-error w-full ${processing ? 'loading' : ''}`}
                      >
                        {!processing && (isPast ? 'Registration Closed' : 'Cancel Registration')}
                      </button>
                    </>
                  ) : !isPast && !isFull ? (
                    <button
                      onClick={handleRegister}
                      disabled={processing}
                      className={`btn btn-primary w-full btn-lg ${processing ? 'loading' : ''}`}
                    >
                      {!processing && (event.price > 0 ? `Pay ${event.price} EGP & Join` : 'Register Now - Free')}
                    </button>
                  ) : null}
                </div>

                {isAdmin && (
                  <button onClick={() => navigate(`/events/${id}/edit`)} className="btn btn-ghost w-full mt-4 gap-2">
                    <FaEdit /> Edit Event
                  </button>
                )}

                {(isEventsOffice || isAdmin) && event.type !== 'conference' && event.attendees?.length > 0 && (
                  <button onClick={handleExportAttendees} disabled={isExporting} className={`btn btn-success w-full mt-3 gap-2 ${isExporting ? 'loading' : ''}`}>
                    {!isExporting && <><FaFileExcel /> Export Attendees ({event.attendees.length})</>}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}