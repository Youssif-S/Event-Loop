import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaCalendarAlt, FaMapMarkerAlt, FaClock, FaStore, FaListUl,
  FaBuilding, FaGift, FaExclamationTriangle, FaChartPie, FaWallet, FaArrowRight
} from 'react-icons/fa';
import { getJson } from '../utils/api';
import NotificationBell from '../components/NotificationBell';

const API_BASE = 'http://localhost:4000/api';

export default function VendorDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bazaars, setBazaars] = useState([]);
  const [bazaarsLoading, setBazaarsLoading] = useState(true);
  const [pendingPayments, setPendingPayments] = useState([]);
  const [approvedLoyaltyProgram, setApprovedLoyaltyProgram] = useState(null);
  const [stats, setStats] = useState({
    activeApplications: 0,
    totalSales: 0,
    upcomingEvents: 0
  });

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');

    if (!token || !userData) { navigate('/login'); return; }

    try {
      const parsedUser = JSON.parse(userData);
      if (parsedUser.role !== 'vendor') { navigate('/dashboard'); return; }
      setUser(parsedUser);

      loadUpcomingBazaars(token);
      checkPendingPayments(token);
      loadLoyaltyProgramStatus(token);

      // Mock stats
      setStats({
        activeApplications: 3,
        totalSales: 12500,
        upcomingEvents: 2
      });
    } catch (err) { navigate('/login'); }
    finally { setLoading(false); }
  }, [navigate]);

  const loadUpcomingBazaars = async (token) => {
    setBazaarsLoading(true);
    try {
      const result = await getJson(`${API_BASE}/events/bazaars/upcoming`, token);
      if (result.status === 200) setBazaars(result.body.bazaars || []);
    } catch (err) { console.error('Error loading bazaars:', err); }
    finally { setBazaarsLoading(false); }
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
    } catch (err) { console.error('Error checking payments:', err); }
  };

  const loadLoyaltyProgramStatus = async (token) => {
    try {
      const result = await getJson(`${API_BASE}/loyalty-program/status`, token);
      if (result.status === 200) setApprovedLoyaltyProgram(result.body.approved);
    } catch (err) { console.error('Load loyalty program status error:', err); }
  };

  const formatDate = (d) => new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const formatTime = (d) => new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

  if (loading) return <div className="min-h-screen flex items-center justify-center"><span className="loading loading-spinner loading-lg text-primary"></span></div>;

  const vendorActions = [
    { title: 'Company Profile', count: 'Edit', icon: FaBuilding, color: 'bg-blue-500', path: '/vendor/profile' },
    { title: 'My Applications', count: stats.activeApplications, icon: FaListUl, color: 'bg-purple-500', path: '/vendor/applications' },
    { title: 'Platform Booth', count: 'Apply', icon: FaStore, color: 'bg-indigo-500', path: '/vendor/platform/apply' },
    {
      title: approvedLoyaltyProgram ? 'Loyalty Status' : 'Join Loyalty',
      count: approvedLoyaltyProgram ? 'Active' : 'New',
      icon: FaGift,
      color: approvedLoyaltyProgram ? 'bg-teal-500' : 'bg-amber-500',
      path: approvedLoyaltyProgram ? '/vendor/loyalty/status' : '/vendor/loyalty/apply'
    },
  ];

  return (
    <div className="min-h-screen bg-base-200/50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-10">
          <div>
            <h1 className="text-4xl font-black text-base-content mb-2">Vendor Portal</h1>
            <p className="text-base-content/60 font-medium">Manage your business and events</p>
          </div>
          <div className="flex items-center gap-4">
            <NotificationBell />
            <div className="avatar placeholder">
              <div className="bg-neutral text-neutral-content rounded-full w-12 ring ring-primary ring-offset-base-100 ring-offset-2">
                <span className="text-xl">{user?.firstName?.[0]}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Urgent Alerts */}
        {pendingPayments.length > 0 && (
          <div className="alert alert-error shadow-lg mb-8 rounded-2xl text-white border-0">
            <FaExclamationTriangle className="text-3xl" />
            <div>
              <h3 className="font-bold text-lg">Action Required: Pending Payments</h3>
              <div className="text-sm opacity-90">
                You have {pendingPayments.length} approved application(s) awaiting payment.
                Total due: <strong>{pendingPayments.reduce((sum, app) => sum + (app.paymentAmount || 0), 0)} EGP</strong>.
              </div>
            </div>
            <button onClick={() => navigate('/vendor/payments')} className="btn btn-sm btn-white text-error hover:bg-white/90 border-0">
              Pay Now
            </button>
          </div>
        )}

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <div className="stats shadow-xl bg-gradient-to-br from-primary to-primary-focus text-primary-content rounded-[2rem]">
            <div className="stat">
              <div className="stat-figure text-primary-content/50">
                <FaChartPie className="text-4xl" />
              </div>
              <div className="stat-title text-primary-content/70">Total Sales</div>
              <div className="stat-value">{stats.totalSales.toLocaleString()}</div>
              <div className="stat-desc text-primary-content/70">EGP (Estimated)</div>
            </div>
          </div>

          <div className="stats shadow-xl bg-base-100 rounded-[2rem]">
            <div className="stat">
              <div className="stat-figure text-secondary">
                <FaListUl className="text-4xl" />
              </div>
              <div className="stat-title">Active Applications</div>
              <div className="stat-value text-secondary">{stats.activeApplications}</div>
              <div className="stat-desc">In progress</div>
            </div>
          </div>

          <div className="stats shadow-xl bg-base-100 rounded-[2rem]">
            <div className="stat">
              <div className="stat-figure text-accent">
                <FaCalendarAlt className="text-4xl" />
              </div>
              <div className="stat-title">Upcoming Events</div>
              <div className="stat-value text-accent">{stats.upcomingEvents}</div>
              <div className="stat-desc">Confirmed participation</div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
          <FaStore className="text-primary" /> Vendor Tools
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {vendorActions.map((card, index) => (
            <div
              key={index}
              onClick={() => navigate(card.path)}
              className="card bg-base-100 shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer group border border-base-200 rounded-[2rem]"
            >
              <div className="card-body p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className={`p-4 rounded-2xl ${card.color} text-white shadow-lg group-hover:scale-110 transition-transform`}>
                    <card.icon className="text-2xl" />
                  </div>
                  <div className="badge badge-ghost font-bold">{card.count}</div>
                </div>
                <h3 className="card-title text-lg font-bold mb-1">{card.title}</h3>
                <div className="flex justify-end mt-4">
                  <button className="btn btn-circle btn-sm btn-ghost group-hover:bg-base-200">
                    <FaArrowRight />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Upcoming Bazaars */}
        <div className="card bg-base-100 shadow-xl rounded-[2.5rem] border border-base-200">
          <div className="card-body p-8">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-black flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600">
                  <FaStore />
                </div>
                Upcoming Bazaars
              </h2>
              {bazaars.length > 0 && <span className="badge badge-primary badge-lg">{bazaars.length} Open</span>}
            </div>

            {bazaarsLoading ? (
              <div className="flex justify-center py-12"><span className="loading loading-spinner loading-lg text-primary"></span></div>
            ) : bazaars.length === 0 ? (
              <div className="text-center py-16 bg-base-200/50 rounded-3xl">
                <FaCalendarAlt className="mx-auto text-6xl text-base-content/20 mb-4" />
                <h3 className="text-xl font-bold mb-2">No Bazaars Available</h3>
                <p className="text-base-content/60">Check back later for new opportunities.</p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {bazaars.map((bazaar) => (
                  <div key={bazaar._id} className="card bg-base-200/30 hover:bg-base-200 transition-colors border border-base-200 rounded-3xl group">
                    <div className="card-body p-6">
                      <div className="flex justify-between items-start mb-4">
                        <div className="badge badge-primary badge-outline font-bold">Bazaar</div>
                        <div className="text-xs font-bold text-base-content/40 uppercase tracking-wider">Open</div>
                      </div>

                      <h3 className="card-title text-xl font-bold mb-4 group-hover:text-primary transition-colors">{bazaar.title}</h3>

                      <div className="space-y-3 mb-6 text-sm font-medium text-base-content/70">
                        <div className="flex items-center gap-3">
                          <FaCalendarAlt className="text-primary" /> {formatDate(bazaar.startAt)}
                        </div>
                        <div className="flex items-center gap-3">
                          <FaClock className="text-primary" /> {formatTime(bazaar.startAt)} - {formatTime(bazaar.endAt)}
                        </div>
                        {bazaar.location && (
                          <div className="flex items-center gap-3">
                            <FaMapMarkerAlt className="text-primary" /> {bazaar.location}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-3 mt-auto">
                        <button onClick={() => navigate(`/events/${bazaar._id}`)} className="btn btn-ghost btn-sm rounded-xl">Details</button>
                        <button onClick={() => navigate(`/vendor/bazaar/${bazaar._id}/apply`)} className="btn btn-primary btn-sm rounded-xl shadow-lg shadow-primary/20">Apply Now</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}