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

  const markAsPaid = async (applicationId) => {
    if (!window.confirm('Mark this application as paid?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const res = await fetch(`${API_BASE}/bazaars/applications/${applicationId}/mark-paid`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ amount: 0 }) // You can add amount input if needed
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Failed to mark as paid');
      }

      alert('Application marked as paid successfully');
      fetchBazaarApplications();
    } catch (error) {
      console.error('Mark as paid error:', error);
      alert(error.message);
    }
  };

  const handleConfirmPayment = async (applicationId) => {
    if (!window.confirm('Confirm that payment has been received for this application?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const response = await fetch(`${API_BASE}/bazaars/applications/${applicationId}/confirm-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to confirm payment');
      }

      const data = await response.json();
      alert(data.message || 'Payment confirmed successfully!');
      
      // Refresh the applications list
      fetchBazaarApplications();
    } catch (error) {
      console.error('Confirm payment error:', error);
      alert('Error: ' + error.message);
    }
  };

  const renderBazaarApplication = (app) => {
    return (
      <div key={app._id} className="card bg-white shadow-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center mb-4">
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-semibold text-gray-800 truncate">{app.eventName}</h3>
            <p className="text-sm text-gray-600">{app.vendorName} • {app.status}</p>
          </div>
          <div className="mt-2 sm:mt-0 sm:ml-4">
            <span className="badge badge-outline badge-sm">
              {new Date(app.startAt).toLocaleDateString()}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm mb-4">
          <div>
            <span className="font-semibold text-gray-700">Event Type:</span>
            <span className="ml-2">{app.eventType}</span>
          </div>
          <div>
            <span className="font-semibold text-gray-700">Booth Type:</span>
            <span className="ml-2">{app.boothType}</span>
          </div>
          <div>
            <span className="font-semibold text-gray-700">Application ID:</span>
            <span className="ml-2">{app._id}</span>
          </div>
          <div>
            <span className="font-semibold text-gray-700">Submission Date:</span>
            <span className="ml-2">{new Date(app.createdAt).toLocaleDateString()}</span>
          </div>
          {/* Payment Status */}
          {app.status === 'approved' && (
            <div className="col-span-2">
              <span className="font-semibold text-gray-700">Payment Status:</span>
              {app.paymentStatus === 'paid' ? (
                <div className="badge badge-success ml-2">
                  ✓ Paid on {new Date(app.paidAt).toLocaleDateString()}
                </div>
              ) : (
                <div className="badge badge-warning ml-2">
                  ⏳ Awaiting Payment Confirmation
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2 justify-end mt-4">
          {app.status === 'pending' && (
            <>
              <button 
                onClick={() => handleApproveClick(app)}
                className="btn btn-success btn-sm"
              >
                ✓ Approve
              </button>
              <button 
                onClick={() => handleRejectClick(app)}
                className="btn btn-error btn-sm"
              >
                ✕ Reject
              </button>
            </>
          )}
          
          {app.status === 'approved' && app.paymentStatus !== 'paid' && (
            <button 
              onClick={() => handleConfirmPayment(app._id)}
              className="btn btn-primary btn-sm"
            >
              💰 Confirm Payment
            </button>
          )}

          {app.status === 'approved' && app.paymentStatus === 'paid' && (
            <div className="text-sm text-success flex items-center gap-1">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              Payment Confirmed - Vendor can upload IDs
            </div>
          )}
        </div>
      </div>
    );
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
    { title: 'Vendor Polls', description: 'Create and manage vendor polls', icon: FaPoll, color: 'violet', path: '/events-office/vendor-polls' },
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