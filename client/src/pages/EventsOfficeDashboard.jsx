import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaCalendarAlt, FaClipboardList, FaMapMarkedAlt, FaPlane, FaBuilding, 
  FaChartLine, FaChalkboardTeacher, FaDumbbell, FaGift, FaPoll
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
  const [pendingAppsList, setPendingAppsList] = useState([]);
  const [pendingWorkshopsList, setPendingWorkshopsList] = useState([]);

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
         if (Array.isArray(apps)) {
             setPendingAppsList(apps.slice(0, 5));
         }
      }
      if (results[2].status === 'fulfilled' && results[2].value.ok) {
         const workshops = await results[2].value.json();
         newStats.pendingWorkshops = workshops.count || 0;
         if (workshops.workshops && Array.isArray(workshops.workshops)) {
             setPendingWorkshopsList(workshops.workshops.slice(0, 5));
         }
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Pending Applications Widget */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <FaClipboardList className="text-yellow-500" />
                Pending Booth Applications
              </h3>
              <button onClick={() => navigate('/events-office/platform-applications')} className="btn btn-ghost btn-xs text-primary">View All</button>
            </div>
            
            <div className="space-y-4">
              {pendingAppsList.length === 0 ? (
                <p className="text-gray-500 text-sm italic">No pending applications.</p>
              ) : (
                pendingAppsList.map((app) => (
                  <div key={app._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                    <div>
                      <p className="font-semibold text-gray-800">{app.eventName || 'Unknown Event'}</p>
                      <p className="text-xs text-gray-500">Vendor: {app.vendorName}</p>
                    </div>
                    <button 
                      onClick={() => navigate('/events-office/platform-applications')}
                      className="btn btn-xs btn-outline btn-warning"
                    >
                      Review
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Pending Workshops Widget */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <FaChalkboardTeacher className="text-orange-500" />
                Pending Workshops
              </h3>
              <button onClick={() => navigate('/events-office/pending-workshops')} className="btn btn-ghost btn-xs text-primary">View All</button>
            </div>
            
            <div className="space-y-4">
              {pendingWorkshopsList.length === 0 ? (
                <p className="text-gray-500 text-sm italic">No pending workshops.</p>
              ) : (
                pendingWorkshopsList.map((ws) => (
                  <div key={ws._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                    <div>
                      <p className="font-semibold text-gray-800">{ws.title}</p>
                      <p className="text-xs text-gray-500">Host: {ws.hostName || 'Professor'}</p>
                    </div>
                    <button 
                      onClick={() => navigate('/events-office/pending-workshops')}
                      className="btn btn-xs btn-outline btn-warning"
                    >
                      Review
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}