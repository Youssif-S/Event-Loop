import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaUsers, FaCalendarAlt, FaUserShield, FaClipboardList, FaChartLine, FaGift, FaStore } from 'react-icons/fa';
import { API } from '../utils/api';
import NotificationBell from '../components/NotificationBell';
import DashboardHero from '../components/DashboardHero';
import ActionCard from '../components/ActionCard';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
     const userData = localStorage.getItem('user') || sessionStorage.getItem('user');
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
     } catch (e) {
         navigate('/login');
     } finally {
         setLoading(false);
     }
  }, [navigate]);

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      if (token) {
        await fetch(`${API}/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
      }
    } catch (_) { /* ignore */ } 
    finally {
      localStorage.clear(); sessionStorage.clear();
      navigate('/login');
    }
  };

  const adminCards = [
    { title: 'User Management', description: 'View, search, and manage all users.', icon: FaUsers, color: 'blue', path: '/admin/users' },
    { title: 'Event Management', description: 'Manage events and monitor attendance.', icon: FaCalendarAlt, color: 'purple', path: '/admin/events' },
    { title: 'Admin Accounts', description: 'Manage admin and event office accounts.', icon: FaUserShield, color: 'green', path: '/admin/admins' },
    { title: 'Role Requests', description: 'Review role upgrade requests.', icon: FaClipboardList, color: 'orange', path: '/admin/role-requests' },
    { title: 'Platform Booths', description: 'Manage vendor platform applications.', icon: FaStore, color: 'pink', path: '/admin/platform-applications' },
    { title: 'Loyalty Applications', description: 'Review loyalty program requests.', icon: FaGift, color: 'amber', path: '/admin/loyalty-applications' },
    { title: 'View Loyalty Programs', description: 'Browse all active loyalty partners.', icon: FaGift, color: 'yellow', path: '/loyalty-programs' },
    { title: 'Attendee Reports', description: 'View attendance statistics.', icon: FaChartLine, color: 'indigo', path: '/admin/attendee-reports' },
    { title: 'Revenue Reports', description: 'View sales and revenue reports.', icon: FaChartLine, color: 'emerald', path: '/admin/revenue-reports' }
  ];

  if (loading) return <div className="min-h-screen flex justify-center items-center"><div className="loading loading-spinner"></div></div>;
  if (!user || user.role !== 'admin') return null; // Final render guard

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <div className="flex justify-end mb-4">
          <NotificationBell />
        </div>

        <DashboardHero user={user} onLogout={handleLogout} />

        <h2 className="text-2xl font-bold text-gray-900 mb-6">Admin Console</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {adminCards.map((card, index) => (
            <ActionCard key={index} {...card} />
          ))}
        </div>
      </div>
    </div>
  );
}