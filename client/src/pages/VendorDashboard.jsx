import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaCalendarAlt, FaMapMarkerAlt, FaClock, FaStore, FaListUl, FaBuilding, FaGift, FaExclamationTriangle } from 'react-icons/fa';
import { getJson } from '../utils/api';
import NotificationBell from '../components/NotificationBell';
import DashboardHero from '../components/DashboardHero';
import ActionCard from '../components/ActionCard';

const API_BASE = 'http://localhost:4000/api';

export default function VendorDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bazaars, setBazaars] = useState([]);
  const [bazaarsLoading, setBazaarsLoading] = useState(true);
  const [pendingPayments, setPendingPayments] = useState([]);
  const [approvedLoyaltyProgram, setApprovedLoyaltyProgram] = useState(null);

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
      if (parsedUser.role !== 'vendor') {
        navigate('/dashboard');
        return;
      }
      setUser(parsedUser);
      
      // Start parallel data fetching
      loadUpcomingBazaars(token);
      checkPendingPayments(token);
      loadLoyaltyProgramStatus(token);
    } catch (err) {
      navigate('/login');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  const loadUpcomingBazaars = async (token) => {
    setBazaarsLoading(true);
    try {
      const result = await getJson(`${API_BASE}/events/bazaars/upcoming`, token);
      if (result.status === 200) {
        setBazaars(result.body.bazaars || []);
      }
    } catch (err) {
      console.error('Error loading bazaars:', err);
    } finally {
      setBazaarsLoading(false);
    }
  };

  const checkPendingPayments = async (token) => {
    try {
      const [bazaarRes, platformRes] = await Promise.all([
        fetch(`${API_BASE}/bazaars/applications/my`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_BASE}/platform-booth/applications/my`, { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      if (bazaarRes.ok && platformRes.ok) {
        const bazaarData = await bazaarRes.json();
        const platformData = await platformRes.json();
        const allApplications = [
          ...(bazaarData.approved || []).map(app => ({ ...app, type: 'bazaar' })),
          ...(platformData.approved || []).map(app => ({ ...app, type: 'platform' }))
        ];
        setPendingPayments(allApplications.filter(app => 
          app.status === 'approved' && app.paymentStatus !== 'paid' && app.paymentDeadline
        ));
      }
    } catch (err) {
      console.error('Error checking payments:', err);
    }
  };

  const loadLoyaltyProgramStatus = async (token) => {
    try {
      const result = await getJson(`${API_BASE}/loyalty-program/status`, token);
      if (result.status === 200) setApprovedLoyaltyProgram(result.body.approved);
    } catch (err) {
      console.error('Load loyalty program status error:', err);
    }
  };

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      if (token) await fetch(`${API_BASE}/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }});
    } catch (_) {} finally {
      localStorage.clear(); sessionStorage.clear(); navigate('/login');
    }
  };

  // Render helpers
  const formatDate = (d) => new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const formatTime = (d) => new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  if (loading || !user) return <div className="min-h-screen flex items-center justify-center"><div className="loading loading-spinner loading-lg text-primary"></div></div>;
  if (user.role !== 'vendor') return null;

  const vendorActions = [
    { title: 'My Profile', description: 'Manage company details & documents', icon: FaBuilding, color: 'green', path: '/vendor/profile' },
    { title: 'My Applications', description: 'Track bazaar & booth applications', icon: FaListUl, color: 'purple', path: '/vendor/applications' },
    { title: 'Platform Booth', description: 'Apply for a permanent booth', icon: FaStore, color: 'indigo', path: '/vendor/platform/apply' },
    { 
      title: approvedLoyaltyProgram ? 'Loyalty Status' : 'Join Loyalty', 
      description: approvedLoyaltyProgram ? 'View program details' : 'Apply for loyalty program', 
      icon: FaGift, 
      color: approvedLoyaltyProgram ? 'teal' : 'amber', 
      path: approvedLoyaltyProgram ? '/vendor/loyalty/status' : '/vendor/loyalty/apply' 
    },
    { title: 'Browse Events', description: 'See all campus events', icon: FaCalendarAlt, color: 'blue', path: '/events/browse' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex justify-end mb-4">
          <NotificationBell />
        </div>

        <DashboardHero user={user} onLogout={handleLogout} />

        {/* URGENT PAYMENT ALERT */}
        {pendingPayments.length > 0 && (
          <div className="mb-8 animate-pulse">
             <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl flex items-center justify-between shadow-sm">
               <div className="flex items-center">
                 <FaExclamationTriangle className="text-red-500 text-3xl mr-4" />
                 <div>
                   <h3 className="text-lg font-bold text-red-800">Action Required: Pending Payments</h3>
                   <p className="text-red-700">
                     You have {pendingPayments.length} approved application(s) awaiting payment. 
                     Total due: <strong>{pendingPayments.reduce((sum, app) => sum + (app.paymentAmount || 0), 0)} EGP</strong>.
                   </p>
                 </div>
               </div>
               <button onClick={() => navigate('/vendor/payments')} className="btn btn-error text-white btn-sm md:btn-md">
                 Pay Now
               </button>
             </div>
          </div>
        )}

        <h2 className="text-2xl font-bold text-gray-900 mb-6">Vendor Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6 mb-12">
          {vendorActions.map((card, index) => (
            <ActionCard key={index} {...card} />
          ))}
        </div>

        {/* Upcoming Bazaars Section */}
        <div className="bg-white rounded-3xl shadow-xl p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <FaStore className="text-purple-600" />
              Upcoming Bazaars
            </h2>
            {bazaars.length > 0 && <span className="badge badge-primary badge-lg">{bazaars.length} Available</span>}
          </div>

          {bazaarsLoading ? (
            <div className="flex justify-center py-12"><span className="loading loading-spinner loading-lg text-primary"></span></div>
          ) : bazaars.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <FaCalendarAlt className="mx-auto text-5xl text-gray-300 mb-4" />
              <p>No upcoming bazaars open for applications right now.</p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {bazaars.map((bazaar) => (
                <div key={bazaar._id} className="border border-gray-200 rounded-2xl p-6 hover:shadow-lg transition-all bg-gray-50">
                  <h3 className="text-xl font-bold text-gray-800 mb-3 truncate">{bazaar.title}</h3>
                  <div className="space-y-2 mb-6 text-sm text-gray-600">
                    <div className="flex items-center gap-2"><FaCalendarAlt className="text-purple-500"/> {formatDate(bazaar.startAt)}</div>
                    <div className="flex items-center gap-2"><FaClock className="text-purple-500"/> {formatTime(bazaar.startAt)} - {formatTime(bazaar.endAt)}</div>
                    {bazaar.location && <div className="flex items-center gap-2"><FaMapMarkerAlt className="text-purple-500"/> {bazaar.location}</div>}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => navigate(`/events/${bazaar._id}`)} className="btn btn-outline btn-sm flex-1">Details</button>
                    <button onClick={() => navigate(`/vendor/bazaar/${bazaar._id}/apply`)} className="btn btn-primary btn-sm flex-1">Apply</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}