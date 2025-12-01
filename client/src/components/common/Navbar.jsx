<<<<<<< HEAD
import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
    FaSearch, FaGift, FaTachometerAlt, FaUser, FaSignOutAlt,
    FaSignInAlt, FaUserPlus, FaBars, FaTimes, FaArrowLeft,
    FaCalendarAlt, FaWallet, FaStore, FaShieldAlt
} from 'react-icons/fa';

const Navbar = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const token = localStorage.getItem('token');
    const isAuthenticated = !!token;
    const role = user?.role;

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
    const userMenuRef = useRef(null);

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        navigate('/login');
    };

    // Close user menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
                setIsUserMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Universal Back Button Logic
    // Show on all pages except Landing (/) and maybe Dashboard home if desired, 
    // but user asked for "persistent in all pages loged in".
    // We'll hide it on the very root landing page if not logged in, 
    // but for logged in users, it might be useful even on dashboard to go back to previous context.
    // However, usually "Back" on the main dashboard doesn't make sense if it's the start point.
    // Let's show it if history length > 1 OR just always show it except on Landing.
    const showBackButton = location.pathname !== '/';

    return (
        <nav className="bg-base-100 shadow-md sticky top-0 z-50 w-full font-sans">
            <div className="container mx-auto px-4 lg:px-8">
                <div className="flex items-center justify-between h-20">

                    {/* Left Side: Back Button & Logo */}
                    <div className="flex items-center gap-4">
                        {isAuthenticated && showBackButton && (
                            <button
                                onClick={() => navigate(-1)}
                                className="btn btn-circle btn-ghost btn-sm hover:bg-base-200 transition-colors"
                                title="Go Back"
                            >
                                <FaArrowLeft className="text-lg text-base-content/70" />
                            </button>
                        )}

                        <Link to="/" className="flex items-center gap-2 text-2xl font-black text-primary tracking-tight hover:opacity-80 transition-opacity">
                            EventLoop
                        </Link>
                    </div>

                    {/* Desktop Navigation - Consolidated Links */}
                    <div className="hidden xl:flex items-center gap-6">
                        {isAuthenticated ? (
                            <>
                                <Link to="/dashboard" className="flex items-center gap-2 font-bold text-base-content/70 hover:text-primary transition-colors text-base">
                                    <FaTachometerAlt /> Dashboard
                                </Link>
                                <Link to="/events/browse" className="flex items-center gap-2 font-bold text-base-content/70 hover:text-primary transition-colors text-base">
                                    <FaSearch /> Browse
                                </Link>
                                <Link to="/my-events" className="flex items-center gap-2 font-bold text-base-content/70 hover:text-primary transition-colors text-base">
                                    <FaCalendarAlt /> My Events
                                </Link>
                                <Link to="/wallet" className="flex items-center gap-2 font-bold text-base-content/70 hover:text-primary transition-colors text-base">
                                    <FaWallet /> Wallet
                                </Link>
                                <Link to="/loyalty-programs" className="flex items-center gap-2 font-bold text-base-content/70 hover:text-primary transition-colors text-base">
                                    <FaGift /> Loyalty
                                </Link>
                            </>
                        ) : (
                            <>
                                <Link to="/events/browse" className="flex items-center gap-2 font-bold text-base-content/70 hover:text-primary transition-colors text-lg">
                                    <FaSearch /> Browse Events
                                </Link>
                                <Link to="/loyalty-programs" className="flex items-center gap-2 font-bold text-base-content/70 hover:text-primary transition-colors text-lg">
                                    <FaGift /> Loyalty Programs
                                </Link>
                            </>
                        )}
                    </div>

                    {/* Desktop User Menu / Auth Buttons */}
                    <div className="hidden lg:flex items-center gap-4">
                        {!isAuthenticated ? (
                            <>
                                <Link to="/login" className="btn btn-ghost font-bold gap-2 text-lg">
                                    <FaSignInAlt /> Login
                                </Link>
                                <Link to="/register" className="btn btn-primary font-bold px-6 rounded-full text-white shadow-lg shadow-primary/30 gap-2 text-lg">
                                    <FaUserPlus /> Register
                                </Link>
                            </>
                        ) : (
                            <div className="relative" ref={userMenuRef}>
                                <button
                                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                                    className="btn btn-ghost btn-circle avatar ring ring-primary ring-offset-base-100 ring-offset-2 hover:scale-105 transition-transform"
                                >
                                    <div className="w-10 rounded-full">
                                        <img alt="User" src={`https://ui-avatars.com/api/?name=${user.firstName}+${user.lastName}&background=random`} />
                                    </div>
                                </button>

                                {isUserMenuOpen && (
                                    <div className="absolute right-0 mt-3 w-72 bg-base-100 rounded-2xl shadow-2xl border border-base-200 py-2 origin-top-right transform transition-all z-50">
                                        <div className="px-6 py-4 border-b border-base-200 bg-base-200/30">
                                            <p className="font-bold text-primary text-lg">{user.firstName} {user.lastName}</p>
                                            <p className="text-xs text-base-content/60 capitalize font-semibold tracking-wider">{user.role}</p>
                                        </div>
                                        <div className="p-2 space-y-1">
                                            <Link to="/profile" className="flex items-center gap-3 px-4 py-3 hover:bg-base-200 rounded-xl transition-colors font-bold text-base-content/80">
                                                <FaUser className="text-primary" /> Profile
                                            </Link>

                                            {/* Role Specific Links in Dropdown */}
                                            {(role === 'vendor' || role === 'admin') && (
                                                <Link to="/vendor/dashboard" className="flex items-center gap-3 px-4 py-3 hover:bg-base-200 rounded-xl transition-colors font-bold text-base-content/80">
                                                    <FaStore className="text-secondary" /> Vendor Portal
                                                </Link>
                                            )}
                                            {role === 'admin' && (
                                                <Link to="/admin/dashboard" className="flex items-center gap-3 px-4 py-3 hover:bg-base-200 rounded-xl transition-colors font-bold text-base-content/80">
                                                    <FaShieldAlt className="text-accent" /> Admin Panel
                                                </Link>
                                            )}

                                            <div className="divider my-1"></div>
                                            <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 hover:bg-error/10 text-error rounded-xl transition-colors font-bold text-left">
                                                <FaSignOutAlt /> Logout
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Mobile Menu Button */}
                    <div className="xl:hidden">
                        <button
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            className="btn btn-ghost btn-circle text-primary"
                        >
                            {isMobileMenuOpen ? <FaTimes className="text-2xl" /> : <FaBars className="text-2xl" />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile Menu Dropdown */}
            {isMobileMenuOpen && (
                <div className="xl:hidden bg-base-100 border-t border-base-200 shadow-xl absolute w-full left-0 z-40 max-h-[80vh] overflow-y-auto">
                    <div className="p-4 space-y-2">
                        {isAuthenticated ? (
                            <>
                                <div className="px-4 py-2 font-bold text-primary text-lg border-b border-base-200 mb-2">
                                    {user.firstName} {user.lastName}
                                </div>
                                <Link to="/dashboard" className="flex items-center gap-3 px-4 py-3 hover:bg-base-200 rounded-xl font-bold text-lg">
                                    <FaTachometerAlt /> Dashboard
                                </Link>
                                <Link to="/events/browse" className="flex items-center gap-3 px-4 py-3 hover:bg-base-200 rounded-xl font-bold text-lg">
                                    <FaSearch /> Browse Events
                                </Link>
                                <Link to="/my-events" className="flex items-center gap-3 px-4 py-3 hover:bg-base-200 rounded-xl font-bold text-lg">
                                    <FaCalendarAlt /> My Events
                                </Link>
                                <Link to="/wallet" className="flex items-center gap-3 px-4 py-3 hover:bg-base-200 rounded-xl font-bold text-lg">
                                    <FaWallet /> Wallet
                                </Link>
                                <Link to="/loyalty-programs" className="flex items-center gap-3 px-4 py-3 hover:bg-base-200 rounded-xl font-bold text-lg">
                                    <FaGift /> Loyalty Programs
                                </Link>
                                <Link to="/profile" className="flex items-center gap-3 px-4 py-3 hover:bg-base-200 rounded-xl font-bold text-lg">
                                    <FaUser /> Profile
                                </Link>

                                {(role === 'vendor' || role === 'admin') && (
                                    <Link to="/vendor/dashboard" className="flex items-center gap-3 px-4 py-3 hover:bg-base-200 rounded-xl font-bold text-lg">
                                        <FaStore /> Vendor Portal
                                    </Link>
                                )}
                                {role === 'admin' && (
                                    <Link to="/admin/dashboard" className="flex items-center gap-3 px-4 py-3 hover:bg-base-200 rounded-xl font-bold text-lg">
                                        <FaShieldAlt /> Admin Panel
                                    </Link>
                                )}

                                <div className="divider my-2"></div>
                                <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 hover:bg-error/10 text-error rounded-xl font-bold text-left text-lg">
                                    <FaSignOutAlt /> Logout
                                </button>
                            </>
                        ) : (
                            <div className="flex flex-col gap-2">
                                <Link to="/events/browse" className="flex items-center gap-3 px-4 py-3 hover:bg-base-200 rounded-xl font-bold text-lg">
                                    <FaSearch /> Browse Events
                                </Link>
                                <Link to="/loyalty-programs" className="flex items-center gap-3 px-4 py-3 hover:bg-base-200 rounded-xl font-bold text-lg">
                                    <FaGift /> Loyalty Programs
                                </Link>
                                <div className="divider my-2"></div>
                                <Link to="/login" className="btn btn-ghost w-full justify-start gap-3 text-lg font-bold">
                                    <FaSignInAlt /> Login
                                </Link>
                                <Link to="/register" className="btn btn-primary w-full justify-start gap-3 text-white text-lg font-bold">
                                    <FaUserPlus /> Register
                                </Link>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </nav>
=======
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

const Navbar = () => {
    const navigate = useNavigate();
    // TODO: Hook up actual auth state
    const isAuthenticated = false;

    return (
        <div className="navbar bg-base-100 shadow-sm sticky top-0 z-50">
            <div className="navbar-start">
                <div className="dropdown">
                    <div tabIndex={0} role="button" className="btn btn-ghost lg:hidden">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h8m-8 6h16" /></svg>
                    </div>
                    <ul tabIndex={0} className="menu menu-sm dropdown-content mt-3 z-[1] p-2 shadow bg-base-100 rounded-box w-52">
                        <li><Link to="/events/browse">Browse Events</Link></li>
                        <li><Link to="/loyalty-programs">Loyalty Programs</Link></li>
                        {isAuthenticated && <li><Link to="/dashboard">Dashboard</Link></li>}
                    </ul>
                </div>
                <Link to="/" className="btn btn-ghost text-xl text-primary font-bold">EventLoop</Link>
            </div>
            <div className="navbar-center hidden lg:flex">
                <ul className="menu menu-horizontal px-1">
                    <li><Link to="/events/browse">Browse Events</Link></li>
                    <li><Link to="/loyalty-programs">Loyalty Programs</Link></li>
                    {isAuthenticated && <li><Link to="/dashboard">Dashboard</Link></li>}
                </ul>
            </div>
            <div className="navbar-end gap-2">
                {!isAuthenticated ? (
                    <>
                        <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
                        <Link to="/register" className="btn btn-primary btn-sm text-white">Register</Link>
                    </>
                ) : (
                    <div className="dropdown dropdown-end">
                        <div tabIndex={0} role="button" className="btn btn-ghost btn-circle avatar">
                            <div className="w-10 rounded-full">
                                <img alt="User" src="https://daisyui.com/images/stock/photo-1534528741775-53994a69daeb.jpg" />
                            </div>
                        </div>
                        <ul tabIndex={0} className="mt-3 z-[1] p-2 shadow menu menu-sm dropdown-content bg-base-100 rounded-box w-52">
                            <li><Link to="/profile">Profile</Link></li>
                            <li><Link to="/dashboard">Dashboard</Link></li>
                            <li><button onClick={() => console.log('logout')}>Logout</button></li>
                        </ul>
                    </div>
                )}
            </div>
        </div>
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a
    );
};

export default Navbar;
