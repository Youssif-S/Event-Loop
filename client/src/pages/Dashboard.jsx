import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaCalendarAlt, FaWallet, FaHeart, FaArrowRight, FaStar,
  FaDumbbell, FaBasketballBall, FaGift, FaPoll, FaChalkboardTeacher
} from 'react-icons/fa';
import NotificationBell from '../components/NotificationBell';

const API_BASE = "http://localhost:4000/api";

export default function Dashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ wallet: 0, upcoming: 0, favorites: 0 });
  const [recommendedEvents, setRecommendedEvents] = useState([]);

  const user = useMemo(() => {
    const s = localStorage.getItem('user') || sessionStorage.getItem('user');
    try { return s ? JSON.parse(s) : null; } catch { return null; }
  }, []);

  useEffect(() => {
    if (!user) { navigate('/login'); return; }

    // Role redirects
    if (user.role === 'admin') { navigate('/admin/dashboard', { replace: true }); return; }
    if (user.role === 'event_office') { navigate('/events-office', { replace: true }); return; }
    if (user.role === 'vendor') { navigate('/vendor/dashboard', { replace: true }); return; }

    const fetchData = async () => {
      try {
        const token = localStorage.getItem('token');
        const headers = { Authorization: `Bearer ${token}` };

        // Fetch Wallet
        const walletRes = await fetch(`${API_BASE}/wallet/${user.id}`, { headers });
        const walletData = await walletRes.json();

        // Fetch Registrations (for upcoming count)
        const regRes = await fetch(`${API_BASE}/registrations/my-registrations`, { headers });
        const regData = await regRes.json();

        // Fetch Favorites
        const favRes = await fetch(`${API_BASE}/users/favorites`, { headers });
        const favData = await favRes.json();

        // Fetch Recommended (Just upcoming events for now)
        const eventsRes = await fetch(`${API_BASE}/events?upcoming=true&limit=3`);
        const eventsData = await eventsRes.json();

        setStats({
          wallet: walletData.balance || 0,
          upcoming: regData.upcoming?.length || 0,
          favorites: favData.favorites?.length || 0
        });
        setRecommendedEvents(eventsData || []);
      } catch (err) {
        console.error("Dashboard data fetch error", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user, navigate]);

  const getQuickActions = () => {
    const common = [
      { title: 'Browse Events', icon: FaCalendarAlt, color: 'text-blue-600', bg: 'bg-blue-100', path: '/events/browse' },
      { title: 'My Wallet', icon: FaWallet, color: 'text-green-600', bg: 'bg-green-100', path: '/wallet' },
    ];

    const specific = {
      student: [
        { title: 'Book Court', icon: FaBasketballBall, color: 'text-orange-600', bg: 'bg-orange-100', path: '/courts' },
        { title: 'Gym Schedule', icon: FaDumbbell, color: 'text-red-600', bg: 'bg-red-100', path: '/gym-schedule-viewer' },
        { title: 'Loyalty', icon: FaGift, color: 'text-yellow-600', bg: 'bg-yellow-100', path: '/loyalty-programs' },
      ],
      professor: [
        { title: 'Create Workshop', icon: FaChalkboardTeacher, color: 'text-teal-600', bg: 'bg-teal-100', path: '/events/workshop' },
      ]
    };

    return [...common, ...(specific[user?.role] || specific.student)];
  };

  if (loading) return (
    <div className="min-h-[50vh] flex justify-center items-center">
      <span className="loading loading-spinner loading-lg text-primary"></span>
    </div>
  );

  if (!user) return null;

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="card bg-gradient-to-r from-primary to-secondary text-primary-content shadow-2xl rounded-[2.5rem] overflow-hidden relative">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full -mr-20 -mt-20 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-black/10 rounded-full -ml-10 -mb-10 blur-2xl"></div>

        <div className="card-body p-8 md:p-12 relative z-10">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <h1 className="text-4xl md:text-5xl font-black mb-2">Hello, {user.firstName}! 👋</h1>
              <p className="text-primary-content/80 text-lg font-medium">Ready to explore what's happening on campus today?</p>
            </div>
            <div className="stats shadow-lg bg-white/20 backdrop-blur-md border border-white/30 text-white rounded-[2rem]">
              <div className="stat place-items-center px-8 py-4">
                <div className="stat-title text-white/70 font-bold uppercase tracking-wider text-xs">Wallet Balance</div>
                <div className="stat-value text-3xl">{stats.wallet} EGP</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div
          onClick={() => navigate('/my-events')}
          className="card bg-base-100 shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all cursor-pointer border border-base-200 rounded-[2rem]"
        >
          <div className="card-body flex-row items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-2xl">
              <FaCalendarAlt />
            </div>
            <div>
              <h3 className="text-3xl font-black">{stats.upcoming}</h3>
              <p className="text-base-content/60 font-bold text-sm uppercase">Upcoming Events</p>
            </div>
          </div>
        </div>

        <div
          onClick={() => navigate('/events/browse?view=favorites')}
          className="card bg-base-100 shadow-xl hover:shadow-2xl hover:-translate-y-1 transition-all cursor-pointer border border-base-200 rounded-[2rem]"
        >
          <div className="card-body flex-row items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-pink-100 flex items-center justify-center text-pink-600 text-2xl">
              <FaHeart />
            </div>
            <div>
              <h3 className="text-3xl font-black">{stats.favorites}</h3>
              <p className="text-base-content/60 font-bold text-sm uppercase">Favorites</p>
            </div>
          </div>
        </div>

        <div className="card bg-base-100 shadow-xl border border-base-200 rounded-[2rem]">
          <div className="card-body p-6">
            <h3 className="font-bold text-lg mb-4">Quick Actions</h3>
            <div className="flex gap-4 overflow-x-auto pb-2 no-scrollbar">
              {getQuickActions().map((action, idx) => (
                <button
                  key={idx}
                  onClick={() => navigate(action.path)}
                  className="flex flex-col items-center gap-2 min-w-[80px] group"
                >
                  <div className={`w-14 h-14 ${action.bg} ${action.color} rounded-2xl flex items-center justify-center text-xl shadow-sm group-hover:scale-110 transition-transform`}>
                    <action.icon />
                  </div>
                  <span className="text-xs font-bold text-center leading-tight">{action.title}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recommended Section */}
      <div>
        <div className="flex justify-between items-end mb-6">
          <h2 className="text-2xl font-black">Recommended for You</h2>
          <button onClick={() => navigate('/events/browse')} className="btn btn-ghost btn-sm gap-2 text-primary">
            View All <FaArrowRight />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {recommendedEvents.map(event => (
            <div
              key={event._id}
              onClick={() => navigate(`/events/${event._id}`)}
              className="card bg-base-100 shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all cursor-pointer border border-base-200 rounded-[2rem] overflow-hidden group"
            >
              <div className="h-32 bg-gradient-to-r from-blue-500/10 to-purple-500/10 relative">
                <div className="absolute top-4 left-4 badge badge-primary font-bold">{event.type}</div>
              </div>
              <div className="card-body p-6 -mt-12 relative z-10">
                <div className="w-16 h-16 bg-white rounded-2xl shadow-md flex flex-col items-center justify-center text-center border border-base-100 mb-3">
                  <span className="text-xs font-bold text-red-500 uppercase">{new Date(event.startAt).toLocaleString('default', { month: 'short' })}</span>
                  <span className="text-2xl font-black text-gray-800">{new Date(event.startAt).getDate()}</span>
                </div>
                <h3 className="card-title text-lg line-clamp-1 group-hover:text-primary transition-colors">{event.title}</h3>
                <p className="text-sm text-base-content/60 line-clamp-2">{event.description}</p>
                <div className="flex items-center gap-1 text-warning text-sm font-bold mt-2">
                  <FaStar /> {event.averageRating?.toFixed(1) || 'New'}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}