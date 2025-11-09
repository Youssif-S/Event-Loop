import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaUsers, FaCalendarAlt, FaUserShield, FaClipboardList } from 'react-icons/fa';
import { API } from '../utils/api';
import NotificationBell from '../components/NotificationBell';

export default function AdminDashboard() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      if (token) {
        await fetch(`${API}/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
      }
    } catch (_) {
      // ignore
    } finally {
      localStorage.removeItem('token'); localStorage.removeItem('user');
      sessionStorage.removeItem('token'); sessionStorage.removeItem('user');
      navigate('/login');
    }
  };

  const dashboardCards = [
    {
      title: 'User Management',
      description: 'View, search, and manage all users. Block or unblock user accounts.',
      icon: FaUsers,
      color: 'from-blue-500 to-blue-600',
      path: '/admin/users'
    },
    {
      title: 'Event Management',
      description: 'Manage all events, approve submissions, and monitor attendance.',
      icon: FaCalendarAlt,
      color: 'from-purple-500 to-purple-600',
      path: '/admin/events'
    },
    {
      title: 'Admin Accounts',
      description: 'Manage admin and event office accounts.',
      icon: FaUserShield,
      color: 'from-green-500 to-green-600',
      path: '/admin/admins'
    },
    {
      title: 'Role Requests',
      description: 'Review and approve role upgrade requests from users.',
      icon: FaClipboardList,
      color: 'from-orange-500 to-orange-600',
      path: '/admin/role-requests'
    },
    {
      title: 'Platform Booth Applications',
      description: 'Review and manage vendor platform booth applications.',
      icon: FaClipboardList,
      color: 'from-pink-500 to-pink-600',
      path: '/admin/platform-applications'
    },
    {
      title: 'Loyalty Program Applications',
      description: 'Review and approve vendor loyalty program requests.',
      icon: FaClipboardList,
      color: 'from-amber-500 to-amber-600',
      path: '/admin/loyalty-applications'
    },
    {
      title: 'View Loyalty Programs',
      description: 'Browse all active loyalty program partners and their discounts.',
      icon: FaClipboardList,
      color: 'from-yellow-500 to-orange-500',
      path: '/loyalty-programs'
    },
    {
      title: 'Attendee Reports',
      description: 'View attendance statistics and analytics across all events.',
      icon: FaClipboardList,
      color: 'from-blue-500 to-blue-600',
      path: '/admin/attendee-reports'
    },
    {
      title: 'Revenue Reports',
      description: 'View sales report containing all revenue from different events.',
      icon: FaClipboardList,
      color: 'from-green-500 to-emerald-600',
      path: '/admin/revenue-reports'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Top bar with Notification Bell and Logout */}
        <div className="flex justify-end items-center gap-4 mb-4">
          <NotificationBell />
          <button onClick={handleLogout} className="btn btn-sm btn-outline">Logout</button>
        </div>

        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Admin Dashboard
          </h1>
          <p className="text-xl text-gray-600">
            Manage your platform from one central location
          </p>
        </div>

        {/* Dashboard Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {dashboardCards.map((card, index) => {
            const Icon = card.icon;
            return (
              <div
                key={index}
                onClick={() => navigate(card.path)}
                className="group relative bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer overflow-hidden"
              >
                {/* Gradient Background */}
                <div className={`absolute inset-0 bg-gradient-to-br ${card.color} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}></div>
                
                {/* Content */}
                <div className="relative p-8">
                  <div className="flex items-start space-x-4">
                    {/* Icon */}
                    <div className={`flex-shrink-0 w-16 h-16 bg-gradient-to-br ${card.color} rounded-xl flex items-center justify-center transform group-hover:scale-110 transition-transform duration-300`}>
                      <Icon className="text-white text-2xl" />
                    </div>
                    
                    {/* Text */}
                    <div className="flex-1">
                      <h3 className="text-2xl font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
                        {card.title}
                      </h3>
                      <p className="text-gray-600 leading-relaxed">
                        {card.description}
                      </p>
                    </div>
                  </div>

                  {/* Arrow Icon */}
                  <div className="mt-6 flex items-center text-blue-600 font-semibold group-hover:translate-x-2 transition-transform duration-300">
                    <span>Go to {card.title}</span>
                    <svg className="ml-2 w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Stats Section (Optional) */}
        <div className="mt-12 bg-white rounded-2xl shadow-lg p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <button
              onClick={() => navigate('/admin/users')}
              className="btn btn-outline btn-primary"
            >
              View All Users
            </button>
            <button
              onClick={() => navigate('/admin/events')}
              className="btn btn-outline btn-secondary"
            >
              View Events
            </button>
            <button
              onClick={() => navigate('/admin/role-requests')}
              className="btn btn-outline btn-accent"
            >
              Role Requests
            </button>
            <button
              onClick={() => navigate('/profile')}
              className="btn btn-outline"
            >
              My Profile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}