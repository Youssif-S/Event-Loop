import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaCalendarAlt, FaMapMarkerAlt, FaClock, FaStore, FaGift, 
  FaExclamationTriangle, FaWallet, FaCheckCircle, FaArrowRight 
} from 'react-icons/fa';
import { getJson } from '../utils/api';
import NotificationBell from '../components/NotificationBell';
import StatCard from '../components/StatCard';

const API_BASE = 'http://localhost:4000/api';

export default function VendorDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bazaars, setBazaars] = useState([]);
  const [pendingPayments, setPendingPayments] = useState([]);
  const [approvedLoyaltyProgram, setApprovedLoyaltyProgram] = useState(null);
  const [stats, setStats] = useState({
    upcomingBazaars: 0,
    pendingPayments: 0,
    activeApplications: 0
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
      if (parsedUser.role !== 'vendor') {
        navigate('/dashboard');
        return;
      }
      setUser(parsedUser);
      fetchDashboardData(token);
    } catch (err) {
      navigate('/login');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  const fetchDashboardData = async (token) => {
    try {
      // 1. Fetch Upcoming Bazaars
      const bazaarsRes = await getJson(`${API_BASE}/events/bazaars/upcoming`, token);
      const bazaarsList = bazaarsRes.status === 200 ? (bazaarsRes.body.bazaars || []) : [];
      setBazaars(bazaarsList);

      // 2. Fetch Applications & Payments
      const [bazaarAppsRes, platformAppsRes] = await Promise.all([
        fetch(`${API_BASE}/bazaars/applications/my`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_BASE}/platform-booth/applications/my`, { headers: { 'Authorization': `Bearer ${token}` } })
      ]);

      let pendingPay = [];
      let activeAppsCount = 0;

      if (bazaarAppsRes.ok && platformAppsRes.ok) {
        const bazaarData = await bazaarAppsRes.json();
        const platformData = await platformAppsRes.json();
        
        // Count active applications (pending or approved)
        const allBazaarApps = [...(bazaarData.pending || []), ...(bazaarData.approved || [])];
        const allPlatformApps = [...(platformData.pending || []), ...(platformData.approved || [])];
        activeAppsCount = allBazaarApps.length + allPlatformApps.length;

        // Filter pending payments
        const approvedBazaar = (bazaarData.approved || []).map(app => ({ ...app, type: 'bazaar' }));
        const approvedPlatform = (platformData.approved || []).map(app => ({ ...app, type: 'platform' }));
        
        pendingPay = [...approvedBazaar, ...approvedPlatform].filter(app => 
          app.paymentStatus !== 'paid' && app.paymentDeadline
        );
        setPendingPayments(pendingPay);
      }

      // 3. Fetch Loyalty Status
      const loyaltyRes = await getJson(`${API_BASE}/loyalty-program/status`, token);
      if (loyaltyRes.status === 200) {
        setApprovedLoyaltyProgram(loyaltyRes.body.approved);
      }

      setStats({
        upcomingBazaars: bazaarsList.length,
        pendingPayments: pendingPay.length,
        activeApplications: activeAppsCount
      });

    } catch (err) {
      console.error('Error loading dashboard data:', err);
    }
  };

  // Render helpers
  const formatDate = (d) => new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const formatTime = (d) => new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  if (loading || !user) return <div className="min-h-screen flex items-center justify-center"><div className="loading loading-spinner loading-lg text-primary"></div></div>;
  if (user.role !== 'vendor') return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex justify-end mb-4">
          <NotificationBell />
        </div>

        {/* Hero Section */}
        <div className="bg-gradient-to-br from-primary to-emerald-600 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden mb-8">
           <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-16 -mt-16 pointer-events-none"></div>
           <div className="relative z-10">
             <h1 className="text-3xl md:text-4xl font-bold mb-2">Welcome back, {user.companyName || user.firstName}!</h1>
             <p className="text-emerald-100 text-lg mb-8 max-w-xl">
               Manage your booth applications, track payments, and explore new opportunities on campus.
             </p>
             <div className="flex gap-3">
               <button 
                 onClick={() => navigate('/vendor/applications')}
                 className="px-6 py-3 bg-white text-primary rounded-xl font-bold shadow-sm hover:bg-gray-50 transition-colors"
               >
                 My Applications
               </button>
               <button 
                 onClick={() => navigate('/vendor/payments')}
                 className="px-6 py-3 bg-primary-dark/30 text-white border border-white/20 rounded-xl font-bold hover:bg-primary-dark/50 transition-colors"
               >
                 View Payments
               </button>
             </div>
           </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <StatCard 
              label="Pending Payments" 
              value={pendingPayments.length} 
              icon={FaWallet} 
              color={pendingPayments.length > 0 ? "red" : "green"} 
              link="/vendor/payments" 
            />
            <StatCard 
              label="Upcoming Bazaars" 
              value={bazaars.length} 
              icon={FaCalendarAlt} 
              color="purple" 
              link="#upcoming-bazaars"
            />
             <StatCard 
              label="Loyalty Status" 
              value={approvedLoyaltyProgram ? "Active" : "Inactive"} 
              icon={FaGift} 
              color={approvedLoyaltyProgram ? "pink" : "gray"} 
              link="/vendor/loyalty/status" 
            />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          {/* Pending Payments Widget */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <FaExclamationTriangle className="text-orange-500" />
                Action Required
              </h3>
              <button onClick={() => navigate('/vendor/payments')} className="btn btn-ghost btn-xs text-primary">View All</button>
            </div>
            
            <div className="space-y-4">
              {pendingPayments.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-3">
                    <FaCheckCircle className="text-green-500 text-xl" />
                  </div>
                  <p className="text-gray-500 text-sm">All payments are up to date!</p>
                </div>
              ) : (
                pendingPayments.slice(0, 3).map((payment, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-red-50 rounded-xl border border-red-100">
                    <div>
                      <p className="font-semibold text-gray-800">{payment.eventName || 'Booth Application'}</p>
                      <p className="text-xs text-red-600 font-medium">Deadline: {new Date(payment.paymentDeadline).toLocaleDateString()}</p>
                    </div>
                    <button 
                      onClick={() => navigate('/vendor/payments')}
                      className="btn btn-xs btn-error text-white"
                    >
                      Pay Now
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Loyalty Program Widget */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <FaGift className="text-pink-500" />
                Loyalty Program
              </h3>
              <button onClick={() => navigate('/vendor/loyalty/status')} className="btn btn-ghost btn-xs text-primary">Manage</button>
            </div>
            
            {approvedLoyaltyProgram ? (
              <div className="bg-pink-50 rounded-xl p-6 text-center">
                <h4 className="font-bold text-pink-700 text-lg mb-2">Active Program</h4>
                <p className="text-pink-600/80 mb-4">{approvedLoyaltyProgram.description}</p>
                <div className="badge badge-secondary badge-outline">
                  {approvedLoyaltyProgram.discountPercentage}% Discount
                </div>
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-gray-500 mb-4">Join the GUC Loyalty Program to attract more students to your business.</p>
                <button 
                  onClick={() => navigate('/vendor/loyalty/apply')}
                  className="btn btn-outline btn-secondary btn-sm"
                >
                  Apply Now
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Upcoming Bazaars Section */}
        <div id="upcoming-bazaars">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <FaStore className="text-primary" />
              Upcoming Bazaars
            </h2>
            <button onClick={() => navigate('/events/browse')} className="text-primary font-semibold hover:underline">Browse All Events</button>
          </div>

          {bazaars.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center shadow-sm border border-gray-100">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <FaCalendarAlt className="text-gray-400 text-2xl" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">No Upcoming Bazaars</h3>
              <p className="text-gray-500">There are no bazaars scheduled at the moment. Check back later!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {bazaars.map((bazaar) => (
                <div key={bazaar._id} className="bg-white rounded-2xl shadow-sm hover:shadow-md transition-all border border-gray-100 overflow-hidden flex flex-col">
                  <div className="h-32 bg-gray-100 relative">
                    {bazaar.image ? (
                      <img src={bazaar.image} alt={bazaar.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-r from-blue-100 to-purple-100">
                        <FaStore className="text-4xl text-blue-300" />
                      </div>
                    )}
                    <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full text-xs font-bold text-primary shadow-sm">
                      Bazaar
                    </div>
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <h3 className="font-bold text-lg text-gray-900 mb-2 line-clamp-1">{bazaar.title}</h3>
                    <div className="space-y-2 mb-4 flex-1">
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <FaCalendarAlt className="text-gray-400" />
                        {formatDate(bazaar.startAt)}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-500">
                        <FaMapMarkerAlt className="text-gray-400" />
                        {bazaar.location}
                      </div>
                    </div>
                    <button 
                      onClick={() => navigate(`/vendor/bazaar/${bazaar._id}/apply`)}
                      className="w-full btn btn-primary btn-sm rounded-lg"
                    >
                      Apply for Booth
                    </button>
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