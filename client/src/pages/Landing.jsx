import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaCalendarAlt, FaUsers, FaTicketAlt, FaArrowRight } from 'react-icons/fa';

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-20">
        <div className="text-center max-w-4xl mx-auto space-y-8">
          <h1 className="text-6xl md:text-7xl font-bold text-gray-900 mb-6">
            Welcome to <span className="text-primary">Event Loop</span>
          </h1>
          <p className="text-xl md:text-2xl text-gray-600 mb-12">
            Your gateway to discovering, creating, and participating in campus events at GUC
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <button
              onClick={() => navigate('/register')}
              className="btn bg-primary hover:bg-primary-dark text-white border-primary hover:border-primary-dark px-8 py-4 text-lg group"
            >
              Get Started
              <FaArrowRight className="ml-2 group-hover:translate-x-1 transition-transform" />
            </button>
            <button
              onClick={() => navigate('/login')}
              className="btn btn-outline border-2 border-primary text-primary hover:bg-primary hover:text-white px-8 py-4 text-lg"
            >
              Sign In
            </button>
          </div>
        </div>

        {/* Features Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-24 max-w-6xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center transform hover:scale-105 transition-all duration-300">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FaCalendarAlt className="text-3xl text-primary" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">Discover Events</h3>
            <p className="text-gray-600">
              Browse workshops, conferences, trips, and bazaars happening on campus
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-8 text-center transform hover:scale-105 transition-all duration-300">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FaTicketAlt className="text-3xl text-primary" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">Easy Registration</h3>
            <p className="text-gray-600">
              Register for events seamlessly with integrated payment and confirmation
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-lg p-8 text-center transform hover:scale-105 transition-all duration-300">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FaUsers className="text-3xl text-primary" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">Connect & Engage</h3>
            <p className="text-gray-600">
              Rate events, leave comments, and stay connected with the campus community
            </p>
          </div>
        </div>

        {/* CTA Section */}
        <div className="mt-24 bg-white rounded-3xl shadow-xl p-12 text-center max-w-4xl mx-auto">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Ready to Join?
          </h2>
          <p className="text-xl text-gray-600 mb-8">
            Whether you're a student, faculty member, or vendor, Event Loop has something for everyone
          </p>
          <button
            onClick={() => navigate('/register')}
            className="btn bg-primary hover:bg-primary-dark text-white border-primary hover:border-primary-dark px-10 py-4 text-lg"
          >
            Create Your Account
          </button>
        </div>
      </div>
    </div>
  );
}