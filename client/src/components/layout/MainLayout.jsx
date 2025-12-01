import React from 'react';
import Navbar from '../common/Navbar';

const MainLayout = ({ children }) => {
    return (
        <div className="min-h-screen flex flex-col bg-base-100 font-sans">
            <Navbar />
            <main className="flex-grow container mx-auto px-4 py-8">
                {children}
            </main>
            {/* Footer Removed */}
        </div>
    );
};

export default MainLayout;
