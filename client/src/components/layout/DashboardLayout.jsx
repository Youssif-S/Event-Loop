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
        </div>
    );
};

export default DashboardLayout;
