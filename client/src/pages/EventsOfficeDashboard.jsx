import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaCalendarAlt, 
  FaClipboardList, 
  FaMapMarkedAlt,
  FaPlane,
  FaBuilding,
  FaChartLine,
  FaSignOutAlt,
  FaChalkboardTeacher,
  FaDumbbell,
  FaGift
} from 'react-icons/fa';
import NotificationBell from '../components/NotificationBell';

const API_BASE = 'http://localhost:4000/api';

// Helper function to get token
const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function EventsOfficeDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    totalEvents: 0,
    upcomingEvents: 0,
    pendingApplications: 0,
    pendingWorkshops: 0
  });

  useEffect(() => {
    const token = getToken();
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setUser(payload);

      if (payload.role !== 'event_office') {
        navigate('/login');
        return;
      }

      fetchStats();
    } catch (err) {
      console.error('Token parse error:', err);
      navigate('/login');
    }
  }, [navigate]);

  const fetchStats = async () => {
    try {
      const token = getToken();
      
      // Fetch events
      const eventsRes = await fetch(`${API_BASE}/events`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (eventsRes.ok) {
        const events = await eventsRes.json();
        const upcoming = events.filter(e => new Date(e.startAt) > new Date());
        setStats(prev => ({
          ...prev,
          totalEvents: events.length,
          upcomingEvents: upcoming.length
        }));
      }

      // Fetch applications count (combined)
      const bazaarRes = await fetch(`${API_BASE}/platform-booth/applications?status=pending`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (bazaarRes.ok) {
        const apps = await bazaarRes.json();
        setStats(prev => ({
          ...prev,
          pendingApplications: apps.length
        }));
      }

      // Fetch pending workshops
      const workshopsRes = await fetch(`${API_BASE}/events/pending-workshops`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (workshopsRes.ok) {
        const workshopsData = await workshopsRes.json();
        setStats(prev => ({
          ...prev,
          pendingWorkshops: workshopsData.count || 0
        }));
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    sessionStorage.removeItem('token');
    navigate('/login');
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-green-50 to-emerald-50">
      {/* Header */}
      <div className="">
        <div className="container mx-auto px-6 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold mb-2 text-green-800">Events Office Dashboard</h1>
              <p className="text-green-700">Welcome back, {user.name || user.email}</p>
            </div>
            <div className="flex items-center gap-4">
              <NotificationBell />
              <button
                onClick={handleLogout}
                className="btn btn-outline text-green-700 border-green-700 hover:bg-green-50 hover:text-green-800"
              >
                <FaSignOutAlt className="mr-2" /> Logout
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-teal-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Total Events</p>
                <p className="text-4xl font-bold text-teal-600">{stats.totalEvents}</p>
              </div>
              <div className="bg-teal-100 rounded-full p-4">
                <FaCalendarAlt className="text-3xl text-teal-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Upcoming Events</p>
                <p className="text-4xl font-bold text-green-600">{stats.upcomingEvents}</p>
              </div>
              <div className="bg-green-100 rounded-full p-4">
                <FaChartLine className="text-3xl text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-yellow-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Pending Applications</p>
                <p className="text-4xl font-bold text-yellow-600">{stats.pendingApplications}</p>
              </div>
              <div className="bg-yellow-100 rounded-full p-4">
                <FaClipboardList className="text-3xl text-yellow-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-orange-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium mb-1">Pending Workshops</p>
                <p className="text-4xl font-bold text-orange-600">{stats.pendingWorkshops}</p>
              </div>
              <div className="bg-orange-100 rounded-full p-4">
                <FaChalkboardTeacher className="text-3xl text-orange-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <h2 className="text-2xl font-bold text-gray-800 mb-6">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {/* View All Events */}
          <button
            onClick={() => navigate('/events-office/events')}
            className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300 text-left group"
          >
            <div className="flex items-center mb-4">
              <div className="bg-gradient-to-br from-teal-500 to-teal-600 rounded-full p-4 group-hover:scale-110 transition-transform">
                <FaCalendarAlt className="text-3xl text-white" />
              </div>
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Manage Events</h3>
            <p className="text-gray-600">View, edit, and manage all campus events</p>
          </button>

          {/* Create Bazaar */}
          <button
            onClick={() => navigate('/events/create?type=bazaar')}
            className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300 text-left group"
          >
            <div className="flex items-center mb-4">
              <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-full p-4 group-hover:scale-110 transition-transform">
                <FaMapMarkedAlt className="text-3xl text-white" />
              </div>
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Create Bazaar</h3>
            <p className="text-gray-600">Set up a new bazaar event for vendors</p>
          </button>

          {/* Create Trip */}
          <button
            onClick={() => navigate('/events/create?type=trip')}
            className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300 text-left group"
          >
            <div className="flex items-center mb-4">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-full p-4 group-hover:scale-110 transition-transform">
                <FaPlane className="text-3xl text-white" />
              </div>
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Create Trip</h3>
            <p className="text-gray-600">Organize a new trip or excursion</p>
          </button>

          {/* Create Conference */}
          <button
            onClick={() => navigate('/events/create?type=conference')}
            className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300 text-left group"
          >
            <div className="flex items-center mb-4">
              <div className="bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-full p-4 group-hover:scale-110 transition-transform">
                <FaBuilding className="text-3xl text-white" />
              </div>
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Create Conference</h3>
            <p className="text-gray-600">Schedule a new conference or seminar</p>
          </button>

          {/* Platform Booth Applications */}
          <button
            onClick={() => navigate('/events-office/platform-applications')}
            className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300 text-left group"
          >
            <div className="flex items-center mb-4">
              <div className="bg-gradient-to-br from-pink-500 to-pink-600 rounded-full p-4 group-hover:scale-110 transition-transform">
                <FaClipboardList className="text-3xl text-white" />
              </div>
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Platform Applications</h3>
            <p className="text-gray-600">Review platform booth requests</p>
          </button>

          {/* Loyalty Program Applications */}
          <button
            onClick={() => navigate('/events-office/loyalty-applications')}
            className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300 text-left group"
          >
            <div className="flex items-center mb-4">
              <div className="bg-gradient-to-br from-amber-500 to-amber-600 rounded-full p-4 group-hover:scale-110 transition-transform">
                <FaGift className="text-3xl text-white" />
              </div>
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Loyalty Programs</h3>
            <p className="text-gray-600">Review vendor loyalty program requests</p>
          </button>

          {/* View Loyalty Programs */}
          <button
            onClick={() => navigate('/loyalty-programs')}
            className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300 text-left group"
          >
            <div className="flex items-center mb-4">
              <div className="bg-gradient-to-br from-yellow-500 to-orange-500 rounded-full p-4 group-hover:scale-110 transition-transform">
                <FaGift className="text-3xl text-white" />
              </div>
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">View Loyalty Partners</h3>
            <p className="text-gray-600">Browse all active loyalty program discounts</p>
          </button>

          {/* Pending Workshops */}
          <button
            onClick={() => navigate('/events-office/pending-workshops')}
            className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300 text-left group"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-full p-4 group-hover:scale-110 transition-transform">
                <FaChalkboardTeacher className="text-3xl text-white" />
              </div>
              {stats.pendingWorkshops > 0 && (
                <span className="badge badge-error badge-lg">{stats.pendingWorkshops}</span>
              )}
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Pending Workshops</h3>
            <p className="text-gray-600">Review and approve professor workshops</p>
          </button>

          {/* Manage Gym Sessions */}
          <button
            onClick={() => navigate('/events-office/gym-sessions')}
            className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300 text-left group"
          >
            <div className="flex items-center mb-4">
              <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-full p-4 group-hover:scale-110 transition-transform">
                <FaDumbbell className="text-3xl text-white" />
              </div>
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Manage Gym Sessions</h3>
            <p className="text-gray-600">Create, edit, or delete gym classes</p>
          </button>

          {/* Attendee Reports */}
          <button
            onClick={() => navigate('/events-office/attendee-report')}
            className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300 text-left group"
          >
            <div className="flex items-center mb-4">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-full p-4 group-hover:scale-110 transition-transform">
                <FaChartLine className="text-3xl text-white" />
              </div>
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Attendee Reports</h3>
            <p className="text-gray-600">View attendance statistics and analytics</p>
          </button>

          {/* Revenue Reports */}
          <button
            onClick={() => navigate('/events-office/revenue-report')}
            className="bg-white rounded-2xl shadow-lg p-8 hover:shadow-2xl transform hover:-translate-y-1 transition-all duration-300 text-left group"
          >
            <div className="flex items-center mb-4">
              <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-full p-4 group-hover:scale-110 transition-transform">
                <FaChartLine className="text-3xl text-white" />
              </div>
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-2">Revenue Reports</h3>
            <p className="text-gray-600">View sales and revenue from all events</p>
          </button>
        </div>

        {/* Info Section */}
        <div className="bg-gradient-to-r from-teal-500 to-green-500 rounded-2xl shadow-lg p-8 text-white">
          <h3 className="text-2xl font-bold mb-4">Events Office Responsibilities</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="flex items-start">
              <span className="text-2xl mr-3">✓</span>
              <div>
                <p className="font-semibold mb-1">Event Management</p>
                <p className="text-teal-100 text-sm">Create and edit events that haven't started yet</p>
              </div>
            </div>
            <div className="flex items-start">
              <span className="text-2xl mr-3">✓</span>
              <div>
                <p className="font-semibold mb-1">Application Review</p>
                <p className="text-teal-100 text-sm">Approve or reject vendor participation requests</p>
              </div>
            </div>
            <div className="flex items-start">
              <span className="text-2xl mr-3">✓</span>
              <div>
                <p className="font-semibold mb-1">Workshop Approval</p>
                <p className="text-teal-100 text-sm">Review and approve workshops submitted by professors</p>
              </div>
            </div>
            <div className="flex items-start">
              <span className="text-2xl mr-3">✓</span>
              <div>
                <p className="font-semibold mb-1">Flexible Scheduling</p>
                <p className="text-teal-100 text-sm">Set custom start dates for platform booth applications</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
