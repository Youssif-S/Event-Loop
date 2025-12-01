import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FaUsers, FaCalendarAlt, FaUserShield, FaClipboardList,
  FaChartLine, FaGift, FaStore, FaServer, FaBell, FaSearch, FaArrowRight
} from 'react-icons/fa';
import NotificationBell from '../components/NotificationBell';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeEvents: 0,
    pendingRequests: 0,
    revenue: 0
  });

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (!userData) { navigate('/login'); return; }
    try {
      const parsed = JSON.parse(userData);
      if (parsed.role !== 'admin') { navigate('/dashboard'); return; }
      setUser(parsed);
      // Mock stats for now - in real app, fetch from API
      setStats({
        totalUsers: 1250,
        activeEvents: 45,
        pendingRequests: 12,
        revenue: 154000
      });
    } catch (e) { navigate('/login'); }
    finally { setLoading(false); }
  }, [navigate]);

  const adminCards = [
    { title: 'User Management', count: '1.2k', icon: FaUsers, color: 'bg-blue-500', path: '/admin/users' },
    { title: 'Event Management', count: '45', icon: FaCalendarAlt, color: 'bg-purple-500', path: '/admin/events' },
    { title: 'Admin Accounts', count: '8', icon: FaUserShield, color: 'bg-green-500', path: '/admin/admins' },
    { title: 'Role Requests', count: '12', icon: FaClipboardList, color: 'bg-orange-500', path: '/admin/role-requests' },
    { title: 'Platform Booths', count: '5', icon: FaStore, color: 'bg-pink-500', path: '/admin/platform-applications' },
    { title: 'Loyalty Apps', count: '3', icon: FaGift, color: 'bg-yellow-500', path: '/admin/loyalty-applications' },
    { title: 'Reports', count: 'View', icon: FaChartLine, color: 'bg-indigo-500', path: '/admin/attendee-reports' },
  ];

  if (loading) return <div className="min-h-screen flex justify-center items-center"><span className="loading loading-spinner loading-lg text-primary"></span></div>;

  return (
    <div className="min-h-screen bg-base-200/50 flex">
      {/* Sidebar Placeholder (assuming DashboardLayout handles it, but adding visual context if standalone) */}

      <div className="flex-1 p-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-10">
          <div>
            <h1 className="text-4xl font-black text-base-content mb-2">Admin Console</h1>
            <p className="text-base-content/60 font-medium">Welcome back, {user?.firstName}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative hidden md:block">
              <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-base-content/30" />
              <input
                type="text"
                placeholder="Search system..."
                className="input input-bordered rounded-full pl-10 w-64 bg-base-100 focus:w-80 transition-all"
              />
            </div>
            <NotificationBell />
            <div className="avatar placeholder">
              <div className="bg-neutral text-neutral-content rounded-full w-12 ring ring-primary ring-offset-base-100 ring-offset-2">
                <span className="text-xl">{user?.firstName?.[0]}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          <div className="stats shadow-xl bg-gradient-to-br from-primary to-primary-focus text-primary-content rounded-[2rem]">
            <div className="stat">
              <div className="stat-figure text-primary-content/50">
                <FaUsers className="text-4xl" />
              </div>
              <div className="stat-title text-primary-content/70">Total Users</div>
              <div className="stat-value">{stats.totalUsers.toLocaleString()}</div>
              <div className="stat-desc text-primary-content/70">↗︎ 12% more than last month</div>
            </div>
          </div>

          <div className="stats shadow-xl bg-base-100 rounded-[2rem]">
            <div className="stat">
              <div className="stat-figure text-secondary">
                <FaCalendarAlt className="text-4xl" />
              </div>
              <div className="stat-title">Active Events</div>
              <div className="stat-value text-secondary">{stats.activeEvents}</div>
              <div className="stat-desc">5 ending today</div>
            </div>
          </div>

          <div className="stats shadow-xl bg-base-100 rounded-[2rem]">
            <div className="stat">
              <div className="stat-figure text-accent">
                <FaClipboardList className="text-4xl" />
              </div>
              <div className="stat-title">Pending Requests</div>
              <div className="stat-value text-accent">{stats.pendingRequests}</div>
              <div className="stat-desc">Requires attention</div>
            </div>
          </div>

          <div className="stats shadow-xl bg-base-100 rounded-[2rem]">
            <div className="stat">
              <div className="stat-figure text-success">
                <FaChartLine className="text-4xl" />
              </div>
              <div className="stat-title">Total Revenue</div>
              <div className="stat-value text-success">{stats.revenue.toLocaleString()}</div>
              <div className="stat-desc">EGP (Year to date)</div>
            </div>
          </div>
        </div>

        {/* Quick Actions Grid */}
        <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
          <FaServer className="text-primary" /> Management Modules
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-10">
          {adminCards.map((card, index) => (
            <div
              key={index}
              onClick={() => navigate(card.path)}
              className="card bg-base-100 shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer group border border-base-200 rounded-[2rem] overflow-hidden"
            >
              <div className="card-body p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className={`p-4 rounded-2xl ${card.color} text-white shadow-lg group-hover:scale-110 transition-transform`}>
                    <card.icon className="text-2xl" />
                  </div>
                  <div className="badge badge-ghost font-bold">{card.count}</div>
                </div>
                <h3 className="card-title text-lg font-bold mb-1">{card.title}</h3>
                <p className="text-base-content/60 text-sm mb-4">Access and manage {card.title.toLowerCase()} settings.</p>
                <div className="flex justify-end">
                  <button className="btn btn-circle btn-sm btn-ghost group-hover:bg-base-200">
                    <FaArrowRight />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Recent Activity / System Health (Placeholder) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="card bg-base-100 shadow-xl rounded-[2.5rem] border border-base-200">
            <div className="card-body">
              <h3 className="card-title mb-4">System Health</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Server Status</span>
                  <span className="badge badge-success gap-2"><span className="w-2 h-2 rounded-full bg-white"></span> Online</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium">Database Response</span>
                  <span className="text-success font-bold">12ms</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium">Last Backup</span>
                  <span className="text-base-content/60">2 hours ago</span>
                </div>
                <progress className="progress progress-primary w-full" value="100" max="100"></progress>
              </div>
            </div>
          </div>

          <div className="card bg-base-100 shadow-xl rounded-[2.5rem] border border-base-200">
            <div className="card-body">
              <h3 className="card-title mb-4">Quick Links</h3>
              <div className="flex flex-wrap gap-3">
                <button className="btn btn-outline rounded-full">Create Announcement</button>
                <button className="btn btn-outline rounded-full">View Audit Logs</button>
                <button className="btn btn-outline rounded-full">System Settings</button>
                <button className="btn btn-outline rounded-full">Export Data</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}