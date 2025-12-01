<<<<<<< HEAD
import React, { useState } from 'react';
import Navbar from '../common/Navbar';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

const DashboardLayout = ({ children }) => {
    // The Navbar is now the single source of navigation.
    // We remove the Sidebar and the Drawer structure.
    // The Navbar is already sticky in its own component, but we can enforce it here if needed.

    return (
        <div className="min-h-screen bg-base-200 font-sans flex flex-col">
            {/* Navbar is self-contained and sticky */}
            <Navbar />

            {/* Page Content */}
            <main className="flex-grow px-4 py-6 lg:px-10 lg:py-10 max-w-[1600px] mx-auto w-full">
                {children}
            </main>
=======
import React from 'react';
import Sidebar from '../common/Sidebar';
import { FaBars, FaBell } from 'react-icons/fa';

const DashboardLayout = ({ children }) => {
    // Mock user for header
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    return (
        <div className="drawer lg:drawer-open bg-base-200 min-h-screen font-sans">
            <input id="dashboard-drawer" type="checkbox" className="drawer-toggle" />

            <div className="drawer-content flex flex-col">
                {/* Mobile Header */}
                <div className="w-full navbar bg-base-100/80 backdrop-blur-md lg:hidden sticky top-0 z-40 border-b border-base-200">
                    <div className="flex-none">
                        <label htmlFor="dashboard-drawer" aria-label="open sidebar" className="btn btn-square btn-ghost text-primary">
                            <FaBars className="text-xl" />
                        </label>
                    </div>
                    <div className="flex-1 px-2 mx-2 text-xl font-black text-primary">EventLoop</div>
                    <div className="flex-none">
                        <button className="btn btn-ghost btn-circle">
                            <FaBell className="text-xl text-base-content/60" />
                        </button>
                    </div>
                </div>

                {/* Desktop Header (Optional, or integrated into page content) */}
                <div className="hidden lg:flex justify-end items-center p-6 gap-4">
                    <button className="btn btn-ghost btn-circle relative">
                        <FaBell className="text-xl text-base-content/60" />
                        <span className="badge badge-xs badge-primary absolute top-2 right-2"></span>
                    </button>
                    <div className="flex items-center gap-3 bg-base-100 px-4 py-2 rounded-full shadow-sm border border-base-200">
                        <div className="text-right hidden md:block">
                            <div className="font-bold text-sm">{user.firstName} {user.lastName}</div>
                            <div className="text-xs text-base-content/60 capitalize">{user.role}</div>
                        </div>
                        <div className="avatar placeholder">
                            <div className="bg-primary text-white rounded-full w-10">
                                <span className="text-lg font-bold">{user.firstName?.[0]}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Page Content */}
                <main className="flex-grow px-6 pb-6 lg:px-10 lg:pb-10 max-w-[1600px] mx-auto w-full">
                    {children}
                </main>
            </div>

            <Sidebar />
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a
        </div>
    );
};

export default DashboardLayout;
