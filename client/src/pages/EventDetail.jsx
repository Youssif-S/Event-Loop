import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  FaCalendarAlt, FaMapMarkerAlt, FaUsers, FaArrowLeft,
  FaCheckCircle, FaEdit, FaMoneyBillWave, FaInfoCircle, FaTimesCircle,
  FaChalkboardTeacher, FaCommentAlt, FaTrash, FaCertificate, FaFileExcel,
  FaClock, FaShareAlt, FaHeart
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
  const [isRegistered, setIsRegistered] = useState(false);
  const [userRegistrationId, setUserRegistrationId] = useState(null);
  const [userRating, setUserRating] = useState(0);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isRequestingCertificate, setIsRequestingCertificate] = useState(false);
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
        if (user && token) await checkRegistrationStatus();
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
      if (!window.confirm(`This event costs ${event.price.toFixed(2)} EGP. Proceed?`)) return;
    }

    setProcessing(true);
    const toastId = toast.loading('Registering...');
    try {
      const res = await fetch(`${API_BASE}/registrations/event/${id}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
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
        // Refresh event to update capacity
        const eventRes = await fetch(`${API_BASE}/events/${id}`);
        if (eventRes.ok) setEvent(await eventRes.json());
      } else {
        toast.error(data.message || 'Registration failed', { id: toastId });
      }
    } catch (err) { toast.error(err.message, { id: toastId }); }
    finally { setProcessing(false); }
  };

  const handleUnregister = async () => {
    if (!window.confirm('Cancel your registration?')) return;
    setProcessing(true);
    const toastId = toast.loading('Cancelling...');
    try {
      const res = await fetch(`${API_BASE}/registrations/${userRegistrationId}/cancel`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
      });
      if (res.ok) {
        toast.success('Registration cancelled.', { id: toastId });
        setIsRegistered(false);
        setUserRegistrationId(null);
        const eventRes = await fetch(`${API_BASE}/events/${id}`);
        if (eventRes.ok) setEvent(await eventRes.json());
      } else {
        toast.error('Cancellation failed', { id: toastId });
      }
    } catch (err) { toast.error(err.message, { id: toastId }); }
    finally { setProcessing(false); }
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
      } else { toast.error('Failed to post comment'); }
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
      if (res.ok) { fetchComments(); toast.success('Comment deleted'); }
    } catch (err) { toast.error(err.message); }
  }

  const handleRequestCertificate = async () => {
    if (!user) return toast.error('Login required');
    if (!window.confirm('Request Certificate?')) return;
    setIsRequestingCertificate(true);
    const toastId = toast.loading('Requesting...');
    try {
      const res = await fetch(`${API_BASE}/events/${id}/request-certificate`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (res.ok) toast.success(`Sent to ${data.email}`, { id: toastId });
      else toast.error(data.message || 'Failed', { id: toastId });
    } catch (err) { toast.error('Error', { id: toastId }); }
    finally { setIsRequestingCertificate(false); }
  };

  const handleExportAttendees = async () => {
    if (!event || event.attendees?.length === 0) return toast.error('No attendees');
    if (!window.confirm(`Export ${event.attendees.length} attendees?`)) return;
    setIsExporting(true);
    const toastId = toast.loading('Exporting...');
    try {
      const res = await fetch(`${API_BASE}/events/${id}/export-attendees`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${event.title.substring(0, 20)}_Attendees.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Export successful!', { id: toastId });
    } catch (err) { toast.error('Export failed', { id: toastId }); }
    finally { setIsExporting(false); }
  };

  // --- Render Helpers ---
  const formatDate = (d) => new Date(d).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const formatTime = (d) => new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  if (loading) return <div className="min-h-screen bg-base-200 flex items-center justify-center"><span className="loading loading-spinner loading-lg text-primary"></span></div>;
  if (error || !event) return <div className="min-h-screen bg-base-200 flex items-center justify-center"><div className="text-center"><FaTimesCircle className="text-5xl text-error mx-auto mb-4" /><h2 className="text-2xl font-bold">Error Loading Event</h2><p className="text-base-content/60 mb-6">{error || 'Event not found'}</p><button onClick={() => navigate(-1)} className="btn btn-outline">Go Back</button></div></div>;

  const now = new Date();
  const eventStart = new Date(event.startAt);
<<<<<<< HEAD
  const eventEnd = event.endAt ? new Date(event.endAt) : eventStart;
  const registrationDeadline = event.registrationDeadline ? new Date(event.registrationDeadline) : eventStart;
=======
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a
  const isPast = eventStart < now;
  const hasStarted = eventStart <= now;
  const isRegistrationClosed = registrationDeadline < now;
  const isFull = event.capacity && (event.attendees?.length || 0) >= event.capacity;
  const attendeeCount = event.attendees?.length || 0;
  const canRequestCertificate = event.type === 'workshop' && event.pendingApproval === 'Accepted' && isRegistered && isPast;

  return (
    <div className="min-h-screen bg-base-200/50 pb-20">
      {/* Hero Section */}
      <div className="relative bg-base-100 shadow-sm border-b border-base-200 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-secondary/5"></div>
        <div className="absolute -right-20 -top-20 w-96 h-96 bg-primary/10 rounded-full blur-3xl"></div>

        <div className="container mx-auto px-4 py-12 relative z-10">
          <button onClick={() => navigate(-1)} className="btn btn-ghost btn-sm gap-2 mb-8 rounded-full hover:bg-white/50">
            <FaArrowLeft /> Back to Events
          </button>

          <div className="flex flex-col lg:flex-row justify-between gap-8 items-start">
            <div className="flex-1">
              <div className="flex flex-wrap gap-2 mb-4">
                <span className="badge badge-primary badge-lg font-bold uppercase tracking-wider py-3">{event.type}</span>
                {isPast && <span className="badge badge-ghost badge-lg font-bold uppercase py-3">Past Event</span>}
                {isFull && !isRegistered && <span className="badge badge-error badge-lg font-bold uppercase py-3 text-white">Sold Out</span>}
              </div>

              <h1 className="text-4xl md:text-6xl font-black text-base-content mb-6 leading-tight">
                {event.title}
              </h1>

              <div className="flex flex-wrap gap-6 text-base-content/70 font-medium text-lg">
                <div className="flex items-center gap-2">
                  <FaCalendarAlt className="text-primary" />
                  {formatDate(event.startAt)}
                </div>
                <div className="flex items-center gap-2">
                  <FaClock className="text-primary" />
                  {formatTime(event.startAt)}
                </div>
                <div className="flex items-center gap-2">
                  <FaMapMarkerAlt className="text-primary" />
                  {event.location || 'TBA'}
                </div>
              </div>
            </div>

            {/* Price Tag */}
            <div className="bg-white/50 backdrop-blur-md p-6 rounded-3xl border border-white/20 shadow-xl text-center min-w-[200px]">
              <div className="text-sm font-bold text-base-content/50 uppercase tracking-wider mb-1">Price</div>
              <div className={`text-4xl font-black ${event.price > 0 ? 'text-primary' : 'text-success'}`}>
                {event.price > 0 ? `${event.price} EGP` : 'Free'}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-12 max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Left Column: Details */}
          <div className="lg:col-span-2 space-y-10">
            {/* About */}
            <section>
              <h2 className="text-2xl font-black mb-6 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary"><FaInfoCircle /></div>
                About Event
              </h2>
              <div className="card bg-base-100 shadow-xl rounded-[2.5rem] border border-base-200">
                <div className="card-body p-8">
                  <p className="whitespace-pre-line text-lg leading-relaxed text-base-content/80">
                    {event.description || 'No description provided.'}
                  </p>
                </div>
              </div>
            </section>

            {/* Workshop Details */}
            {event.type === 'workshop' && (
              <section>
                <h2 className="text-2xl font-black mb-6 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-secondary/10 flex items-center justify-center text-secondary"><FaChalkboardTeacher /></div>
                  Workshop Details
                </h2>
                <div className="card bg-base-100 shadow-xl rounded-[2.5rem] border border-base-200">
                  <div className="card-body p-8 space-y-6">
                    {event.professors?.length > 0 && (
                      <div>
                        <h3 className="text-sm font-bold text-base-content/40 uppercase tracking-wider mb-3">Instructors</h3>
                        <div className="flex flex-wrap gap-2">
                          {event.professors.map((p, i) => (
                            <span key={i} className="badge badge-lg badge-outline gap-2 py-4 px-4">
                              <div className="w-2 h-2 rounded-full bg-primary"></div> {p}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {event.fullAgenda && (
                      <div className="bg-base-200/50 p-6 rounded-2xl">
                        <h3 className="text-sm font-bold text-base-content/40 uppercase tracking-wider mb-3">Agenda</h3>
                        <p className="whitespace-pre-wrap font-mono text-sm">{event.fullAgenda}</p>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Discussion */}
            <section>
              <h2 className="text-2xl font-black mb-6 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent"><FaCommentAlt /></div>
                Discussion
              </h2>
              <div className="card bg-base-100 shadow-xl rounded-[2.5rem] border border-base-200">
                <div className="card-body p-8">
                  {(isRegistered || isAdmin) ? (
                    <form onSubmit={handleCommentSubmit} className="mb-8 relative">
                      <textarea
                        className="textarea textarea-bordered w-full text-lg p-4 rounded-2xl focus:ring-2 focus:ring-primary focus:border-transparent min-h-[120px]"
                        placeholder="Share your thoughts..."
                        value={newComment}
                        onChange={e => setNewComment(e.target.value)}
                        disabled={isSubmittingComment}
                      />
                      <button
                        type="submit"
                        className={`btn btn-primary absolute bottom-4 right-4 rounded-xl ${isSubmittingComment ? 'loading' : ''}`}
                        disabled={!newComment.trim() || isSubmittingComment}
                      >
                        Post
                      </button>
                    </form>
                  ) : (
                    <div className="alert bg-base-200/50 mb-8">
                      <FaInfoCircle /> <span>Register to join the discussion.</span>
                    </div>
                  )}

                  <div className="space-y-6">
                    {comments.map(comment => (
                      <div key={comment._id} className="flex gap-4 group">
                        <div className="avatar placeholder">
                          <div className="bg-neutral text-neutral-content rounded-full w-12 h-12 shadow-md">
                            <span className="text-xl font-bold">{comment.userId?.firstName?.[0] || '?'}</span>
                          </div>
                        </div>
                        <div className="flex-grow">
                          <div className="bg-base-200/50 p-5 rounded-3xl rounded-tl-none hover:bg-base-200 transition-colors">
                            <div className="flex justify-between items-center mb-2">
                              <span className="font-bold text-lg">
                                {comment.userId?.firstName} {comment.userId?.lastName}
                              </span>
                              <span className="text-xs text-base-content/40 font-bold">{new Date(comment.createdAt).toLocaleDateString()}</span>
                            </div>
                            <p className="text-base-content/80">{comment.text}</p>
                          </div>
                          {(isAdmin || user?.id === comment.userId?._id) && (
                            <button onClick={() => handleDeleteComment(comment._id)} className="btn btn-ghost btn-xs text-error mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <FaTrash /> Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                    {comments.length === 0 && <p className="text-center text-base-content/40 italic py-8">No comments yet. Be the first to say something!</p>}
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Sticky Sidebar */}
          <div className="lg:col-span-1">
<<<<<<< HEAD
            <div className="sticky top-8 bg-white rounded-3xl shadow-xl p-6 md:p-8 border-2 border-indigo-50/50">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Registration</h3>
              
              <div className="mb-6">
                {isRegistered ? (
                  <div className="bg-green-50 text-green-700 p-4 rounded-2xl flex items-center gap-3">
                    <FaCheckCircle className="text-2xl" />
                    <div>
                      <p className="font-bold">You are registered!</p>
                      <p className="text-sm opacity-80">{isPast ? 'Thanks for attending.' : 'See you there.'}</p>
                    </div>
                  </div>
                ) : isPast ? (
                  <div className="bg-gray-100 text-gray-600 p-4 rounded-2xl text-center font-semibold">
                    Event has ended
                  </div>
                ) : isRegistrationClosed ? (
                  <div className="bg-orange-50 text-orange-600 p-4 rounded-2xl text-center font-semibold">
                    Registration Closed
                  </div>
                ) : isFull ? (
                  <div className="bg-red-50 text-red-600 p-4 rounded-2xl text-center font-semibold">
                    Sold Out
                  </div>
                ) : (
                  <div className="bg-blue-50 text-blue-700 p-4 rounded-2xl text-center">
                    <p className="font-semibold">Spots available!</p>
                    {event.capacity && <p className="text-sm opacity-75">{event.capacity - attendeeCount} remaining</p>}
                  </div>
                )}
              </div>
=======
            <div className="sticky top-8 space-y-6">
              {/* Registration Card */}
              <div className="card bg-base-100 shadow-2xl rounded-[2.5rem] border border-base-200 overflow-hidden">
                <div className="card-body p-8">
                  <h3 className="text-xl font-black mb-6">Registration</h3>
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a

                  <div className="mb-6">
                    {isRegistered ? (
                      <div className="alert alert-success shadow-lg rounded-2xl border-0 text-white">
                        <FaCheckCircle className="text-2xl" />
                        <div>
                          <h3 className="font-bold text-lg">You're going!</h3>
                          <div className="text-xs opacity-90">Ticket confirmed.</div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between p-4 bg-base-200 rounded-3xl">
                        <span className="text-sm font-bold text-base-content/60">Spots Left</span>
                        <span className="text-xl font-black">{event.capacity ? event.capacity - attendeeCount : '∞'}</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    {!user ? (
                      <button onClick={() => navigate('/login')} className="btn btn-primary w-full btn-lg rounded-xl">Login to Register</button>
                    ) : isRegistered ? (
                      <>
                        {canRequestCertificate && (
                          <button
                            onClick={handleRequestCertificate}
                            disabled={isRequestingCertificate}
                            className="btn btn-success w-full rounded-xl shadow-lg shadow-success/20 text-white"
                          >
                            {isRequestingCertificate ? <span className="loading loading-spinner"></span> : <><FaCertificate /> Get Certificate</>}
                          </button>
                        )}
                        <button
                          onClick={handleUnregister}
                          disabled={processing || isPast}
                          className="btn btn-outline btn-error w-full rounded-xl hover:shadow-lg hover:shadow-error/20"
                        >
                          {processing ? <span className="loading loading-spinner"></span> : (isPast ? 'Registration Closed' : 'Cancel Registration')}
                        </button>
                      </>
                    ) : !isPast && !isFull ? (
                      <button
                        onClick={handleRegister}
                        disabled={processing}
                        className="btn btn-primary w-full btn-lg rounded-xl shadow-xl shadow-primary/30 hover:scale-[1.02] transition-transform"
                      >
                        {processing ? <span className="loading loading-spinner"></span> : (event.price > 0 ? `Pay ${event.price} EGP & Join` : 'Register Now')}
                      </button>
                    ) : (
                      <button disabled className="btn btn-disabled w-full rounded-xl">Unavailable</button>
                    )}
                  </div>

                  {isAdmin && (
                    <div className="divider my-6">Admin</div>
                  )}

                  {isAdmin && (
                    <button onClick={() => navigate(`/events/${id}/edit`)} className="btn btn-ghost w-full gap-2 rounded-xl border-2 border-base-200">
                      <FaEdit /> Edit Event
                    </button>
<<<<<<< HEAD
                  </>
                ) : !isPast && !isFull && !isRegistrationClosed ? (
                   <button 
                     onClick={handleRegister}
                     disabled={processing}
                     className={`w-full py-4 rounded-xl font-bold text-lg text-white shadow-md hover:shadow-xl hover:-translate-y-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 ${
                        event.price > 0 
                        ? 'bg-gradient-to-r from-green-500 to-emerald-600' 
                        : 'bg-gradient-to-r from-blue-600 to-indigo-600'
                     }`}
                   >
                      {processing ? (
                        <span className="inline-block w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        event.price > 0 ? `Pay ${event.price} EGP & Join` : 'Register Now - Free'
                      )}
                   </button>
                ) : null}
=======
                  )}

                  {(isEventsOffice || isAdmin) && event.type !== 'conference' && event.attendees?.length > 0 && (
                    <button onClick={handleExportAttendees} disabled={isExporting} className="btn btn-ghost w-full gap-2 rounded-xl border-2 border-base-200 mt-2">
                      {isExporting ? <span className="loading loading-spinner"></span> : <><FaFileExcel /> Export List</>}
                    </button>
                  )}
                </div>
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a
              </div>

              {/* Rating Card (if started) */}
              {hasStarted && (
                <div className="card bg-base-100 shadow-xl rounded-[2.5rem] border border-base-200">
                  <div className="card-body p-8 text-center">
                    <h3 className="text-lg font-bold mb-2">Event Rating</h3>
                    <div className="text-4xl font-black text-primary mb-4">{event.averageRating?.toFixed(1) || '0.0'}</div>
                    {isRegistered && (
                      <div className="flex justify-center gap-1">
                        {[1, 2, 3, 4, 5].map(star => (
                          <button
                            key={star}
                            disabled={isSubmittingRating}
                            onClick={() => handleRating(star)}
                            className={`btn btn-ghost btn-circle text-2xl transition-all hover:scale-110 ${star <= (userRating || event.averageRating || 0) ? 'text-warning' : 'text-base-content/10'}`}
                          >
                            ★
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}