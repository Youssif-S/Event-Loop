import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  FaCalendarAlt, FaMapMarkerAlt, FaClock, FaUsers, FaArrowLeft, 
  FaCheckCircle, FaEdit, FaMoneyBillWave, FaInfoCircle, FaTimesCircle,
  FaChalkboardTeacher, FaCommentAlt, FaTrash, FaCertificate, FaFileExcel,
  FaHourglassHalf, FaTicketAlt, FaExchangeAlt
} from 'react-icons/fa';
import EventPaymentModal from '../components/EventPaymentModal';
import AddToCalendarButton from '../components/AddToCalendarButton';
import LinkedInCertificateButton from '../components/LinkedInCertificateButton';
import ConflictWarningModal from '../components/ConflictWarningModal';
import TicketListingModal from '../components/TicketListingModal';
import ResaleTicketCard from '../components/ResaleTicketCard';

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

  // Payment Modal State
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  // Conflict Warning Modal State
  const [showConflictModal, setShowConflictModal] = useState(false);
  const [conflictingEvents, setConflictingEvents] = useState([]);
  const [isCheckingConflict, setIsCheckingConflict] = useState(false);

  // Waitlist State
  const [isOnWaitlist, setIsOnWaitlist] = useState(false);
  const [waitlistPosition, setWaitlistPosition] = useState(null);
  const [totalWaitlist, setTotalWaitlist] = useState(0);
  const [isJoiningWaitlist, setIsJoiningWaitlist] = useState(false);

  // Resale/Ticket Transfer State
  const [showListingModal, setShowListingModal] = useState(false);
  const [isListingTicket, setIsListingTicket] = useState(false);
  const [myListing, setMyListing] = useState(null); // User's active listing for this event
  const [resaleListings, setResaleListings] = useState([]); // Available resale tickets
  const [isPurchasingResale, setIsPurchasingResale] = useState(false);
  const [userWalletBalance, setUserWalletBalance] = useState(0);

  // User Helpers - memoized to prevent infinite effect loops
  const user = useMemo(() => {
    try {
      const s = localStorage.getItem('user') || sessionStorage.getItem('user');
      return s ? JSON.parse(s) : null;
    } catch { return null; }
  }, []);
  
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');
  const isAdmin = user?.role === 'admin' || user?.role === 'event_office';
  const isEventsOffice = user?.role === 'event_office';

  // --- Data Loading ---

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
        // Combine upcoming and past registrations
        const allRegs = [...(data.upcoming || []), ...(data.past || [])];
        
        // ROBUST COMPARISON: Ensure both IDs are strings before comparing
        const myReg = allRegs.find(r => {
            const regEventId = r.eventId._id || r.eventId;
            return regEventId && regEventId.toString() === id;
        });
        
        if (myReg) {
          setIsRegistered(true);
          setUserRegistrationId(myReg.registrationId || myReg._id);
           // If the user has already rated, set it (optional, depends if backend returns it)
           // You might need to fetch the user's specific rating if it's not in the registration object
        } else {
          setIsRegistered(false);
          setUserRegistrationId(null);
        }
      }
    } catch (err) {
      console.error("Error checking registration:", err);
    }
  }, [id, user, token]);

  // Check waitlist status
  const checkWaitlistStatus = useCallback(async () => {
    if (!user || !token) return;
    try {
      const res = await fetch(`${API_BASE}/waitlist/events/${id}/position`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        const data = await res.json();
        setIsOnWaitlist(data.onWaitlist);
        setWaitlistPosition(data.position || null);
        setTotalWaitlist(data.totalWaitlist || 0);
      } else {
        setIsOnWaitlist(false);
        setWaitlistPosition(null);
      }
    } catch (err) {
      console.error("Error checking waitlist status:", err);
      setIsOnWaitlist(false);
    }
  }, [id, user, token]);

  // Fetch resale listings for this event
  const fetchResaleListings = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/ticket-transfer/events/${id}/listings`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        const data = await res.json();
        setResaleListings(data.listings || []);
      }
    } catch (err) {
      console.error("Error fetching resale listings:", err);
    }
  }, [id, token]);

  // Check if user has an active listing for their registration
  const checkMyListing = useCallback(async () => {
    if (!userRegistrationId || !token) return;
    try {
      const res = await fetch(`${API_BASE}/ticket-transfer/registrations/${userRegistrationId}/listing-status`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        const data = await res.json();
        setMyListing(data.isListed ? data.listing : null);
      }
    } catch (err) {
      console.error("Error checking listing status:", err);
    }
  }, [userRegistrationId, token]);

  // Fetch user's wallet balance
  const fetchWalletBalance = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/users/wallet`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        const data = await res.json();
        setUserWalletBalance(data.balance || 0);
      }
    } catch (err) {
      console.error("Error fetching wallet balance:", err);
    }
  }, [token]);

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
          // If the event data includes the user's rating, set it here
          if (user && eventData.ratings) {
             const myRating = eventData.ratings.find(r => r.userId === user.id || r.userId._id === user.id);
             if (myRating) setUserRating(myRating.rating);
          }
        }

        await fetchComments();
        if (user && token) {
          await checkRegistrationStatus();
          await checkWaitlistStatus();
          await fetchResaleListings();
          await fetchWalletBalance();
        }
      } catch (err) {
        if (isMounted) setError(err.message);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchEventData();

    return () => { isMounted = false; };
  }, [id, user, token, fetchComments, checkRegistrationStatus, checkWaitlistStatus, fetchResaleListings, fetchWalletBalance]);

  // Check listing status when registration ID is available
  useEffect(() => {
    if (userRegistrationId && token) {
      checkMyListing();
    }
  }, [userRegistrationId, token, checkMyListing]);

  // --- Handlers ---

  // Check for schedule conflicts before registration
  const checkForConflicts = async () => {
    try {
      setIsCheckingConflict(true);
      const res = await fetch(`${API_BASE}/registrations/event/${id}/check-conflict`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        const data = await res.json();
        return data;
      }
      return { hasConflict: false, conflictingEvents: [] };
    } catch (err) {
      console.error('Error checking conflicts:', err);
      return { hasConflict: false, conflictingEvents: [] };
    } finally {
      setIsCheckingConflict(false);
    }
  };

  // Proceed with actual registration (after conflict check or confirmation)
  const proceedWithRegistration = async () => {
    // For paid events, open the payment modal
    if (event.price > 0) {
      setShowConflictModal(false);
      setShowPaymentModal(true);
      return;
    }

    // For free events, register directly
    setProcessing(true);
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
        setShowConflictModal(false);
        alert('Successfully registered!');
        checkRegistrationStatus();
        const eventRes = await fetch(`${API_BASE}/events/${id}`);
        if (eventRes.ok) setEvent(await eventRes.json());
      } else {
        alert(data.message || 'Registration failed');
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleRegister = async () => {
    if (!user) return navigate('/login');

    // Check for schedule conflicts first
    const conflictResult = await checkForConflicts();
    
    if (conflictResult.hasConflict && conflictResult.conflictingEvents.length > 0) {
      // Show conflict warning modal
      setConflictingEvents(conflictResult.conflictingEvents);
      setShowConflictModal(true);
      return;
    }

    // No conflicts, proceed with registration
    await proceedWithRegistration();
  };

  const handlePaymentSuccess = async (data) => {
    setShowPaymentModal(false);
    alert('Successfully registered!');
    await checkRegistrationStatus();
    // Re-fetch event to update attendee count
    const eventRes = await fetch(`${API_BASE}/events/${id}`);
    if (eventRes.ok) setEvent(await eventRes.json());
  };

  const handlePaymentCancel = () => {
    setShowPaymentModal(false);
  };

  const handleUnregister = async () => {
    if (!userRegistrationId) {
      // Fallback: try to find it one last time if state is out of sync
      await checkRegistrationStatus();
      if (!userRegistrationId) {
          alert("Could not find your registration details. Please refresh and try again.");
          return;
      }
    }

    let msg = 'Are you sure you want to cancel your registration?';
    if (event.price > 0) {
       const daysUntil = (new Date(event.startAt) - new Date()) / (1000 * 60 * 60 * 24);
       if (daysUntil < 14) msg += '\n\nWARNING: You are within 2 weeks of the event. You may NOT receive a refund.';
       else msg += `\n\n${event.price} EGP will be refunded to your wallet.`;
    }
    if (!window.confirm(msg)) return;

    setProcessing(true);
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
        alert(data.message || 'Registration cancelled.');
        setIsRegistered(false);
        setUserRegistrationId(null);
        // Refresh event data to update counts
        const eventRes = await fetch(`${API_BASE}/events/${id}`);
        if (eventRes.ok) setEvent(await eventRes.json());
      } else {
        alert(data.message || 'Cancellation failed');
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setProcessing(false);
    }
  };

  // Waitlist handlers
  const handleJoinWaitlist = async () => {
    if (!user) return navigate('/login');
    
    setIsJoiningWaitlist(true);
    try {
      const res = await fetch(`${API_BASE}/waitlist/events/${id}/join`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const data = await res.json();
      if (res.ok) {
        alert(`Successfully joined the waitlist! You are #${data.position} in line.`);
        setIsOnWaitlist(true);
        setWaitlistPosition(data.position);
        await checkWaitlistStatus();
      } else {
        alert(data.message || 'Failed to join waitlist');
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setIsJoiningWaitlist(false);
    }
  };

  const handleLeaveWaitlist = async () => {
    if (!window.confirm('Are you sure you want to leave the waitlist?')) return;
    
    setProcessing(true);
    try {
      const res = await fetch(`${API_BASE}/waitlist/events/${id}/leave`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const data = await res.json();
      if (res.ok) {
        alert('You have left the waitlist.');
        setIsOnWaitlist(false);
        setWaitlistPosition(null);
      } else {
        alert(data.message || 'Failed to leave waitlist');
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setProcessing(false);
    }
  };

  // --- Resale Handlers ---
  
  const handleListTicket = async (askingPrice) => {
    if (!userRegistrationId) return;
    
    setIsListingTicket(true);
    try {
      const res = await fetch(`${API_BASE}/ticket-transfer/registrations/${userRegistrationId}/list`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ askingPrice })
      });
      
      const data = await res.json();
      if (res.ok) {
        alert('Ticket listed for sale successfully!');
        setShowListingModal(false);
        setMyListing(data.listing);
        await fetchResaleListings();
      } else {
        alert(data.message || 'Failed to list ticket');
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setIsListingTicket(false);
    }
  };

  const handleCancelListing = async () => {
    if (!myListing?._id) return;
    if (!window.confirm('Are you sure you want to cancel your listing?')) return;
    
    setProcessing(true);
    try {
      const res = await fetch(`${API_BASE}/ticket-transfer/listings/${myListing._id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const data = await res.json();
      if (res.ok) {
        alert('Listing cancelled successfully');
        setMyListing(null);
        await fetchResaleListings();
      } else {
        alert(data.message || 'Failed to cancel listing');
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handlePurchaseResale = async (listingId) => {
    if (!window.confirm('Are you sure you want to purchase this ticket?')) return;
    
    setIsPurchasingResale(true);
    try {
      const res = await fetch(`${API_BASE}/ticket-transfer/listings/${listingId}/purchase`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const data = await res.json();
      if (res.ok) {
        alert('🎉 Ticket purchased successfully! You are now registered for this event.');
        // Refresh the page data
        setIsRegistered(true);
        await checkRegistrationStatus();
        await fetchResaleListings();
        await fetchWalletBalance();
        // Refresh event data to update attendee count
        const eventRes = await fetch(`${API_BASE}/events/${id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (eventRes.ok) setEvent(await eventRes.json());
      } else {
        alert(data.message || 'Failed to purchase ticket');
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setIsPurchasingResale(false);
    }
  };

  const handleRating = async (rating) => {
    if (!user) return alert('Please login to rate');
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
    } catch (err) { alert(err.message); } 
    finally { setIsSubmittingRating(false); }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!user) return alert('Please login to comment');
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
      } else {
          const data = await res.json();
          alert(data.message || 'Failed to post comment');
      }
    } catch (err) { alert(err.message); }
    finally { setIsSubmittingComment(false); }
  };

  const handleDeleteComment = async (commentId) => {
      if(!window.confirm("Delete this comment?")) return;
      try {
          const res = await fetch(`${API_BASE}/events/${id}/comments/${commentId}`, {
              method: 'DELETE',
              headers: { 'Authorization': `Bearer ${token}` }
          });
          if (res.ok) fetchComments();
      } catch (err) { alert(err.message); }
  }

  const handleRequestCertificate = async () => {
    if (!user) return alert('Please login to request a certificate');
    
    const confirmed = window.confirm(
      'Request your Certificate of Attendance?\n\n' +
      'The certificate will be sent to your email address and can be saved as a PDF.'
    );
    
    if (!confirmed) return;

    setIsRequestingCertificate(true);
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
        alert(`✅ Certificate sent successfully!\n\nYour Certificate of Attendance has been sent to ${data.email}.\n\nPlease check your email inbox (and spam folder if needed).`);
      } else {
        alert(data.message || 'Failed to request certificate');
      }
    } catch (err) {
      console.error('Certificate request error:', err);
      alert('An error occurred while requesting the certificate. Please try again.');
    } finally {
      setIsRequestingCertificate(false);
    }
  };

  const handleExportAttendees = async () => {
    if (!event) return;
    
    // Check if conference
    if (event.type === 'conference') {
      alert('Export is not available for conferences.');
      return;
    }
    
    // Check if there are attendees
    if (!event.attendees || event.attendees.length === 0) {
      alert('No registered attendees found for this event.');
      return;
    }

    const confirmed = window.confirm(
      `Export ${event.attendees.length} registered attendee${event.attendees.length > 1 ? 's' : ''} to Excel?\n\n` +
      `Event: ${event.title}\n` +
      `The file will be downloaded to your device.`
    );
    
    if (!confirmed) return;

    setIsExporting(true);
    try {
      const res = await fetch(`${API_BASE}/events/${id}/export-attendees`, {
        method: 'GET',
        headers: { 
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (!res.ok) {
        const data = await res.json().catch(() => ({ message: 'Failed to export attendees' }));
        alert(data.message || 'Failed to export attendees');
        return;
      }

      // Get the blob from response
      const blob = await res.blob();
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      // Generate filename
      const sanitizedTitle = event.title.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 50);
      const date = new Date().toISOString().split('T')[0];
      const filename = `${sanitizedTitle}_Attendees_${date}.xlsx`;
      
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      // Clean up the URL object
      window.URL.revokeObjectURL(url);
      
      alert(`✅ Export successful!\n\nFile downloaded: ${filename}\n\nTotal attendees: ${event.attendees.length}`);
    } catch (err) {
      console.error('Export error:', err);
      alert('An error occurred while exporting attendees. Please try again.');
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
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary"></div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-3xl shadow-xl text-center max-w-md">
          <FaTimesCircle className="text-5xl text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Error Loading Event</h2>
          <p className="text-gray-600 mb-6">{error || 'Event not found'}</p>
          <button onClick={() => navigate(-1)} className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const now = new Date();
  const eventStart = new Date(event.startAt);
  const eventEnd = event.endAt ? new Date(event.endAt) : eventStart;
  const registrationDeadline = event.registrationDeadline ? new Date(event.registrationDeadline) : eventStart;
  const isPast = eventStart < now;
  const hasEnded = eventEnd < now;
  const hasStarted = eventStart <= now;
  const isRegistrationClosed = registrationDeadline < now;
  const isFull = event.capacity && (event.attendees?.length || 0) >= event.capacity;
  const attendeeCount = event.attendees?.length || 0;
  
  // Check if certificate can be requested
  const canRequestCertificate = event.type === 'workshop' 
    && event.pendingApproval === 'Accepted' 
    && isRegistered 
    && hasEnded;

  // Resale eligibility checks
  const isPaidEvent = event.price && event.price > 0;
  const oneHourInMs = 60 * 60 * 1000;
  const twoWeeksInMs = 14 * 24 * 60 * 60 * 1000;
  const timeUntilEvent = eventStart - now;
  const isWithinOneHour = timeUntilEvent < oneHourInMs;
  const isWithinRefundWindow = timeUntilEvent >= twoWeeksInMs; // Can still get refund
  
  // Can sell ticket if: registered, paid event, more than 1 hour until event, past refund window
  const canSellTicket = isRegistered 
    && isPaidEvent 
    && !isWithinOneHour 
    && !isPast
    && !myListing; // Don't show if already listed

  // Can buy resale if: not registered, event not past, more than 1 hour until event
  const canBuyResale = !isRegistered 
    && !isPast 
    && !isWithinOneHour 
    && resaleListings.length > 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Nav */}
        <button 
          onClick={() => navigate(-1)}
          className="group flex items-center gap-2 text-gray-600 hover:text-primary transition-colors mb-6"
        >
          <FaArrowLeft className="group-hover:-translate-x-1 transition-transform" />
          <span className="font-semibold">Back</span>
        </button>

        {/* Hero Section */}
        <div className="bg-white rounded-3xl shadow-xl p-8 mb-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full -mr-32 -mt-32 pointer-events-none"></div>
          
          <div className="relative z-10">
            <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
              <div>
                <div className="flex gap-2 mb-3">
                  <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-bold uppercase">
                    {event.type}
                  </span>
                  {isPast ? (
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-sm font-bold uppercase">Past Event</span>
                  ) : isFull && !isRegistered ? (
                     <span className="px-3 py-1 bg-red-100 text-red-600 rounded-full text-sm font-bold uppercase">Full Capacity</span>
                  ) : null}
                  {event.allowedRoles && event.allowedRoles.length > 0 && (
                    <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-bold uppercase flex items-center gap-1">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                      </svg>
                      {event.allowedRoles.map(r => r.replace('_', ' ')).join(', ')}
                    </span>
                  )}
                </div>
                <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight mb-4">
                  {event.title}
                </h1>
              </div>
              <div className={`flex items-center gap-2 px-5 py-3 rounded-2xl shadow-sm ${event.price > 0 ? 'bg-green-50 text-green-700' : 'bg-blue-50 text-blue-700'}`}>
                <FaMoneyBillWave className="text-xl" />
                <span className="text-2xl font-bold">{event.price > 0 ? `${event.price} EGP` : 'Free'}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl">
                <div className="bg-blue-100 p-3 rounded-xl text-blue-600"><FaCalendarAlt size={20} /></div>
                <div>
                  <p className="text-sm text-gray-500 font-medium">Date & Time</p>
                  <p className="text-gray-900 font-semibold">{formatDate(event.startAt)}</p>
                  <p className="text-gray-600 text-sm">{formatTime(event.startAt)}</p>
                  {event.endAt && event.endAt !== event.startAt && (
                    <p className="text-gray-600 text-sm mt-1">
                      Ends: {formatDate(event.endAt)} • {formatTime(event.endAt)}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl">
                <div className="bg-red-100 p-3 rounded-xl text-red-600"><FaMapMarkerAlt size={20} /></div>
                <div>
                  <p className="text-sm text-gray-500 font-medium">Location</p>
                  <p className="text-gray-900 font-semibold">{event.location || 'TBA'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl">
                <div className="bg-purple-100 p-3 rounded-xl text-purple-600"><FaUsers size={20} /></div>
                <div>
                  <p className="text-sm text-gray-500 font-medium">Attendees</p>
                  <p className="text-gray-900 font-semibold">{attendeeCount} / {event.capacity || '∞'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white rounded-3xl shadow-lg p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                <FaInfoCircle className="text-primary" /> About Event
              </h2>
              <p className="text-gray-700 whitespace-pre-line leading-relaxed text-lg">
                {event.description || 'No description provided.'}
              </p>
            </div>

            {event.type === 'workshop' && (
              <div className="bg-white rounded-3xl shadow-lg p-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                  <FaChalkboardTeacher className="text-primary" /> Workshop Details
                </h2>
                <div className="space-y-4">
                   {event.professors?.length > 0 && (
                     <div>
                       <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">Instructors</h3>
                       <div className="flex flex-wrap gap-2">
                         {event.professors.map((p, i) => (
                           <span key={i} className="px-3 py-1 bg-indigo-50 text-indigo-700 rounded-lg font-medium">{p}</span>
                         ))}
                       </div>
                     </div>
                   )}
                   {event.fullAgenda && (
                     <div className="bg-slate-50 p-6 rounded-2xl">
                       <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">Agenda</h3>
                       <p className="whitespace-pre-wrap text-gray-700">{event.fullAgenda}</p>
                     </div>
                   )}
                </div>
              </div>
            )}

            {hasStarted && (
              <div className="mb-8 p-6 bg-indigo-50 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    {isRegistered ? 'Rate this event' : 'Event Rating'}
                  </h2>
                  {/* ADDED: View-only average for everyone */}
                  <p className="text-md text-gray-600">
                    Average Rating: <span className="font-bold text-primary">{event.averageRating?.toFixed(1) || 'N/A'}</span> / 5 ★
                  </p>
                </div>

                {/* KEEP: Interactive stars ONLY for registered users */}
                {isRegistered && (
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star}
                        disabled={isSubmittingRating}            
                        onClick={() => handleRating(star)}       
                        className={`text-3xl transition-transform hover:scale-110 ${
                          star <= (userRating || event.averageRating || 0)
                            ? 'text-yellow-400'
                            : 'text-gray-300'
                        }`}
                      >
                        ★
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
            <div className="bg-white rounded-3xl shadow-lg p-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                  <FaCommentAlt className="text-primary" /> Discussion
              </h2>

              {(isRegistered || isAdmin) && (
                <form onSubmit={handleCommentSubmit} className="mb-8">
                  <textarea
                    className="w-full p-4 border-2 border-gray-100 rounded-2xl focus:border-primary focus:ring-0 transition-colors resize-none bg-slate-50"
                    placeholder="Share your thoughts..."
                    rows="3"
                    value={newComment}
                    onChange={e => setNewComment(e.target.value)}
                    disabled={isSubmittingComment}
                  />
                  <div className="flex justify-end mt-2">
                    <button 
                      type="submit" 
                      disabled={!newComment.trim() || isSubmittingComment}
                      className="px-6 py-2 bg-primary text-white rounded-xl font-semibold hover:bg-primary-dark transition-colors disabled:opacity-50"
                    >
                      {isSubmittingComment ? 'Posting...' : 'Post Comment'}
                    </button>
                  </div>
                </form>
              )}
              <div className="space-y-6">
                {comments.map(comment => (
                    <div key={comment._id} className="flex gap-4">
                      <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-sm">
                          {comment.userId?.firstName?.[0] || '?'}
                      </div>
                      <div className="flex-grow bg-gray-50 p-4 rounded-2xl rounded-tl-none">
                          <div className="flex justify-between items-start mb-1">
                            <span className="font-bold text-gray-900">
                              {comment.userId?.firstName} {comment.userId?.lastName}
                            </span>
                            <span className="text-xs text-gray-500">{new Date(comment.createdAt).toLocaleDateString()}</span>
                          </div>
                          <p className="text-gray-700">{comment.text}</p>
                          {(isAdmin || user?.id === comment.userId?._id) && (
                            <button 
                              onClick={() => handleDeleteComment(comment._id)}
                              className="text-red-400 text-sm hover:text-red-600 mt-2 flex items-center gap-1"
                            >
                              <FaTrash size={12} /> Delete
                            </button>
                          )}
                      </div>
                    </div>
                ))}
                {comments.length === 0 && (
                  <p className="text-center text-gray-500 py-4">No comments yet.</p>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Sticky Action Card */}
          <div className="lg:col-span-1">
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

              <div className="space-y-3">
                {!user ? (
                  <button 
                    onClick={() => navigate('/login')}
                    className="w-full py-4 bg-primary text-white rounded-xl font-bold text-lg hover:bg-primary-dark hover:shadow-lg transition-all"
                  >
                    Login to Register
                  </button>
                ) : isRegistered ? (
                  <>
                    {canRequestCertificate && (
                      <>
                        <button 
                          onClick={handleRequestCertificate}
                          disabled={isRequestingCertificate}
                          className="w-full py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-bold text-lg hover:shadow-xl hover:-translate-y-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 flex items-center justify-center gap-2"
                        >
                          {isRequestingCertificate ? (
                            <span className="inline-block w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          ) : (
                            <>
                              <FaCertificate /> Get Certificate
                            </>
                          )}
                        </button>
                        <LinkedInCertificateButton
                          eventTitle={event.title}
                          eventDate={event.endAt || event.startAt}
                          certificateId={event._id}
                          variant="primary"
                          size="md"
                          className="w-full py-4 text-lg"
                        />
                      </>
                    )}
                    
                    {/* Ticket Resale Options */}
                    {myListing ? (
                      // User has an active listing
                      <div className="bg-amber-50 border-2 border-amber-200 rounded-xl p-4">
                        <div className="flex items-center gap-2 text-amber-700 font-semibold mb-2">
                          <FaTicketAlt />
                          <span>Your ticket is listed for sale</span>
                        </div>
                        <p className="text-2xl font-bold text-amber-800 mb-1">{myListing.askingPrice} EGP</p>
                        <p className="text-xs text-amber-600 mb-3">
                          Listed on {new Date(myListing.listedAt).toLocaleDateString()}
                        </p>
                        <button
                          onClick={handleCancelListing}
                          disabled={processing}
                          className="w-full py-2 bg-amber-100 text-amber-700 rounded-lg font-medium hover:bg-amber-200 transition-all text-sm"
                        >
                          {processing ? 'Cancelling...' : 'Cancel Listing'}
                        </button>
                      </div>
                    ) : canSellTicket ? (
                      // User can list their ticket
                      <button
                        onClick={() => setShowListingModal(true)}
                        className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-semibold flex items-center justify-center gap-2 hover:shadow-lg hover:-translate-y-0.5 transition-all"
                      >
                        <FaExchangeAlt /> Sell My Ticket
                      </button>
                    ) : isPaidEvent && isRegistered && !isPast && isWithinRefundWindow ? (
                      // Within refund window - can cancel for refund instead
                      <p className="text-xs text-center text-gray-500 mt-2">
                        You can cancel for a full refund (more than 2 weeks until event)
                      </p>
                    ) : null}
                    
                    <button 
                      onClick={handleUnregister}
                      disabled={processing || isPast}
                      className="w-full py-4 bg-red-50 text-red-600 border-2 border-red-100 rounded-xl font-bold text-lg hover:bg-red-100 hover:shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {processing ? 'Processing...' : isPast ? 'Registration Closed' : 'Cancel Registration'}
                    </button>
                  </>
                ) : !isPast && !isFull && !isRegistrationClosed ? (
                   <button 
                     onClick={handleRegister}
                     disabled={processing || isCheckingConflict}
                     className={`w-full py-4 rounded-xl font-bold text-lg text-white shadow-md hover:shadow-xl hover:-translate-y-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 ${
                        event.price > 0 
                        ? 'bg-gradient-to-r from-green-500 to-emerald-600' 
                        : 'bg-gradient-to-r from-blue-600 to-indigo-600'
                     }`}
                   >
                      {processing || isCheckingConflict ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="inline-block w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          {isCheckingConflict ? 'Checking schedule...' : 'Processing...'}
                        </span>
                      ) : (
                        event.price > 0 ? `Pay ${event.price} EGP & Join` : 'Register Now - Free'
                      )}
                   </button>
                ) : !isPast && isFull && !isRegistrationClosed && isOnWaitlist ? (
                  // User is on waitlist
                  <div className="space-y-3">
                    <div className="bg-amber-50 border-2 border-amber-200 rounded-xl p-4 text-center">
                      <div className="flex items-center justify-center gap-2 text-amber-700 font-semibold mb-1">
                        <FaHourglassHalf className="animate-pulse" />
                        <span>You're on the Waitlist</span>
                      </div>
                      <p className="text-2xl font-bold text-amber-800">Position #{waitlistPosition}</p>
                      <p className="text-sm text-amber-600 mt-1">
                        {totalWaitlist > 1 ? `${totalWaitlist} people on waitlist` : 'You are the only one waiting'}
                      </p>
                      <p className="text-xs text-amber-500 mt-2">
                        You'll be notified automatically when a spot opens up!
                      </p>
                    </div>
                    <button 
                      onClick={handleLeaveWaitlist}
                      disabled={processing}
                      className="w-full py-3 bg-gray-100 text-gray-600 rounded-xl font-semibold hover:bg-gray-200 transition-all disabled:opacity-50"
                    >
                      {processing ? 'Processing...' : 'Leave Waitlist'}
                    </button>
                  </div>
                ) : !isPast && isFull && !isRegistrationClosed ? (
                  // Event is full - show waitlist option (free) OR resale + waitlist (paid)
                  <div className="space-y-3">
                    {isPaidEvent ? (
                      // Paid event - show resale and waitlist
                      <>
                        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-center">
                          <p className="text-gray-600 font-medium">This event is sold out</p>
                          {resaleListings.length > 0 && (
                            <p className="text-sm text-amber-600 mt-1 font-medium">
                              🎫 {resaleListings.length} resale ticket{resaleListings.length > 1 ? 's' : ''} available!
                            </p>
                          )}
                        </div>
                        
                        {resaleListings.length > 0 && !isWithinOneHour && (
                          <div className="space-y-3">
                            <div className="flex items-center gap-2 text-gray-700 font-semibold">
                              <FaTicketAlt className="text-amber-500" />
                              <span>Resale Marketplace</span>
                            </div>
                            <div className="space-y-2 max-h-64 overflow-y-auto">
                              {resaleListings.map(listing => (
                                <ResaleTicketCard
                                  key={listing._id}
                                  listing={listing}
                                  onPurchase={handlePurchaseResale}
                                  isPurchasing={isPurchasingResale}
                                  userBalance={userWalletBalance}
                                  isOwnListing={listing.sellerEmail === user?.email?.toLowerCase()}
                                />
                              ))}
                            </div>
                            <p className="text-xs text-gray-500 text-center">
                              Your wallet balance: {userWalletBalance} EGP
                            </p>
                          </div>
                        )}
                        
                        {!isWithinOneHour && (
                          <>
                            <div className="divider text-sm text-gray-500">OR</div>
                            
                            <div className="space-y-3">
                              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                                <p className="text-sm text-gray-700 text-center">
                                  <strong>Join the waitlist</strong> and get automatically registered if a spot opens up!
                                  {userWalletBalance >= event.price ? (
                                    <span className="block mt-2 text-green-600 font-medium">
                                      ✓ You have sufficient balance ({userWalletBalance} EGP)
                                    </span>
                                  ) : (
                                    <span className="block mt-2 text-red-600 font-medium">
                                      ⚠️ You need {event.price - userWalletBalance} EGP more
                                    </span>
                                  )}
                                </p>
                              </div>
                              {totalWaitlist > 0 && (
                                <p className="text-sm text-gray-500 text-center">{totalWaitlist} people on waitlist</p>
                              )}
                              <button 
                                onClick={handleJoinWaitlist}
                                disabled={isJoiningWaitlist}
                                className="w-full py-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-bold text-lg hover:shadow-xl hover:-translate-y-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                              >
                                {isJoiningWaitlist ? (
                                  <span className="inline-flex items-center gap-2">
                                    <span className="inline-block w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    Joining...
                                  </span>
                                ) : (
                                  <>
                                    <FaHourglassHalf className="inline mr-2" />
                                    Join Waitlist
                                  </>
                                )}
                              </button>
                            </div>
                          </>
                        )}
                      </>
                    ) : (
                      // Free event - show only waitlist
                      <>
                        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-center">
                          <p className="text-gray-600 font-medium">This event is currently full</p>
                          {totalWaitlist > 0 && (
                            <p className="text-sm text-gray-500 mt-1">{totalWaitlist} people on waitlist</p>
                          )}
                        </div>
                        <button 
                          onClick={handleJoinWaitlist}
                          disabled={isJoiningWaitlist}
                          className="w-full py-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-bold text-lg hover:shadow-xl hover:-translate-y-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                        >
                          {isJoiningWaitlist ? (
                            <span className="inline-flex items-center gap-2">
                              <span className="inline-block w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                              Joining...
                            </span>
                          ) : (
                            <>
                              <FaHourglassHalf className="inline mr-2" />
                              Join Waitlist
                            </>
                          )}
                        </button>
                      </>
                    )}
                  </div>
                ) : !isPast && isFull && isPaidEvent && !isWithinOneHour ? (
                  // Legacy fallback (shouldn't reach here anymore)
                  <div className="space-y-4">
                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-center">
                      <p className="text-gray-600 font-medium">This event is sold out</p>
                      {resaleListings.length > 0 && (
                        <p className="text-sm text-amber-600 mt-1 font-medium">
                          🎫 {resaleListings.length} resale ticket{resaleListings.length > 1 ? 's' : ''} available!
                        </p>
                      )}
                    </div>
                    
                    {resaleListings.length > 0 && (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-gray-700 font-semibold">
                          <FaTicketAlt className="text-amber-500" />
                          <span>Resale Marketplace</span>
                        </div>
                        <div className="space-y-2 max-h-64 overflow-y-auto">
                          {resaleListings.map(listing => (
                            <ResaleTicketCard
                              key={listing._id}
                              listing={listing}
                              onPurchase={handlePurchaseResale}
                              isPurchasing={isPurchasingResale}
                              userBalance={userWalletBalance}
                              isOwnListing={listing.sellerEmail === user?.email?.toLowerCase()}
                            />
                          ))}
                        </div>
                        <p className="text-xs text-gray-500 text-center">
                          Your wallet balance: {userWalletBalance} EGP
                        </p>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>

              {isAdmin && (
                <button
                  onClick={() => navigate(`/events/${id}/edit`)}
                  className="w-full mt-4 py-3 flex items-center justify-center gap-2 text-gray-600 bg-gray-100 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
                >
                  <FaEdit /> Edit Event
                </button>
              )}
              
              {(isEventsOffice || isAdmin) && event.type !== 'conference' && event.attendees?.length > 0 && (
                <button
                  onClick={handleExportAttendees}
                  disabled={isExporting}
                  className="w-full mt-3 py-3 flex items-center justify-center gap-2 text-white bg-gradient-to-r from-emerald-600 to-green-600 rounded-xl font-semibold hover:shadow-lg hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                >
                  {isExporting ? (
                    <>
                      <span className="inline-block w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Exporting...
                    </>
                  ) : (
                    <>
                      <FaFileExcel /> Export Attendees ({event.attendees.length})
                    </>
                  )}
                </button>
              )}

              {/* Add to Calendar Button */}
              {!isPast && (
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <p className="text-sm text-gray-500 mb-2 text-center">Save this event</p>
                  <AddToCalendarButton 
                    event={event} 
                    variant="secondary"
                    size="md"
                    className="w-full"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stripe Payment Modal for Paid Events */}
      {showPaymentModal && event && user && (
        <EventPaymentModal
          event={event}
          user={user}
          onSuccess={handlePaymentSuccess}
          onCancel={handlePaymentCancel}
          token={token}
        />
      )}

      {/* Schedule Conflict Warning Modal */}
      <ConflictWarningModal
        isOpen={showConflictModal}
        onClose={() => setShowConflictModal(false)}
        onConfirm={proceedWithRegistration}
        conflictingEvents={conflictingEvents}
        targetEvent={event}
        isLoading={processing}
      />

      {/* Ticket Listing Modal for Resale */}
      <TicketListingModal
        isOpen={showListingModal}
        onClose={() => setShowListingModal(false)}
        onSubmit={handleListTicket}
        eventTitle={event?.title}
        originalPrice={event?.price || 0}
        isLoading={isListingTicket}
      />
    </div>
  );
}