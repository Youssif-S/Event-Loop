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
  FaSignOutAlt,
  FaUserShield,
  FaBuilding
} from 'react-icons/fa';

const API_BASE = "http://localhost:4000/api";

export default function Dashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  
  const user = useMemo(() => {
    const s = localStorage.getItem('user') || sessionStorage.getItem('user');
    try { return s ? JSON.parse(s) : null; } catch { return null; }
  }, []);

  useEffect(() => {
    if (!user) {
      navigate('/login');
    } else {
      setLoading(false);
    }
  }, [user, navigate]);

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

  // Define role-specific cards
  const getRoleCards = () => {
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
      ],
      admin: [
        {
          title: 'Admin Panel',
          description: 'Manage users and requests',
          icon: FaUserShield,
          gradient: 'from-red-600 to-red-700',
          link: '/admin/panel'
        }
      ],
      event_office: [
        {
          title: 'Create Event',
          description: 'Create a new campus event',
          icon: FaPlus,
          gradient: 'from-emerald-500 to-emerald-600',
          link: '/events/create'
        },
        {
          title: 'Event Management',
          description: 'Manage all events',
          icon: FaUserShield,
          gradient: 'from-violet-500 to-violet-600',
          link: '/events-office'
        }
      ]
    };

    const specificCards = roleSpecificCards[user?.role] || roleSpecificCards.student;
    return [...commonCards, ...specificCards];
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

  const cards = getRoleCards();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="container mx-auto px-4 py-12 max-w-7xl">
        
        {/* Header */}
        <div className="bg-white rounded-3xl shadow-xl p-8 mb-8">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-4xl font-bold text-gray-900 mb-2">
                Welcome back, {user.firstName || user.companyName}! 👋
              </h1>
              <div className="flex items-center gap-3">
                <span className="px-4 py-2 bg-primary/10 text-primary rounded-full text-sm font-semibold">
                  {getRoleTitle()}
                </span>
                <span className="text-gray-600">{user.email}</span>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold transition-all duration-300 hover:shadow-lg"
            >
              <FaSignOutAlt />
              Logout
            </button>
          </div>
        </div>

        {/* Quick Actions Grid */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-6 flex items-center gap-3">
            <span>Quick Actions</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {cards.map((card, index) => {
              const IconComponent = card.icon;
              return (
                <div
                  key={index}
                  onClick={() => navigate(card.link)}
                  className={`bg-gradient-to-br ${card.gradient} rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer hover:scale-105 group`}
                >
                  <div className="p-6 text-white">
                    <IconComponent className="text-5xl mb-4 opacity-90 group-hover:scale-110 transition-transform" />
                    <h3 className="text-xl font-bold mb-2">{card.title}</h3>
                    <p className="text-white/90 text-sm">{card.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Profile Info Card */}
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