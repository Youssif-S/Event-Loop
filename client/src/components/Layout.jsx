import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { 
  FaHome, FaCalendarAlt, FaWallet, FaStore, 
  FaCheckDouble, FaSignOutAlt, FaChalkboardTeacher, FaTicketAlt,
  FaBasketballBall, FaDumbbell, FaGift, FaPoll
} from 'react-icons/fa';

export default function Layout() {
  const navigate = useNavigate();
  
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
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col shadow-sm z-20">
        {/* Logo Area */}
        <div className="p-6 flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white font-bold">EL</div>
          <span className="text-xl font-bold text-gray-800 tracking-tight">EventLoop</span>
        </div>
        
        {/* Navigation Links */}
        <nav className="flex-1 px-4 space-y-1 overflow-y-auto py-4 custom-scrollbar">
          <div className="text-xs font-bold text-gray-400 uppercase px-4 mb-2 mt-2">Menu</div>
          
          <NavItem to="/dashboard" icon={<FaHome />} label="Dashboard" />
          <NavItem to="/events/browse" icon={<FaCalendarAlt />} label="Browse Events" />
          <NavItem to="/events/calendar" icon={<FaCalendarAlt />} label="Event Calendar" />
          
          {/* STUDENT SPECIFIC */}
          {user.role === 'student' && (
             <>
               <NavItem to="/wallet" icon={<FaWallet />} label="My Wallet" />
               <NavItem to="/my-events" icon={<FaTicketAlt />} label="My Tickets" />
               <NavItem to="/courts" icon={<FaBasketballBall />} label="Court Reservations" />
               <NavItem to="/gym-schedule-viewer" icon={<FaDumbbell />} label="Gym Schedule" />
               <NavItem to="/loyalty-programs" icon={<FaGift />} label="Loyalty Programs" />
               <NavItem to="/vendor-polls" icon={<FaPoll />} label="Vendor Polls" />
             </>
          )}

          {/* PROFESSOR SPECIFIC */}
          {(user.role === 'professor' || user.role === 'instructor') && (
             <>
               <div className="text-xs font-bold text-gray-400 uppercase px-4 mb-2 mt-6">Academic</div>
               <NavItem to="/workshops/create" icon={<FaChalkboardTeacher />} label="Host Workshop" />
               <NavItem to="/my-workshops" icon={<FaCalendarAlt />} label="My Workshops" />
               <div className="text-xs font-bold text-gray-400 uppercase px-4 mb-2 mt-6">Campus Life</div>
               <NavItem to="/gym-schedule-viewer" icon={<FaDumbbell />} label="Gym Schedule" />
               <NavItem to="/vendor-polls" icon={<FaPoll />} label="Vendor Polls" />
             </>
          )}

          {/* TA & STAFF SPECIFIC */}
          {(user.role === 'ta' || user.role === 'staff') && (
             <>
               <div className="text-xs font-bold text-gray-400 uppercase px-4 mb-2 mt-6">Campus Life</div>
               <NavItem to="/my-events" icon={<FaTicketAlt />} label="My Tickets" />
               <NavItem to="/gym-schedule-viewer" icon={<FaDumbbell />} label="Gym Schedule" />
               <NavItem to="/vendor-polls" icon={<FaPoll />} label="Vendor Polls" />
             </>
          )}

          {/* VENDOR SPECIFIC */}
          {user.role === 'vendor' && (
             <>
               <div className="text-xs font-bold text-gray-400 uppercase px-4 mb-2 mt-6">Vendor Portal</div>
               <NavItem to="/vendor/dashboard" icon={<FaStore />} label="Vendor Home" />
               <NavItem to="/vendor/booths" icon={<FaStore />} label="My Booths" />
               <NavItem to="/wallet" icon={<FaWallet />} label="Finance" />
             </>
          )}
          
          {/* EVENTS OFFICE SPECIFIC */}
          {user.role === 'event_office' && (
             <>
               <div className="text-xs font-bold text-gray-400 uppercase px-4 mb-2 mt-6">Office Controls</div>
               <NavItem to="/office/dashboard" icon={<FaHome />} label="Office Home" />
               <NavItem to="/office/approvals" icon={<FaCheckDouble />} label="Approvals" />
               <NavItem to="/office/events" icon={<FaCalendarAlt />} label="Manage Events" />
             </>
          )}
        </nav>

        {/* User Profile Footer */}
        <div className="p-4 border-t border-gray-100 bg-gray-50/50">
          <div className="flex items-center gap-3 mb-3">
             <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-blue-600 text-white flex items-center justify-center font-bold shadow-sm">
                {user.firstName?.[0]}
             </div>
             <div className="overflow-hidden">
                <p className="font-bold text-sm text-gray-900 truncate">{user.firstName} {user.lastName}</p>
                <p className="text-xs text-gray-500 capitalize truncate">{user.role.replace('_', ' ')}</p>
             </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 text-sm text-red-600 hover:bg-red-50 py-2 rounded-lg transition-colors font-medium"
          >
            <FaSignOutAlt /> Sign Out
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

function NavItem({ to, icon, label }) {
  return (
    <NavLink 
      to={to} 
      className={({ isActive }) => 
        `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
          isActive 
            ? 'bg-primary text-white shadow-md shadow-primary/20 font-semibold' 
            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
        }`
      }
    >
      <span className="text-lg group-hover:scale-110 transition-transform duration-200">{icon}</span>
      <span className="text-sm">{label}</span>
    </NavLink>
  );
}