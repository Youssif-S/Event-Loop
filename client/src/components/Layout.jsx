import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { 
  FaHome, FaCalendarAlt, FaWallet, FaStore, 
  FaCheckDouble, FaSignOutAlt, FaChalkboardTeacher, FaTicketAlt,
  FaBasketballBall, FaDumbbell, FaGift, FaPoll, FaChevronLeft, FaChevronRight,
  FaUsers, FaUserShield, FaChartLine, FaPlusCircle, FaListUl, FaBuilding
} from 'react-icons/fa';
import logo from '/logo.svg';
import logoSmall from '/logo_small.png';

export default function Layout() {
  const navigate = useNavigate();
  const [isCollapsed, setIsCollapsed] = useState(false);
  
  // Centralized user retrieval
  const user = React.useMemo(() => {
    try {
      const s = localStorage.getItem('user') || sessionStorage.getItem('user');
      return s ? JSON.parse(s) : null;
    } catch { return null; }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.clear();
    navigate('/login');
  };

  if (!user) return <Outlet />; 

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* SIDEBAR - Fixed Left Navigation */}
      <aside className={`${isCollapsed ? 'w-20' : 'w-64'} bg-white border-r border-gray-200 flex flex-col shadow-sm z-20 transition-all duration-300 relative`}>
        
        {/* Collapse Toggle Button */}
        <button 
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute -right-3 top-9 bg-white border border-gray-200 rounded-full p-1 shadow-md text-gray-500 hover:text-primary z-50"
        >
          {isCollapsed ? <FaChevronRight size={12} /> : <FaChevronLeft size={12} />}
        </button>

        {/* Logo Area */}
        <div className={`${isCollapsed ? 'p-4' : 'p-3'} flex items-center justify-center`}>
          {isCollapsed ? (
            <img src={logoSmall} alt="Event Loop" className="w-12 h-12 flex-shrink-0" />
          ) : (
            <img src={logo} alt="Event Loop" className="w-full max-w-[220px] h-auto flex-shrink-0" />
          )}
        </div>
        
        {/* Navigation Links */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto py-4 custom-scrollbar">
          {!isCollapsed && <div className="text-xs font-bold text-gray-400 uppercase px-4 mb-2 mt-2">Menu</div>}
          
          {user.role === 'admin' ? (
            <NavItem to="/admin/dashboard" icon={<FaHome />} label="Admin Dashboard" isCollapsed={isCollapsed} />
          ) : user.role === 'event_office' ? (
            <NavItem to="/events-office/dashboard" icon={<FaHome />} label="Office Dashboard" isCollapsed={isCollapsed} />
          ) : user.role === 'vendor' ? (
            <NavItem to="/vendor/dashboard" icon={<FaHome />} label="Vendor Dashboard" isCollapsed={isCollapsed} />
          ) : (
            <NavItem to="/dashboard" icon={<FaHome />} label="Dashboard" isCollapsed={isCollapsed} />
          )}
          {user.role === 'vendor' ? (
            <NavItem to="/bazaars" icon={<FaStore />} label="Browse Bazaars" isCollapsed={isCollapsed} />
          ) : (
            <NavItem to="/events/browse" icon={<FaCalendarAlt />} label="Browse Events" isCollapsed={isCollapsed} />
          )}
          <NavItem to="/events/calendar" icon={<FaCalendarAlt />} label="Event Calendar" isCollapsed={isCollapsed} />
          
          {/* STUDENT SPECIFIC */}
          {user.role === 'student' && (
             <>
               <NavItem to="/wallet" icon={<FaWallet />} label="My Wallet" isCollapsed={isCollapsed} />
               <NavItem to="/my-events" icon={<FaTicketAlt />} label="Registrations" isCollapsed={isCollapsed} />
               <NavItem to="/courts" icon={<FaBasketballBall />} label="Court Reservations" isCollapsed={isCollapsed} />
               <NavItem to="/gym-schedule-viewer" icon={<FaDumbbell />} label="Gym Schedule" isCollapsed={isCollapsed} />
               <NavItem to="/loyalty-programs" icon={<FaGift />} label="Loyalty Programs" isCollapsed={isCollapsed} />
               <NavItem to="/vendor-polls" icon={<FaPoll />} label="Vendor Polls" isCollapsed={isCollapsed} />
             </>
          )}

          {/* PROFESSOR SPECIFIC */}
          {(user.role === 'professor' || user.role === 'instructor') && (
             <>
               {!isCollapsed && <div className="text-xs font-bold text-gray-400 uppercase px-4 mb-2 mt-6">Academic</div>}
               <NavItem to="/events/workshop" icon={<FaChalkboardTeacher />} label="Host Workshop" isCollapsed={isCollapsed} />
               <NavItem to="/events/my-workshops" icon={<FaCalendarAlt />} label="My Workshops" isCollapsed={isCollapsed} />
               {!isCollapsed && <div className="text-xs font-bold text-gray-400 uppercase px-4 mb-2 mt-6">Campus Life</div>}
               <NavItem to="/gym-schedule-viewer" icon={<FaDumbbell />} label="Gym Schedule" isCollapsed={isCollapsed} />
               <NavItem to="/vendor-polls" icon={<FaPoll />} label="Vendor Polls" isCollapsed={isCollapsed} />
             </>
          )}

          {/* TA & STAFF SPECIFIC */}
          {(user.role === 'ta' || user.role === 'staff') && (
             <>
               {!isCollapsed && <div className="text-xs font-bold text-gray-400 uppercase px-4 mb-2 mt-6">Campus Life</div>}
               <NavItem to="/my-events" icon={<FaTicketAlt />} label="Registrations" isCollapsed={isCollapsed} />
               <NavItem to="/gym-schedule-viewer" icon={<FaDumbbell />} label="Gym Schedule" isCollapsed={isCollapsed} />
               <NavItem to="/vendor-polls" icon={<FaPoll />} label="Vendor Polls" isCollapsed={isCollapsed} />
             </>
          )}

          {/* VENDOR SPECIFIC */}
          {user.role === 'vendor' && (
             <>
               {!isCollapsed && <div className="text-xs font-bold text-gray-400 uppercase px-4 mb-2 mt-6">Vendor Portal</div>}
               <NavItem to="/vendor/applications" icon={<FaListUl />} label="My Applications" isCollapsed={isCollapsed} />
               <NavItem to="/vendor/platform/apply" icon={<FaStore />} label="Platform Booth" isCollapsed={isCollapsed} />
               <NavItem to="/vendor/loyalty/status" icon={<FaGift />} label="Loyalty Program" isCollapsed={isCollapsed} />
               <NavItem to="/vendor/payments" icon={<FaWallet />} label="Payments" isCollapsed={isCollapsed} />
               <NavItem to="/vendor/profile" icon={<FaBuilding />} label="My Profile" isCollapsed={isCollapsed} />
             </>
          )}
          
          {/* ADMIN SPECIFIC */}
          {user.role === 'admin' && (
             <>
               {!isCollapsed && <div className="text-xs font-bold text-gray-400 uppercase px-4 mb-2 mt-6">Administration</div>}
               <NavItem to="/admin/users" icon={<FaUsers />} label="Manage Users" isCollapsed={isCollapsed} />
               <NavItem to="/admin/admins" icon={<FaUserShield />} label="Admin Accounts" isCollapsed={isCollapsed} />
               <NavItem to="/admin/role-requests" icon={<FaCheckDouble />} label="Role Requests" isCollapsed={isCollapsed} />
               
               {!isCollapsed && <div className="text-xs font-bold text-gray-400 uppercase px-4 mb-2 mt-6">Content</div>}
               <NavItem to="/admin/events" icon={<FaCalendarAlt />} label="Manage Events" isCollapsed={isCollapsed} />
               <NavItem to="/admin/platform-applications" icon={<FaStore />} label="Platform Booths" isCollapsed={isCollapsed} />
               <NavItem to="/admin/loyalty-applications" icon={<FaGift />} label="Loyalty Apps" isCollapsed={isCollapsed} />
               
               {!isCollapsed && <div className="text-xs font-bold text-gray-400 uppercase px-4 mb-2 mt-6">Reports</div>}
               <NavItem to="/admin/attendee-reports" icon={<FaChartLine />} label="Attendee Reports" isCollapsed={isCollapsed} />
               <NavItem to="/admin/revenue-reports" icon={<FaWallet />} label="Revenue Reports" isCollapsed={isCollapsed} />
             </>
          )}
          
          {/* EVENTS OFFICE SPECIFIC */}
          {user.role === 'event_office' && (
             <>
               {!isCollapsed && <div className="text-xs font-bold text-gray-400 uppercase px-4 mb-2 mt-6">Office Controls</div>}
               <NavItem to="/events/create" icon={<FaPlusCircle />} label="Create Event" isCollapsed={isCollapsed} />
               <NavItem to="/events-office/events" icon={<FaCalendarAlt />} label="Manage Events" isCollapsed={isCollapsed} />
               <NavItem to="/events-office/gym-sessions" icon={<FaDumbbell />} label="Gym Sessions" isCollapsed={isCollapsed} />

               {!isCollapsed && <div className="text-xs font-bold text-gray-400 uppercase px-4 mb-2 mt-6">Approvals</div>}
               <NavItem to="/events-office/pending-workshops" icon={<FaChalkboardTeacher />} label="Workshop Approvals" isCollapsed={isCollapsed} />
               <NavItem to="/events-office/platform-applications" icon={<FaStore />} label="Booth Applications" isCollapsed={isCollapsed} />
               <NavItem to="/events-office/loyalty-applications" icon={<FaGift />} label="Loyalty Apps" isCollapsed={isCollapsed} />
               <NavItem to="/events-office/vendor-polls" icon={<FaPoll />} label="Manage Polls" isCollapsed={isCollapsed} />

               {!isCollapsed && <div className="text-xs font-bold text-gray-400 uppercase px-4 mb-2 mt-6">Reports</div>}
               <NavItem to="/events-office/attendee-report" icon={<FaChartLine />} label="Attendee Reports" isCollapsed={isCollapsed} />
               <NavItem to="/events-office/revenue-report" icon={<FaWallet />} label="Revenue Reports" isCollapsed={isCollapsed} />
             </>
          )}
        </nav>

        {/* User Profile Footer */}
        <div className={`p-4 border-t border-gray-100 bg-gray-50/50 ${isCollapsed ? 'flex justify-center' : ''}`}>
          <div className={`flex items-center gap-3 mb-3 ${isCollapsed ? 'justify-center' : ''}`}>
             <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-blue-600 text-white flex items-center justify-center font-bold shadow-sm flex-shrink-0">
                {user.firstName?.[0]}
             </div>
             {!isCollapsed && (
               <div className="overflow-hidden">
                  <p className="font-bold text-sm text-gray-900 truncate">{user.firstName} {user.lastName}</p>
                  <p className="text-xs text-gray-500 capitalize truncate">{user.role.replace('_', ' ')}</p>
               </div>
             )}
          </div>
          <button 
            onClick={handleLogout}
            className={`w-full flex items-center justify-center gap-2 text-sm text-red-600 hover:bg-red-50 py-2 rounded-lg transition-colors font-medium ${isCollapsed ? 'px-0' : ''}`}
            title="Sign Out"
          >
            <FaSignOutAlt /> {!isCollapsed && 'Sign Out'}
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA - Scrollable */}
      <main className="flex-1 overflow-y-auto relative bg-slate-50">
        <div className="min-h-full">
           {/* This Outlet renders whatever page the user is on (EventDetail, Wallet, etc.) */}
           <Outlet /> 
        </div>
      </main>
    </div>
  );
}

function NavItem({ to, icon, label, isCollapsed }) {
  return (
    <NavLink 
      to={to} 
      title={isCollapsed ? label : ''}
      className={({ isActive }) => 
        `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
          isActive 
            ? 'bg-primary text-white shadow-md shadow-primary/20 font-semibold' 
            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
        } ${isCollapsed ? 'justify-center px-2' : ''}`
      }
    >
      <span className="text-lg group-hover:scale-110 transition-transform duration-200 flex-shrink-0">{icon}</span>
      {!isCollapsed && <span className="text-sm whitespace-nowrap">{label}</span>}
    </NavLink>
  );
}