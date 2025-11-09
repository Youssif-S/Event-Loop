import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  FaCalendarAlt, 
  FaListUl, 
  FaPlus, 
  FaWallet,
  FaHeart,
  FaDumbbell,
  FaBasketballBall,
  FaChalkboardTeacher,
  FaStore,
  FaGift,
  FaBell,
  FaUserShield,
  FaBuilding,
  FaUsers,
  FaCheckCircle,
  FaClipboardList,
  FaExclamationTriangle,
  FaClock
} from 'react-icons/fa';
import DashboardHeader from '../components/DashboardHeader';
import DashboardCard from '../components/DashboardCard';
import DashboardStatsCard from '../components/DashboardStatsCard';

const API_BASE = 'http://localhost:4000/api';

export default function Dashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({});
  
  const user = useMemo(() => {
    const s = localStorage.getItem('user') || sessionStorage.getItem('user');
    try { return s ? JSON.parse(s) : null; } catch { return null; }
  }, []);

  useEffect(() => {
    if (!user) {
      navigate('/login');
    } else {
      setLoading(false);
      // Fetch role-specific stats if admin or event office
      if (user.role === 'admin' || user.role === 'event_office') {
        fetchStats();
      }
    }
  }, [user, navigate]);

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      
      if (user.role === 'event_office') {
        const eventsRes = await fetch(`${API_BASE}/events`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const eventsData = await eventsRes.json();
        const events = eventsData.events || [];
        
        setStats({
          totalEvents: events.length,
          upcomingEvents: events.filter(e => new Date(e.startAt) > new Date()).length,
          pendingApplications: 0, // Would need actual API endpoint
          pendingWorkshops: 0 // Would need actual API endpoint
        });
      }
      
      if (user.role === 'admin') {
        const usersRes = await fetch(`${API_BASE}/admin/users`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const usersData = await usersRes.json();
        
        setStats({
          totalUsers: usersData.users?.length || 0,
          pendingVerifications: usersData.users?.filter(u => !u.isVerified).length || 0,
          blockedUsers: usersData.users?.filter(u => u.isBlocked).length || 0
        });
      }
    } catch (err) {
      console.error('Failed to fetch stats:', err);
    }
  };

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      if (token) {
        await fetch(`${API_BASE}/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
      }
    } catch (_) {
      // ignore
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      navigate('/login');
    }
  };

  const getRoleTitle = () => {
    const titles = {
      student: '🎓 Student',
      professor: '👨‍🏫 Professor',
      ta: '👨‍🎓 Teaching Assistant',
      staff: '👥 Staff Member',
      vendor: '🏢 Vendor',
      admin: '👑 Administrator',
      event_office: '📅 Event Office'
    };
    return titles[user?.role] || 'User';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex justify-center items-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex justify-center items-center">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Not Logged In</h2>
          <p className="text-gray-600 mb-6">Please log in to view your dashboard</p>
          <Link to="/login" className="btn bg-primary hover:bg-primary-dark text-white">
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  // Render role-specific dashboard
  if (user.role === 'admin') {
    return <AdminDashboardView user={user} stats={stats} onLogout={handleLogout} navigate={navigate} />;
  }
  
  if (user.role === 'event_office') {
    return <EventOfficeDashboardView user={user} stats={stats} onLogout={handleLogout} navigate={navigate} />;
  }

  return <DefaultDashboardView user={user} onLogout={handleLogout} navigate={navigate} />;
}

// Default Dashboard for Student/Professor/TA/Staff/Vendor
function DefaultDashboardView({ user, onLogout, navigate }) {
  const commonCards = [
    {
      title: 'Browse Events',
      description: 'Discover upcoming campus events',
      icon: FaCalendarAlt,
      gradient: 'from-blue-500 to-blue-600',
      link: '/events/browse'
    },
    {
      title: 'Event Calendar',
      description: 'View events in calendar format',
      icon: FaCalendarAlt,
      gradient: 'from-purple-500 to-purple-600',
      link: '/events/calendar'
    },
    {
      title: 'My Favorites',
      description: 'View your favorited events',
      icon: FaHeart,
      gradient: 'from-pink-500 to-pink-600',
      link: '/events/browse'
    },
    {
      title: 'My Wallet',
      description: 'View balance and transactions',
      icon: FaWallet,
      gradient: 'from-green-500 to-green-600',
      link: '/wallet'
    }
  ];

  const roleSpecificCards = {
    student: [
      {
        title: 'My Registrations',
        description: 'View your registered events',
        icon: FaListUl,
        gradient: 'from-indigo-500 to-indigo-600',
        link: '/my-events'
      },
      {
        title: 'Court Reservations',
        description: 'View and reserve courts',
        icon: FaBasketballBall,
        gradient: 'from-orange-500 to-orange-600',
        link: '/courts'
      },
      {
        title: 'Gym Schedule',
        description: 'View gym session times',
        icon: FaDumbbell,
        gradient: 'from-red-500 to-red-600',
        link: '/gym-schedule-viewer'
      },
      {
        title: 'Loyalty Programs',
        description: 'GUC loyalty discounts',
        icon: FaGift,
        gradient: 'from-yellow-500 to-yellow-600',
        link: '/loyalty-programs'
      }
    ],
    professor: [
      {
        title: 'My Registrations',
        description: 'View your registered events',
        icon: FaListUl,
        gradient: 'from-indigo-500 to-indigo-600',
        link: '/my-events'
      },
      {
        title: 'Create Workshop',
        description: 'Create a new workshop',
        icon: FaChalkboardTeacher,
        gradient: 'from-teal-500 to-teal-600',
        link: '/events/workshop'
      },
      {
        title: 'My Workshops',
        description: 'Manage your workshops',
        icon: FaChalkboardTeacher,
        gradient: 'from-cyan-500 to-cyan-600',
        link: '/events/my-workshops'
      },
      {
        title: 'Gym Schedule',
        description: 'View gym session times',
        icon: FaDumbbell,
        gradient: 'from-red-500 to-red-600',
        link: '/gym-schedule-viewer'
      }
    ],
    ta: [
      {
        title: 'My Registrations',
        description: 'View your registered events',
        icon: FaListUl,
        gradient: 'from-indigo-500 to-indigo-600',
        link: '/my-events'
      },
      {
        title: 'Gym Schedule',
        description: 'View gym session times',
        icon: FaDumbbell,
        gradient: 'from-red-500 to-red-600',
        link: '/gym-schedule-viewer'
      }
    ],
    staff: [
      {
        title: 'My Registrations',
        description: 'View your registered events',
        icon: FaListUl,
        gradient: 'from-indigo-500 to-indigo-600',
        link: '/my-events'
      },
      {
        title: 'Gym Schedule',
        description: 'View gym session times',
        icon: FaDumbbell,
        gradient: 'from-red-500 to-red-600',
        link: '/gym-schedule-viewer'
      }
    ],
    vendor: [
      {
        title: 'View Bazaars',
        description: 'Browse bazaar opportunities',
        icon: FaStore,
        gradient: 'from-amber-500 to-amber-600',
        link: '/vendor/dashboard'
      },
      {
        title: 'My Applications',
        description: 'Manage booth applications',
        icon: FaListUl,
        gradient: 'from-indigo-500 to-indigo-600',
        link: '/vendor/applications'
      },
      {
        title: 'My Profile',
        description: 'Update company details',
        icon: FaBuilding,
        gradient: 'from-gray-500 to-gray-600',
        link: '/vendor/profile'
      }
    ]
  };

  const cards = [...commonCards, ...(roleSpecificCards[user.role] || [])];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="container mx-auto px-4 py-12 max-w-7xl">
        <DashboardHeader user={user} roleTitle={getRoleTitle(user.role)} onLogout={onLogout} />

        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {cards.map((card, index) => (
              <DashboardCard
                key={index}
                {...card}
                onClick={() => navigate(card.link)}
              />
            ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl shadow-xl p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Profile Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {user.firstName && (
              <div>
                <p className="text-sm text-gray-600 mb-1">Full Name</p>
                <p className="text-lg font-semibold text-gray-900">
                  {user.firstName} {user.lastName}
                </p>
              </div>
            )}
            {user.companyName && (
              <div>
                <p className="text-sm text-gray-600 mb-1">Company Name</p>
                <p className="text-lg font-semibold text-gray-900">{user.companyName}</p>
              </div>
            )}
            <div>
              <p className="text-sm text-gray-600 mb-1">Email Address</p>
              <p className="text-lg font-semibold text-gray-900">{user.email}</p>
            </div>
            {user.uniId && (
              <div>
                <p className="text-sm text-gray-600 mb-1">University ID</p>
                <p className="text-lg font-semibold text-gray-900">{user.uniId}</p>
              </div>
            )}
            <div>
              <p className="text-sm text-gray-600 mb-1">Role</p>
              <p className="text-lg font-semibold text-gray-900 capitalize">
                {user.role.replace('_', ' ')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function getRoleTitle(role) {
  const titles = {
    student: '🎓 Student',
    professor: '👨‍🏫 Professor',
    ta: '👨‍🎓 Teaching Assistant',
    staff: '👥 Staff Member',
    vendor: '🏢 Vendor',
    admin: '👑 Administrator',
    event_office: '📅 Event Office'
  };
  return titles[role] || 'User';
}

// Admin Dashboard View
function AdminDashboardView({ user, stats, onLogout, navigate }) {
  const adminCards = [
    {
      title: 'User Management',
      description: 'Manage all users',
      icon: FaUsers,
      gradient: 'from-blue-500 to-blue-600',
      link: '/admin/users'
    },
    {
      title: 'Verification Requests',
      description: 'Review pending verifications',
      icon: FaCheckCircle,
      gradient: 'from-green-500 to-green-600',
      link: '/admin/verifications'
    },
    {
      title: 'Event Management',
      description: 'Oversee all events',
      icon: FaCalendarAlt,
      gradient: 'from-purple-500 to-purple-600',
      link: '/events/browse'
    },
    {
      title: 'Reports',
      description: 'View system reports',
      icon: FaClipboardList,
      gradient: 'from-orange-500 to-orange-600',
      link: '/admin/reports'
    },
    {
      title: 'Settings',
      description: 'System configuration',
      icon: FaUserShield,
      gradient: 'from-red-500 to-red-600',
      link: '/admin/settings'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="container mx-auto px-4 py-12 max-w-7xl">
        <DashboardHeader user={user} roleTitle="👑 Administrator" onLogout={onLogout} />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <DashboardStatsCard
            title="Total Users"
            value={stats.totalUsers || 0}
            icon={FaUsers}
            color="blue"
          />
          <DashboardStatsCard
            title="Pending Verifications"
            value={stats.pendingVerifications || 0}
            icon={FaClock}
            color="yellow"
          />
          <DashboardStatsCard
            title="Blocked Users"
            value={stats.blockedUsers || 0}
            icon={FaExclamationTriangle}
            color="red"
          />
        </div>

        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">Admin Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {adminCards.map((card, index) => (
              <DashboardCard
                key={index}
                {...card}
                onClick={() => navigate(card.link)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Event Office Dashboard View
function EventOfficeDashboardView({ user, stats, onLogout, navigate }) {
  const eventOfficeCards = [
    {
      title: 'Create Event',
      description: 'Create a new campus event',
      icon: FaPlus,
      gradient: 'from-emerald-500 to-emerald-600',
      link: '/events/create'
    },
    {
      title: 'All Events',
      description: 'View and manage all events',
      icon: FaCalendarAlt,
      gradient: 'from-blue-500 to-blue-600',
      link: '/events/browse'
    },
    {
      title: 'Pending Workshops',
      description: 'Review workshop proposals',
      icon: FaChalkboardTeacher,
      gradient: 'from-purple-500 to-purple-600',
      link: '/events/my-workshops'
    },
    {
      title: 'Bazaar Applications',
      description: 'Manage vendor applications',
      icon: FaStore,
      gradient: 'from-orange-500 to-orange-600',
      link: '/admin/bazaar-applications'
    },
    {
      title: 'Event Calendar',
      description: 'View calendar overview',
      icon: FaCalendarAlt,
      gradient: 'from-pink-500 to-pink-600',
      link: '/events/calendar'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="container mx-auto px-4 py-12 max-w-7xl">
        <DashboardHeader user={user} roleTitle="📅 Event Office" onLogout={onLogout} />

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <DashboardStatsCard
            title="Total Events"
            value={stats.totalEvents || 0}
            icon={FaCalendarAlt}
            color="blue"
          />
          <DashboardStatsCard
            title="Upcoming Events"
            value={stats.upcomingEvents || 0}
            icon={FaClock}
            color="green"
          />
          <DashboardStatsCard
            title="Pending Applications"
            value={stats.pendingApplications || 0}
            icon={FaClipboardList}
            color="orange"
          />
          <DashboardStatsCard
            title="Pending Workshops"
            value={stats.pendingWorkshops || 0}
            icon={FaChalkboardTeacher}
            color="purple"
          />
        </div>

        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">Event Management</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {eventOfficeCards.map((card, index) => (
              <DashboardCard
                key={index}
                {...card}
                onClick={() => navigate(card.link)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}