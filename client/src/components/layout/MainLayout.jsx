import React from 'react';
import Navbar from '../common/Navbar';
<<<<<<< HEAD

const MainLayout = ({ children }) => {
    return (
        <div className="min-h-screen flex flex-col bg-base-100 font-sans">
=======
import Footer from '../common/Footer';

const MainLayout = ({ children }) => {
    return (
        <div className="flex flex-col min-h-screen bg-base-200">
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a
            <Navbar />
            <main className="flex-grow container mx-auto px-4 py-8">
                {children}
            </main>
<<<<<<< HEAD
            {/* Footer Removed */}
=======
            <Footer />
>>>>>>> 3f397c2ceb3456b9147ce3c1502b4e2286df905a
        </div>
    );
};

export default MainLayout;
