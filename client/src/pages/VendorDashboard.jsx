import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaCalendarAlt, FaMapMarkerAlt, FaClock, FaStore, FaSignOutAlt } from 'react-icons/fa';
import { getJson } from '../utils/api';

const API_BASE = 'http://localhost:4000/api';

export default function VendorDashboard() {
  const navigate = useNavigate();
  const [bazaars, setBazaars] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [pendingPayments, setPendingPayments] = useState([]);
  const [approvedLoyaltyProgram, setApprovedLoyaltyProgram] = useState(null);

  useEffect(() => {
    loadUpcomingBazaars();
    checkPendingPayments();
    loadLoyaltyProgramStatus();
  }, []);

  const loadUpcomingBazaars = async () => {
    console.log('[VendorDashboard] Starting to load bazaars...');
    setIsLoading(true);
    setError('');
    
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    console.log('[VendorDashboard] Token:', token ? 'Found' : 'Not found');
    
    if (!token) {
      console.log('[VendorDashboard] No token, redirecting to login');
      navigate('/login');
      return;
    }

    try {
      const url = `${API_BASE}/events/bazaars/upcoming`;
      console.log('[VendorDashboard] Fetching from:', url);
      
      const result = await getJson(url, token);
      console.log('[VendorDashboard] API Response:', result);
      
      if (result.status === 200) {
        console.log('[VendorDashboard] Success! Bazaars:', result.body.bazaars);
        setBazaars(result.body.bazaars || []);
      } else if (result.status === 401 || result.status === 403) {
        console.log('[VendorDashboard] Unauthorized, redirecting...');
        // Clear invalid token
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');
        setError('You do not have vendor access. Please log in with a vendor account.');
        setTimeout(() => navigate('/login'), 3000);
      } else {
        // Don't show error for empty results, just show empty state
        console.log('[VendorDashboard] Other status:', result.status, result.body);
        setBazaars([]);
      }
    } catch (err) {
      console.error('[VendorDashboard] Error loading bazaars:', err);
      // Don't show error to user, just show empty state
      setBazaars([]);
    } finally {
      console.log('[VendorDashboard] Finished loading');
      setIsLoading(false);
    }
  };

  const checkPendingPayments = async () => {
    const token = getToken();
    if (!token) return;

    try {
      const [bazaarRes, platformRes] = await Promise.all([
        fetch(`${API_BASE}/bazaars/applications/my`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${API_BASE}/platform-booth/applications/my`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (bazaarRes.ok && platformRes.ok) {
        const bazaarData = await bazaarRes.json();
        const platformData = await platformRes.json();

        const allApplications = [
          ...(bazaarData.approved || []).map(app => ({ ...app, type: 'bazaar' })),
          ...(platformData.approved || []).map(app => ({ ...app, type: 'platform' }))
        ];

        // ONLY show applications with unpaid status AND deadline set
        const unpaid = allApplications.filter(
          app => app.status === 'approved' && 
                 app.paymentStatus !== 'paid' && 
                 app.paymentDeadline // Must have deadline
        );

        setPendingPayments(unpaid);
      }
    } catch (err) {
      console.error('Error checking payments:', err);
    }
  };

  const loadLoyaltyProgramStatus = async () => {
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const url = `${API_BASE}/loyalty-program/status`;
      
      const result = await getJson(url, token);
      console.log('[VendorDashboard] Loyalty Program Status:', result);
      
      if (result.status === 200) {
        setApprovedLoyaltyProgram(result.body.approved);
      } else {
        setApprovedLoyaltyProgram(null);
      }
    } catch (err) {
      console.error('Load loyalty program status error:', err);
      setApprovedLoyaltyProgram(null);
    }
  };

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      if (token) {
        await fetch(`${API_BASE}/auth/logout`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` }
        });
      }
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      navigate('/login');
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      weekday: 'short', 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <div className="fixed inset-0 bg-purple-50 overflow-auto">
      <div className="container mx-auto px-6 py-8 max-w-7xl min-h-screen">
        {/* Header */}
        <div className="mb-8 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <FaStore className="text-4xl text-purple-600" />
            <div>
              <h1 className="text-4xl font-bold text-gray-900">Vendor Dashboard</h1>
              <p className="text-gray-600 text-lg">View and manage your participation in upcoming bazaars</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="btn btn-error gap-2 h-12 min-h-12 px-6"
          >
            <FaSignOutAlt />
            Logout
          </button>
        </div>

        {/* FLASHING PAYMENT ALERT - Enhanced */}
        {pendingPayments.length > 0 && (
          <div className="mb-8">
            <div className="bg-gradient-to-r from-red-600 via-red-500 to-orange-500 rounded-2xl shadow-2xl p-8 text-white relative overflow-hidden animate-pulse">
              <div className="absolute top-0 right-0 w-96 h-96 bg-white opacity-10 rounded-full -mr-48 -mt-48 animate-ping"></div>
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-white opacity-10 rounded-full -ml-32 -mb-32"></div>
              
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className="bg-white bg-opacity-20 p-4 rounded-full animate-bounce">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                    </div>
                    <div>
                      <h2 className="text-4xl font-extrabold mb-2">⚠️ URGENT: Payment Required!</h2>
                      <p className="text-2xl text-red-100 font-semibold">
                        You have {pendingPayments.length} unpaid {pendingPayments.length === 1 ? 'application' : 'applications'}
                      </p>
                      <p className="text-lg text-red-100 mt-1">
                        Total Amount Due: {pendingPayments.reduce((sum, app) => sum + (app.paymentAmount || 0), 0)} EGP
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => navigate('/vendor/payments')}
                    className="btn btn-warning btn-lg gap-3 shadow-2xl hover:shadow-3xl transform hover:scale-110 transition-all duration-300 animate-pulse border-4 border-white"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
                      <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd" />
                    </svg>
                    PAY NOW
                  </button>
                </div>

                {/* Payment Details Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
                  {pendingPayments.map((app, idx) => {
                    const timeLeft = app.paymentDeadline ? 
                      Math.ceil((new Date(app.paymentDeadline) - new Date()) / (1000 * 60 * 60 * 24)) : 0;
                    const isUrgent = timeLeft <= 1;
                    
                    return (
                      <div key={idx} className={`bg-white bg-opacity-25 backdrop-blur-sm rounded-xl p-4 border-2 ${isUrgent ? 'border-yellow-300 animate-pulse' : 'border-white border-opacity-30'}`}>
                        <div className="flex items-start justify-between mb-2">
                          <h4 className="font-bold text-lg text-white">
                            {app.type === 'bazaar' ? (app.bazaarId?.title || 'Bazaar Event') : 'Platform Booth'}
                          </h4>
                          {isUrgent && (
                            <span className="badge badge-error badge-lg animate-bounce">URGENT!</span>
                          )}
                        </div>
                        <div className="space-y-1">
                          <p className="text-red-100 font-semibold text-xl">
                            💰 {app.paymentAmount} EGP
                          </p>
                          <p className="text-red-100 text-sm">
                            📅 Deadline: {new Date(app.paymentDeadline).toLocaleDateString()}
                          </p>
                          <p className={`font-bold text-lg ${isUrgent ? 'text-yellow-300 animate-pulse' : 'text-white'}`}>
                            ⏰ {timeLeft > 0 ? `${timeLeft} day${timeLeft > 1 ? 's' : ''} left` : 'OVERDUE'}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Warning Message */}
                <div className="bg-white bg-opacity-20 backdrop-blur-sm rounded-lg p-4 border-2 border-white border-opacity-30">
                  <p className="text-white font-semibold text-center text-lg">
                    ⚠️ Failure to pay before the deadline will result in automatic rejection of your application!
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <button
            onClick={() => navigate('/vendor/profile')}
            className="btn btn-md h-14 text-base bg-green-600 text-white border-none shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-200 flex items-center justify-center gap-2"
            style={{
              backgroundImage: 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundImage = 'linear-gradient(135deg, #059669 0%, #047857 100%)'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundImage = 'linear-gradient(135deg, #10b981 0%, #059669 100%)'}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <span>My Profile & Documents</span>
          </button>
          <button
            onClick={() => navigate('/vendor/applications')}
            className="btn btn-md h-14 text-base bg-purple-600 text-white border-none shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-200 flex items-center justify-center gap-2"
            style={{
              backgroundImage: 'linear-gradient(135deg, #9333ea 0%, #7e22ce 100%)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundImage = 'linear-gradient(135deg, #7e22ce 0%, #6b21a8 100%)'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundImage = 'linear-gradient(135deg, #9333ea 0%, #7e22ce 100%)'}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span>My Applications</span>
          </button>
          <button
            onClick={() => navigate('/vendor/platform/apply')}
            className="btn btn-md h-14 text-base bg-indigo-600 text-white border-none shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-200 flex items-center justify-center gap-2"
            style={{
              backgroundImage: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundImage = 'linear-gradient(135deg, #4f46e5 0%, #4338ca 100%)'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundImage = 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)'}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <span>Apply for Platform Booth</span>
          </button>
          <button
            onClick={() => navigate(approvedLoyaltyProgram ? '/vendor/loyalty/status' : '/vendor/loyalty/apply')}
            className="btn btn-md h-14 text-base bg-amber-600 text-white border-none shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-200 flex items-center justify-center gap-2"
            style={{
              backgroundImage: approvedLoyaltyProgram 
                ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' 
                : 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundImage = approvedLoyaltyProgram 
              ? 'linear-gradient(135deg, #059669 0%, #047857 100%)' 
              : 'linear-gradient(135deg, #d97706 0%, #b45309 100%)'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundImage = approvedLoyaltyProgram 
              ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' 
              : 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
            </svg>
            <span>{approvedLoyaltyProgram ? 'Loyalty Program Status ✓' : 'Apply for Loyalty Program'}</span>
          </button>
          <button
            onClick={() => navigate('/events/browse')}
            className="btn btn-md h-14 text-base bg-blue-600 text-white border-none shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-200 flex items-center justify-center gap-2"
            style={{
              backgroundImage: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.backgroundImage = 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)'}
            onMouseLeave={(e) => e.currentTarget.style.backgroundImage = 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)'}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span>Browse All Events</span>
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="alert alert-error shadow-lg mb-6">
            <div>
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current flex-shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Upcoming Bazaars Section */}
        <div className="rounded-2xl p-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
              <FaCalendarAlt className="text-purple-600" />
              Upcoming Bazaars
            </h2>
            <div className="badge badge-lg badge-primary">
              {bazaars.length} {bazaars.length === 1 ? 'Bazaar' : 'Bazaars'}
            </div>
          </div>

          {isLoading ? (
            <div className="flex justify-center items-center py-20">
              <span className="loading loading-spinner loading-lg text-primary"></span>
            </div>
          ) : bazaars.length === 0 ? (
            <div className="text-center py-20">
              <FaStore className="text-6xl text-gray-300 mx-auto mb-4" />
              <p className="text-xl text-gray-500 mb-2">No upcoming bazaars</p>
              <p className="text-gray-400">Check back later for new bazaar opportunities</p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {bazaars.map((bazaar) => (
                <div 
                  key={bazaar._id} 
                  className="card bg-white shadow-lg hover:shadow-2xl transition-all duration-300 border border-purple-200"
                >
                  <div className="card-body p-6">
                    <h3 className="card-title text-xl text-gray-800 mb-3">
                      {bazaar.title}
                    </h3>
                    
                    {bazaar.description && (
                      <p className="text-gray-600 text-sm mb-4 line-clamp-2">
                        {bazaar.description}
                      </p>
                    )}

                    <div className="space-y-2 mb-4">
                      <div className="flex items-center gap-2 text-gray-700">
                        <FaCalendarAlt className="text-purple-600" />
                        <span className="text-sm">{formatDate(bazaar.startAt)}</span>
                      </div>
                      
                      <div className="flex items-center gap-2 text-gray-700">
                        <FaClock className="text-purple-600" />
                        <span className="text-sm">
                          {formatTime(bazaar.startAt)} - {formatTime(bazaar.endAt)}
                        </span>
                      </div>
                      
                      {bazaar.location && (
                        <div className="flex items-center gap-2 text-gray-700">
                          <FaMapMarkerAlt className="text-purple-600" />
                          <span className="text-sm">{bazaar.location}</span>
                        </div>
                      )}
                    </div>

                    <div className="card-actions justify-end mt-4">
                      <button 
                        className="btn btn-outline btn-md h-12 min-h-12 px-6 border-purple-600 text-purple-600 hover:bg-purple-600 hover:text-white hover:border-purple-600 transition-all duration-200"
                        onClick={() => navigate(`/events/${bazaar._id}`)}
                      >
                        View Details
                      </button>
                      <button 
                        className="btn btn-md h-12 min-h-12 px-6 text-white border-none shadow-md hover:shadow-lg hover:scale-105 transition-all duration-200"
                        style={{
                          backgroundImage: 'linear-gradient(135deg, #9333ea 0%, #7e22ce 100%)'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundImage = 'linear-gradient(135deg, #7e22ce 0%, #6b21a8 100%)'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundImage = 'linear-gradient(135deg, #9333ea 0%, #7e22ce 100%)'}
                        onClick={() => navigate(`/vendor/bazaar/${bazaar._id}/apply`)}
                      >
                        Apply Now
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}