import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaCalendarAlt, FaClipboardList, FaMapMarkedAlt, FaPlane, FaBuilding, 
  FaChartLine, FaChalkboardTeacher, FaDumbbell, FaGift
} from 'react-icons/fa';
import NotificationBell from '../components/NotificationBell';
import DashboardHero from '../components/DashboardHero';
import ActionCard from '../components/ActionCard';
import StatCard from '../components/StatCard';

const API_BASE = 'http://localhost:4000/api';

export default function EventsOfficeDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    upcomingEvents: 0,
    pendingApplications: 0,
    pendingWorkshops: 0
  });

  useEffect(() => {
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    const userData = localStorage.getItem('user') || sessionStorage.getItem('user');

    if (!token || !userData) {
      navigate('/login');
      return;
    }

    try {
      const parsedUser = JSON.parse(userData);
      // SECURITY GUARD: Immediate redirect if role is wrong
      if (parsedUser.role !== 'event_office') {
        navigate('/dashboard'); // Send them to the generic safe dashboard
        return;
      }
      
      setUser(parsedUser);
      fetchStats(token);
    } catch (err) {
      navigate('/login');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  const fetchStats = async (token) => {
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      // Use Promise.allSettled to avoid one failed request breaking the others
      const results = await Promise.allSettled([
        fetch(`${API_BASE}/events`, { headers }),
        fetch(`${API_BASE}/platform-booth/applications?status=pending`, { headers }),
        fetch(`${API_BASE}/events/pending-workshops`, { headers })
      ]);

      const newStats = { ...stats };
      
      if (results[0].status === 'fulfilled' && results[0].value.ok) {
         const events = await results[0].value.json();
         newStats.upcomingEvents = events.filter(e => new Date(e.startAt) > new Date()).length;
      }
      if (results[1].status === 'fulfilled' && results[1].value.ok) {
         const apps = await results[1].value.json();
         newStats.pendingApplications = apps.length;
      }
      if (results[2].status === 'fulfilled' && results[2].value.ok) {
         const workshops = await results[2].value.json();
         newStats.pendingWorkshops = workshops.count || 0;
      }
      setStats(newStats);

    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    sessionStorage.clear();
    navigate('/login');
  };

  if (loading || !user) {
    return <div className="min-h-screen flex items-center justify-center"><div className="loading loading-spinner loading-lg text-primary"></div></div>;
  }

  // Double check render guard (prevents flash of content before redirect completes)
  if (user.role !== 'event_office') return null;

  const actionCards = [
    { title: 'Manage Events', description: 'View, edit, and manage all campus events', icon: FaCalendarAlt, color: 'teal', path: '/events-office/events' },
    { title: 'Create Bazaar', description: 'Set up a new bazaar event for vendors', icon: FaMapMarkedAlt, color: 'purple', path: '/events/create?type=bazaar' },
    { title: 'Create Trip', description: 'Organize a new trip or excursion', icon: FaPlane, color: 'blue', path: '/events/create?type=trip' },
    { title: 'Create Conference', description: 'Schedule a new conference or seminar', icon: FaBuilding, color: 'indigo', path: '/events/create?type=conference' },
    { title: 'Platform Applications', description: 'Review platform booth requests', icon: FaClipboardList, color: 'pink', path: '/events-office/platform-applications', badge: stats.pendingApplications },
    { title: 'Loyalty Programs', description: 'Review vendor loyalty program requests', icon: FaGift, color: 'amber', path: '/events-office/loyalty-applications' },
    { title: 'Pending Workshops', description: 'Review and approve professor workshops', icon: FaChalkboardTeacher, color: 'orange', path: '/events-office/pending-workshops', badge: stats.pendingWorkshops },
    { title: 'Gym Sessions', description: 'Create, edit, or delete gym classes', icon: FaDumbbell, color: 'red', path: '/events-office/gym-sessions' },
    { title: 'Attendee Reports', description: 'View attendance statistics and analytics', icon: FaChartLine, color: 'blue', path: '/events-office/attendee-report' },
    { title: 'Revenue Reports', description: 'View sales and revenue from all events', icon: FaChartLine, color: 'emerald', path: '/events-office/revenue-report' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex justify-end mb-4">
          <NotificationBell />
        </div>

        <DashboardHero user={user} onLogout={handleLogout} />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <StatCard label="Upcoming Events" value={stats.upcomingEvents} icon={FaChartLine} color="green" link="/events-office/events" />
          <StatCard label="Pending Applications" value={stats.pendingApplications} icon={FaClipboardList} color="yellow" link="/events-office/platform-applications" />
          <StatCard label="Pending Workshops" value={stats.pendingWorkshops} icon={FaChalkboardTeacher} color="orange" link="/events-office/pending-workshops" />
        </div>

        <h2 className="text-2xl font-bold text-gray-900 mb-6">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {actionCards.map((card, index) => (
            <ActionCard key={index} {...card} />
          ))}
        </div>
      </div>
    </div>
  );
}