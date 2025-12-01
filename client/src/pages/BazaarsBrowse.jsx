import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaStore, FaMapMarkerAlt, FaCalendarAlt, FaClock, 
  FaCheckCircle, FaTimesCircle, FaExclamationCircle, 
  FaArrowRight, FaInbox 
} from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

export default function BazaarsBrowse() {
  const navigate = useNavigate();
  const [bazaars, setBazaars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [myApplications, setMyApplications] = useState({});

  useEffect(() => {
    fetchBazaars();
    fetchMyApplications();
  }, []);

  const fetchBazaars = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      const response = await fetch(`${API_BASE}/events?type=bazaar&upcoming=true`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (!response.ok) {
        throw new Error('Failed to fetch bazaars');
      }

      const data = await response.json();
      setBazaars(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyApplications = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`${API_BASE}/bazaars/applications/my`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        // Create a map of bazaarId -> application
        const appMap = {};
        [...data.pending, ...data.approved, ...data.rejected].forEach(app => {
          if (app.bazaarId && app.bazaarId._id) {
            appMap[app.bazaarId._id] = app;
          }
        });
        setMyApplications(appMap);
      }
    } catch (err) {
      console.error('Failed to fetch applications:', err);
    }
  };

  const handleApply = (bazaarId) => {
    navigate(`/vendor/bazaar/${bazaarId}/apply`);
  };

  const getApplicationStatus = (bazaarId) => {
    const app = myApplications[bazaarId];
    if (!app) return null;

    const styles = {
      pending: { bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-200', icon: FaClock },
      approved: { bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-200', icon: FaCheckCircle },
      rejected: { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200', icon: FaTimesCircle }
    };

    const style = styles[app.status] || styles.pending;
    const Icon = style.icon;

    return (
      <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${style.bg} ${style.text} ${style.border}`}>
        <Icon /> {app.status}
      </div>
    );
  };

  const canApply = (bazaar) => {
    const app = myApplications[bazaar._id];
    if (app) return false; // Already applied

    const now = new Date();
    if (bazaar.startAt && new Date(bazaar.startAt) <= now) return false; // Already started
    if (bazaar.registrationDeadline && new Date(bazaar.registrationDeadline) <= now) return false; // Deadline passed

    return true;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex flex-col relative overflow-hidden">
      
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-green-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
        <div className="absolute bottom-40 right-20 w-96 h-96 bg-teal-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-7xl relative z-10">
        
        {/* Header */}
        <div className="mb-10 animate-fadeIn text-center md:text-left">
          <div className="inline-flex items-center justify-center p-3 bg-white rounded-2xl shadow-md mb-4 text-green-600">
            <FaStore size={32} />
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-2 bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary-dark pb-2">
            Explore Bazaars
          </h1>
          <p className="text-lg text-gray-600 font-medium">
            Browse and apply to upcoming bazaars on campus
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl mb-8 animate-shake shadow-sm flex items-center gap-3">
            <FaExclamationCircle className="text-red-500 text-xl" />
            <span className="text-red-700 font-bold">{error}</span>
          </div>
        )}

        {bazaars.length === 0 ? (
          <div className="bg-white/60 backdrop-blur rounded-3xl shadow-xl p-16 text-center border border-white/40 animate-slideInUp">
            <FaInbox className="mx-auto text-6xl text-gray-300 mb-4" />
            <h3 className="text-2xl font-bold text-gray-700 mb-2">No Bazaars Available</h3>
            <p className="text-gray-500">There are no upcoming bazaars open for applications at the moment.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 animate-slideInUp">
            {bazaars.map((bazaar) => (
              <div 
                key={bazaar._id} 
                className="group bg-white rounded-2xl shadow-lg hover:shadow-2xl hover:shadow-green-500/10 transform hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col h-full border border-gray-100"
              >
                {/* Top Green Strip */}
                <div className="h-2 bg-gradient-to-r from-green-400 to-emerald-500" />

                <div className="p-6 flex-1 flex flex-col">
                  {/* Header */}
                  <div className="flex justify-between items-start mb-4">
                    <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-green-100 text-green-800 border border-green-200">
                      Bazaar
                    </span>
                    {getApplicationStatus(bazaar._id)}
                  </div>

                  {/* Title & Desc */}
                  <h2 className="text-2xl font-bold text-gray-900 mb-3 group-hover:text-green-600 transition-colors">
                    {bazaar.title}
                  </h2>
                  
                  {bazaar.description && (
                    <p className="text-gray-600 text-sm mb-6 line-clamp-3 leading-relaxed">
                      {bazaar.description}
                    </p>
                  )}

                  {/* Info Rows */}
                  <div className="space-y-3 text-sm text-gray-500 mt-auto mb-6">
                    {bazaar.location && (
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400">
                          <FaMapMarkerAlt />
                        </div>
                        <span className="font-semibold text-gray-700">{bazaar.location}</span>
                      </div>
                    )}

                    {bazaar.startAt && (
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400">
                          <FaCalendarAlt />
                        </div>
                        <span className="font-semibold text-gray-700">{new Date(bazaar.startAt).toLocaleDateString()}</span>
                      </div>
                    )}

                    {bazaar.registrationDeadline && (
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-green-50 flex items-center justify-center text-green-600">
                          <FaClock />
                        </div>
                        <div>
                          <p className="text-xs text-green-600 font-bold uppercase">Deadline</p>
                          <span className="font-semibold text-gray-700">{new Date(bazaar.registrationDeadline).toLocaleDateString()}</span>
                        </div>
                      </div>
                    )}

                    {bazaar.vendors && bazaar.vendors.length > 0 && (
                      <div className="pt-2 border-t border-gray-100 mt-2">
                        <p className="text-xs text-gray-400">
                          <strong className="text-gray-700">{bazaar.vendors.length}</strong> vendor(s) registered
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Actions - Now with centered content */}
                  <div className="mt-auto pt-4">
                    {canApply(bazaar) ? (
                      <button 
                        className="btn w-full bg-gradient-to-r from-green-500 to-emerald-600 text-white border-none rounded-xl shadow-lg hover:shadow-green-500/30 hover:-translate-y-0.5 transition-all font-bold text-lg flex items-center justify-center gap-2"
                        onClick={() => handleApply(bazaar._id)}
                      >
                        Apply Now <FaArrowRight size={14} />
                      </button>
                    ) : myApplications[bazaar._id] ? (
                      <button 
                        className="btn w-full btn-ghost bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-xl font-bold border border-gray-200 flex items-center justify-center gap-2"
                        onClick={() => navigate('/vendor/applications')}
                      >
                        View My Application
                      </button>
                    ) : (
                      <button className="btn w-full btn-disabled bg-gray-100 text-gray-400 rounded-xl border-0 flex items-center justify-center">
                        Applications Closed
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}