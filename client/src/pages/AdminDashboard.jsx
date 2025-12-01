import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaUsers, FaCalendarAlt, FaUserShield, FaClipboardList, FaCheckDouble, FaArrowRight } from 'react-icons/fa';
import { API } from '../utils/api';
import NotificationBell from '../components/NotificationBell';
import StatCard from '../components/StatCard';

const API_BASE = 'http://localhost:4000/api';
const API_AUTH = 'http://localhost:4000/api/auth';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalEvents: 0,
    pendingRequests: 0
  });
  const [recentUsers, setRecentUsers] = useState([]);
  const [pendingRequestsList, setPendingRequestsList] = useState([]);

  useEffect(() => {
     const userData = localStorage.getItem('user') || sessionStorage.getItem('user');
     const token = localStorage.getItem('token') || sessionStorage.getItem('token');

     if (!userData) {
         navigate('/login');
         return;
     }
     try {
         const parsed = JSON.parse(userData);
         if (parsed.role !== 'admin') {
             navigate('/dashboard');
             return;
         }
         setUser(parsed);
         if (token) fetchStats(token);
     } catch (e) {
         navigate('/login');
     } finally {
         setLoading(false);
     }
  }, [navigate]);

  const fetchStats = async (token) => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const results = await Promise.allSettled([
        fetch(`${API_BASE}/users`, { headers }),
        fetch(`${API_BASE}/events`, { headers }),
        fetch(`${API_AUTH}/role-requests`, { headers })
      ]);

      const newStats = { ...stats };
      
      if (results[0].status === 'fulfilled' && results[0].value.ok) {
         const users = await results[0].value.json();
         newStats.totalUsers = Array.isArray(users) ? users.length : 0;
         if (Array.isArray(users)) {
             setRecentUsers(users.slice(-5).reverse()); // Show last 5 users
         }
      }
      if (results[1].status === 'fulfilled' && results[1].value.ok) {
         const events = await results[1].value.json();
         newStats.totalEvents = Array.isArray(events) ? events.length : 0;
      }
      if (results[2].status === 'fulfilled' && results[2].value.ok) {
         const requests = await results[2].value.json();
         newStats.pendingRequests = Array.isArray(requests) ? requests.length : 0;
         if (Array.isArray(requests)) {
             setPendingRequestsList(requests.slice(0, 5)); // Show first 5 pending
         }
      }
      setStats(newStats);
    } catch (e) {
      console.error("Failed to fetch stats", e);
    }
  };

  if (loading) return <div className="min-h-screen flex justify-center items-center"><div className="loading loading-spinner"></div></div>;
  if (!user || user.role !== 'admin') return null; 

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex justify-end mb-4">
          <NotificationBell />
        </div>

        {/* Hero Section (Replaces DashboardHero) */}
        <div className="bg-gradient-to-br from-primary to-emerald-600 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden mb-8">
           <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-16 -mt-16 pointer-events-none"></div>
           <div className="relative z-10">
             <h1 className="text-3xl md:text-4xl font-bold mb-2">Welcome back, {user.firstName || user.username || 'Admin'}!</h1>
             <p className="text-emerald-100 text-lg mb-8 max-w-xl">
               Overview of system performance, user management, and platform statistics.
             </p>
             <div className="flex gap-3">
               <button 
                 onClick={() => navigate('/admin/users')}
                 className="px-6 py-3 bg-white text-primary rounded-xl font-bold shadow-sm hover:bg-gray-50 transition-colors"
               >
                 Manage Users
               </button>
               <button 
                 onClick={() => navigate('/admin/role-requests')}
                 className="px-6 py-3 bg-primary-dark/30 text-white border border-white/20 rounded-xl font-bold hover:bg-primary-dark/50 transition-colors"
               >
                 View Requests
               </button>
             </div>
           </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <StatCard label="Total Users" value={stats.totalUsers} icon={FaUsers} color="blue" link="/admin/users" />
            <StatCard label="Total Events" value={stats.totalEvents} icon={FaCalendarAlt} color="purple" link="/admin/events" />
            <StatCard label="Pending Requests" value={stats.pendingRequests} icon={FaCheckDouble} color="orange" link="/admin/role-requests" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Pending Role Requests Widget */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <FaClipboardList className="text-orange-500" />
                Pending Role Requests
              </h3>
              <button onClick={() => navigate('/admin/role-requests')} className="btn btn-ghost btn-xs text-primary">View All</button>
            </div>
            
            <div className="space-y-4">
              {pendingRequestsList.length === 0 ? (
                <p className="text-gray-500 text-sm italic">No pending requests.</p>
              ) : (
                pendingRequestsList.map((req) => (
                  <div key={req._id || req.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                    <div>
                      <p className="font-semibold text-gray-800">{req.username || 'Unknown User'}</p>
                      <p className="text-xs text-gray-500">Requesting: <span className="uppercase font-bold text-orange-600">{req.requestedRole}</span></p>
                    </div>
                    <button 
                      onClick={() => navigate('/admin/role-requests')}
                      className="btn btn-xs btn-outline btn-primary"
                    >
                      Review
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Users Widget */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <FaUsers className="text-blue-500" />
                Newest Users
              </h3>
              <button onClick={() => navigate('/admin/users')} className="btn btn-ghost btn-xs text-primary">View All</button>
            </div>
            
            <div className="space-y-4">
              {recentUsers.length === 0 ? (
                <p className="text-gray-500 text-sm italic">No users found.</p>
              ) : (
                recentUsers.map((u) => (
                  <div key={u._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs">
                        {u.username ? u.username.substring(0,2).toUpperCase() : '??'}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-800">{u.username}</p>
                        <p className="text-xs text-gray-500">{u.email}</p>
                      </div>
                    </div>
                    <span className="badge badge-sm badge-ghost">{u.role}</span>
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