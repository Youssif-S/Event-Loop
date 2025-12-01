import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
    FaHome, FaUser, FaCalendarAlt, FaWallet, FaSignOutAlt,
    FaCompass, FaStore, FaShieldAlt
} from 'react-icons/fa';

const Sidebar = () => {
    const location = useLocation();
    const navigate = useNavigate();

    // Get user role for conditional rendering
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const role = user.role;

    const isActive = (path) => location.pathname === path;

    const NavItem = ({ to, icon: Icon, label }) => (
        <li>
            <Link
                to={to}
                className={`flex items-center gap-4 px-6 py-4 rounded-2xl transition-all duration-300 mb-2 font-bold text-lg
                    ${isActive(to)
                        ? 'bg-primary text-white shadow-lg shadow-primary/30 scale-105'
                        : 'text-base-content/60 hover:bg-base-200 hover:text-primary hover:pl-8'
                    }`}
            >
                <Icon className="text-xl" />
                <span>{label}</span>
            </Link>
        </li>
    );

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    return (
        <div className="drawer-side z-50">
            <label htmlFor="dashboard-drawer" aria-label="close sidebar" className="drawer-overlay backdrop-blur-sm"></label>
            <div className="menu p-6 w-80 min-h-full bg-base-100/90 backdrop-blur-xl text-base-content border-r border-white/20 shadow-2xl">
                {/* Logo Area */}
                <div className="mb-10 px-4">
                    <Link to="/" className="flex items-center gap-2 group">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white font-black text-xl shadow-lg group-hover:scale-110 transition-transform">
                            EL
                        </div>
                        <span className="text-2xl font-black tracking-tight text-base-content">
                            Event<span className="text-primary">Loop</span>
                        </span>
                    </Link>
                </div>

                <ul className="flex-grow space-y-1">
                    <div className="px-6 mb-2 text-xs font-bold text-base-content/40 uppercase tracking-widest">Menu</div>
                    <NavItem to="/dashboard" icon={FaHome} label="Dashboard" />
                    <NavItem to="/events/browse" icon={FaCompass} label="Explore" />
                    <NavItem to="/my-events" icon={FaCalendarAlt} label="My Events" />
                    <NavItem to="/wallet" icon={FaWallet} label="Wallet" />
                    <NavItem to="/profile" icon={FaUser} label="Profile" />

                    {/* Role Specific Links */}
                    {(role === 'vendor' || role === 'admin') && (
                        <>
                            <div className="divider my-4"></div>
                            <div className="px-6 mb-2 text-xs font-bold text-base-content/40 uppercase tracking-widest">Vendor</div>
                            <NavItem to="/vendor/dashboard" icon={FaStore} label="Vendor Portal" />
                        </>
                    )}

                    {role === 'admin' && (
                        <>
                            <div className="divider my-4"></div>
                            <div className="px-6 mb-2 text-xs font-bold text-base-content/40 uppercase tracking-widest">Admin</div>
                            <NavItem to="/admin/dashboard" icon={FaShieldAlt} label="Admin Panel" />
                        </>
                    )}
                </ul>

                {/* Logout Button */}
                <div className="mt-auto pt-6 border-t border-base-200">
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-4 px-6 py-4 w-full rounded-2xl text-error/80 hover:bg-error/10 hover:text-error font-bold transition-all duration-300"
                    >
                        <FaSignOutAlt className="text-xl" />
                        <span>Sign Out</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Sidebar;
