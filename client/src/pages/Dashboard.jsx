import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaCalendarAlt, FaWallet, FaTicketAlt, FaArrowRight, FaClock, FaMapMarkerAlt
} from 'react-icons/fa';
import EventCard from '../components/EventCard';
import NotificationBell from '../components/NotificationBell';

const API_BASE = "http://localhost:4000/api";

export default function Dashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [balance, setBalance] = useState(0);
  const [nextEvent, setNextEvent] = useState(null);
  const [recommendedEvents, setRecommendedEvents] = useState([]);
  
  const user = useMemo(() => {
    const s = localStorage.getItem('user') || sessionStorage.getItem('user');
    try { return s ? JSON.parse(s) : null; } catch { return null; }
  }, []);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    // Redirect specific roles to their dedicated dashboards if needed
    // For now, we keep everyone on this new overview dashboard except maybe admin
    if (user.role === 'admin') {
      navigate('/admin/dashboard', { replace: true });
      return;
    }
    if (user.role === 'event_office') {
      navigate('/events-office/dashboard', { replace: true });
      return;
    }
    if (user.role === 'vendor') {
      navigate('/vendor/dashboard', { replace: true });
      return;
    }

    fetchDashboardData();
  }, [user, navigate]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };

      // 1. Fetch Wallet Balance
      const walletPromise = fetch(`${API_BASE}/users/wallet`, { headers })
        .then(res => res.ok ? res.json() : { balance: 0 })
        .catch(() => ({ balance: 0 }));

      // 2. Fetch My Registrations (for Up Next)
      const registrationsPromise = fetch(`${API_BASE}/registrations/my-registrations`, { headers })
        .then(res => res.ok ? res.json() : { upcoming: [] })
        .catch(() => ({ upcoming: [] }));

      // 3. Fetch Recommended Events (General upcoming events)
      const eventsPromise = fetch(`${API_BASE}/events?upcoming=true&limit=3`, { headers })
        .then(res => res.ok ? res.json() : [])
        .catch(() => []);

      const [walletData, regData, eventsData] = await Promise.all([
        walletPromise, 
        registrationsPromise, 
        eventsPromise
      ]);

      setBalance(walletData.balance || 0);

      // Find next event
      if (regData.upcoming && regData.upcoming.length > 0) {
        // Filter out invalid events first
        const validUpcoming = regData.upcoming.filter(r => r.startAt);
        
        if (validUpcoming.length > 0) {
          const sorted = validUpcoming.sort((a, b) => 
            new Date(a.startAt) - new Date(b.startAt)
          );
          // The controller returns a flattened object where event details are at the top level
          setNextEvent(sorted[0]);
        }
      }

      // Filter out events I'm already registered for from recommendations
      // (Simple client-side filter for now)
      const myEventIds = new Set([
        ...(regData.upcoming || []).map(r => r.eventId),
        ...(regData.past || []).map(r => r.eventId)
      ]);
      
      const now = new Date(); // Get current time

      const filteredEvents = (Array.isArray(eventsData) ? eventsData : [])
        .filter(e => {
          // 1. Not already registered
          if (myEventIds.has(e._id)) return false;
          
          // 2. Registration deadline has not passed
          if (e.registrationDeadline && new Date(e.registrationDeadline) < now) return false;
          
          return true;
        })
        .slice(0, 3);
        
      setRecommendedEvents(filteredEvents);

    } catch (err) {
      console.error("Dashboard load error:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center bg-slate-50">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    );
  }

  if (!user) return null;

  const formatDate = (date) => new Date(date).toLocaleDateString("en-US", {
    weekday: "short", month: "short", day: "numeric"
  });
  
  const formatTime = (date) => new Date(date).toLocaleTimeString("en-US", {
    hour: "2-digit", minute: "2-digit"
  });

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        <div className="flex justify-end">
          <NotificationBell />
        </div>

        {/* 1. Hero Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Welcome Card */}
          <div className="lg:col-span-2 bg-gradient-to-br from-primary to-emerald-600 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
             <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-16 -mt-16 pointer-events-none"></div>
             <div className="relative z-10">
               <h1 className="text-3xl md:text-4xl font-bold mb-2">Welcome back, {user.firstName}!</h1>
               <p className="text-emerald-100 text-lg mb-8 max-w-md">
                 There's a lot happening on campus today. Check out the latest workshops and bazaars.
               </p>
               <div className="flex gap-3">
                 <button 
                   onClick={() => navigate('/events/browse')}
                   className="px-6 py-3 bg-white text-primary rounded-xl font-bold shadow-sm hover:bg-gray-50 transition-colors"
                 >
                   Browse Events
                 </button>
                 <button 
                   onClick={() => navigate('/events/calendar')}
                   className="px-6 py-3 bg-primary-dark/30 text-white border border-white/20 rounded-xl font-bold hover:bg-primary-dark/50 transition-colors"
                 >
                   View Calendar
                 </button>
               </div>
             </div>
          </div>
          
          {/* Wallet Card */}
          <div className="bg-white rounded-3xl p-8 shadow-lg border border-gray-100 flex flex-col justify-between relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4 opacity-5">
               <FaWallet size={100} />
             </div>
             <div>
               <h3 className="text-gray-500 font-bold uppercase tracking-wider text-sm mb-1">Wallet Balance</h3>
               <div className="text-4xl font-extrabold text-gray-900">{balance.toFixed(2)} <span className="text-lg text-gray-400 font-medium">EGP</span></div>
             </div>
             <div className="mt-6">
               <button 
                 onClick={() => navigate('/wallet')}
                 className="w-full py-3 flex items-center justify-center gap-2 bg-gray-50 text-gray-700 rounded-xl font-bold hover:bg-gray-100 transition-colors"
               >
                 <FaWallet /> Manage Wallet
               </button>
             </div>
          </div>
        </div>

        {/* 2. Up Next Section */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-900">Up Next</h2>
            <button onClick={() => navigate('/my-events')} className="text-primary font-semibold hover:underline">View All Tickets</button>
          </div>
          
          {nextEvent ? (
            <div className="bg-white rounded-3xl p-6 shadow-md border border-gray-100 flex flex-col md:flex-row gap-6 items-center group cursor-pointer hover:shadow-lg transition-all" onClick={() => navigate(`/events/${nextEvent.eventId}`)}>
               <div className="bg-blue-50 text-blue-600 p-6 rounded-2xl text-center min-w-[100px] flex flex-col justify-center">
                  <span className="block text-sm font-bold uppercase tracking-wider">{new Date(nextEvent.startAt).toLocaleString('default', { month: 'short' })}</span>
                  <span className="block text-3xl font-extrabold">{new Date(nextEvent.startAt).getDate()}</span>
               </div>
               <div className="flex-1">
                  <div className="flex gap-2 mb-2">
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-bold uppercase">{nextEvent.type}</span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-primary transition-colors">{nextEvent.title}</h3>
                  <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                    <div className="flex items-center gap-1"><FaClock /> {formatTime(nextEvent.startAt)}</div>
                    <div className="flex items-center gap-1"><FaMapMarkerAlt /> {nextEvent.location || 'TBA'}</div>
                  </div>
               </div>
               <div className="w-full md:w-auto">
                  <button className="w-full md:w-auto px-6 py-3 bg-primary text-white rounded-xl font-bold shadow-md hover:bg-primary-dark transition-colors">
                    View Details
                  </button>
               </div>
            </div>
          ) : (
            <div className="bg-white rounded-3xl p-10 shadow-sm border border-gray-100 text-center">
               <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                 <FaTicketAlt size={24} />
               </div>
               <h3 className="text-lg font-bold text-gray-900 mb-1">No upcoming events</h3>
               <p className="text-gray-500 mb-6">You haven't registered for any events yet.</p>
               <button onClick={() => navigate('/events/browse')} className="px-6 py-2 bg-primary text-white rounded-xl font-semibold">
                 Browse Events
               </button>
            </div>
          )}
        </div>

        {/* 3. Recommended Section */}
        {recommendedEvents.length > 0 && (
          <div>
             <div className="flex items-center justify-between mb-4">
               <h2 className="text-2xl font-bold text-gray-900">Recommended for You</h2>
               <button onClick={() => navigate('/events/browse')} className="flex items-center gap-1 text-gray-500 font-semibold hover:text-primary transition-colors">
                 See All <FaArrowRight size={12} />
               </button>
             </div>
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {recommendedEvents.map(event => (
                  <EventCard 
                    key={event._id} 
                    event={event} 
                    isFavorite={false} // We can implement fav check if needed
                    onToggleFavorite={(id, e) => {
                      e.stopPropagation();
                      // Placeholder for fav toggle if we want it here
                    }}
                    onClick={() => navigate(`/events/${event._id}`)}
                  />
                ))}
             </div>
          </div>
        )}
      </div>
    </div>
  );
}