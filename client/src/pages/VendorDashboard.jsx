import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaCalendarAlt, FaMapMarkerAlt, FaClock, FaStore } from 'react-icons/fa';
import { getJson } from '../utils/api';

const API_BASE = 'http://localhost:4000/api';

export default function VendorDashboard() {
  const navigate = useNavigate();
  const [bazaars, setBazaars] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadUpcomingBazaars();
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-indigo-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <FaStore className="text-4xl text-purple-600" />
            <h1 className="text-4xl font-bold text-gray-900">Vendor Dashboard</h1>
          </div>
          <p className="text-gray-600 text-lg">View and manage your participation in upcoming bazaars</p>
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
        <div className="bg-white rounded-2xl shadow-xl p-8">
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
                  className="card bg-gradient-to-br from-white to-purple-50 shadow-lg hover:shadow-2xl transition-all duration-300 border border-purple-100"
                >
                  <div className="card-body">
                    <h3 className="card-title text-xl text-gray-800 mb-3">
                      {bazaar.name}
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
                        className="btn btn-primary btn-sm"
                        onClick={() => navigate(`/events/${bazaar._id}`)}
                      >
                        View Details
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