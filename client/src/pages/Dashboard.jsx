import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaCalendarAlt, FaListUl, FaWallet, FaHeart, FaDumbbell, 
  FaBasketballBall, FaChalkboardTeacher, FaStore, FaGift, FaPoll
} from 'react-icons/fa';
import DashboardHero from '../components/DashboardHero';
import ActionCard from '../components/ActionCard';
import NotificationBell from '../components/NotificationBell';

const API_BASE = "http://localhost:4000/api";

export default function Dashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  
  const user = useMemo(() => {
    const s = localStorage.getItem('user') || sessionStorage.getItem('user');
    try { return s ? JSON.parse(s) : null; } catch { return null; }
  }, []);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    if (user.role === 'admin') {
      navigate('/admin/dashboard', { replace: true });
      return;
    }
    if (user.role === 'event_office') {
      navigate('/events-office', { replace: true });
      return;
    }
    if (user.role === 'vendor') {
      navigate('/vendor/dashboard', { replace: true });
      return;
    }

    setLoading(false);
  }, [user, navigate]);

  const handleLogout = async () => {
    try {
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        if (token) await fetch(`${API_BASE}/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }});
    } catch (_) {} finally {
        localStorage.clear(); sessionStorage.clear();
        navigate('/login');
    }
  };

  // Refactored to exclude admin/vendor/event_office as they now auto-redirect
  const getRoleCards = () => {
    const common = [
      { title: 'Browse Events', description: 'Discover upcoming campus events', icon: FaCalendarAlt, color: 'blue', path: '/events/browse' },
      { title: 'Event Calendar', description: 'View events in calendar format', icon: FaCalendarAlt, color: 'purple', path: '/events/calendar' },
      { title: 'My Favorites', description: 'View your favorited events', icon: FaHeart, color: 'pink', path: '/events/browse' },
      { title: 'My Wallet', description: 'View balance and transactions', icon: FaWallet, color: 'green', path: '/wallet' }
    ];

    const specific = {
      student: [
        { title: 'My Registrations', description: 'View your registered events', icon: FaListUl, color: 'indigo', path: '/my-events' },
        { title: 'Court Reservations', description: 'View and reserve courts', icon: FaBasketballBall, color: 'orange', path: '/courts' },
        { title: 'Gym Schedule', description: 'View gym session times', icon: FaDumbbell, color: 'red', path: '/gym-schedule-viewer' },
        { title: 'Loyalty Programs', description: 'GUC loyalty discounts', icon: FaGift, color: 'yellow', path: '/loyalty-programs' },
        { title: 'Vendor Polls', description: 'Vote for campus vendors', icon: FaPoll, color: 'violet', path: '/vendor-polls' }
      ],
      professor: [
        { title: 'My Registrations', description: 'View your registered events', icon: FaListUl, color: 'indigo', path: '/my-events' },
        { title: 'Create Workshop', description: 'Create a new workshop', icon: FaChalkboardTeacher, color: 'teal', path: '/events/workshop' },
        { title: 'My Workshops', description: 'Manage your workshops', icon: FaChalkboardTeacher, color: 'cyan', path: '/events/my-workshops' },
        { title: 'Gym Schedule', description: 'View gym session times', icon: FaDumbbell, color: 'red', path: '/gym-schedule-viewer' },
        { title: 'Vendor Polls', description: 'Vote for campus vendors', icon: FaPoll, color: 'violet', path: '/vendor-polls' }
      ],
      ta: [
         { title: 'My Registrations', description: 'View your registered events', icon: FaListUl, color: 'indigo', path: '/my-events' },
         { title: 'Gym Schedule', description: 'View gym session times', icon: FaDumbbell, color: 'red', path: '/gym-schedule-viewer' },
         { title: 'Vendor Polls', description: 'Vote for campus vendors', icon: FaPoll, color: 'violet', path: '/vendor-polls' }
      ],
      staff: [
         { title: 'My Registrations', description: 'View your registered events', icon: FaListUl, color: 'indigo', path: '/my-events' },
         { title: 'Gym Schedule', description: 'View gym session times', icon: FaDumbbell, color: 'red', path: '/gym-schedule-viewer' },
         { title: 'Vendor Polls', description: 'Vote for campus vendors', icon: FaPoll, color: 'violet', path: '/vendor-polls' }
      ]
    };
     return [...common, ...(specific[user?.role] || specific.student)];
  };

  if (loading) return <div className="min-h-screen flex justify-center items-center"><div className="loading loading-spinner"></div></div>;
  if (!user) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex justify-end mb-4">
           <NotificationBell />
        </div>
        <DashboardHero user={user} onLogout={handleLogout} />
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {getRoleCards().map((card, index) => (
            <ActionCard key={index} {...card} />
          ))}
        </div>
      </div>
    </div>
  );
}