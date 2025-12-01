  import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaVoteYea, FaFilter, FaArrowLeft, FaPlus, FaPoll, FaCalendarAlt } from 'react-icons/fa';
import VendorPollCard from '../components/VendorPollCard';
import NotificationBell from '../components/NotificationBell';

const API_BASE = 'http://localhost:4000/api';

const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function VendorPolls() {
  const navigate = useNavigate();
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('active'); // 'active', 'closed', 'all'
  const [user, setUser] = useState(null);

  useEffect(() => {
    const token = getToken();
    const userData = localStorage.getItem('user') || sessionStorage.getItem('user');
    
    if (!token || !userData) {
      navigate('/login');
      return;
    }

    try {
      setUser(JSON.parse(userData));
    } catch (e) {
      navigate('/login');
      return;
    }

    fetchPolls();
  }, [filter]);

  const fetchPolls = async () => {
    setLoading(true);
    setError('');

    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/vendor-polls?status=${filter}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (response.ok) {
        const data = await response.json();
        setPolls(data);
      } else {
        const data = await response.json();
        setError(data.message || 'Failed to fetch polls');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVoteSubmitted = (updatedPoll) => {
    setPolls(polls.map(p => p._id === updatedPoll._id ? updatedPoll : p));
  };

  const canManagePolls = user?.role === 'event_office' || user?.role === 'admin';

  const getBackPath = () => {
    switch (user?.role) {
      case 'admin': return '/admin/dashboard';
      case 'event_office': return '/events-office/dashboard';
      case 'vendor': return '/vendor/dashboard';
      default: return '/dashboard';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate(getBackPath())}
              className="btn btn-ghost btn-circle"
            >
              <FaArrowLeft className="text-xl" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                <FaVoteYea className="text-purple-600" />
                Vendor Polls
              </h1>
              <p className="text-gray-600 mt-1">Vote for your favorite vendors to set up booths on campus</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <NotificationBell />
            {canManagePolls && (
              <button
                onClick={() => navigate('/events-office/vendor-polls/create')}
                className="btn btn-primary gap-2"
              >
                <FaPlus />
                Create Poll
              </button>
            )}
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="bg-white rounded-xl shadow-sm p-2 mb-8 inline-flex">
          <button
            onClick={() => setFilter('active')}
            className={`px-6 py-2 rounded-lg font-medium transition-all ${
              filter === 'active'
                ? 'bg-purple-600 text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Active Polls
          </button>
          <button
            onClick={() => setFilter('closed')}
            className={`px-6 py-2 rounded-lg font-medium transition-all ${
              filter === 'closed'
                ? 'bg-purple-600 text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Closed Polls
          </button>
          <button
            onClick={() => setFilter('all')}
            className={`px-6 py-2 rounded-lg font-medium transition-all ${
              filter === 'all'
                ? 'bg-purple-600 text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            All Polls
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="alert alert-error mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <span className="loading loading-spinner loading-lg text-purple-600"></span>
            <p className="mt-4 text-gray-500">Loading polls...</p>
          </div>
        ) : polls.length === 0 ? (
          /* Empty State */
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <div className="w-20 h-20 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <FaPoll className="text-4xl text-purple-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-800 mb-2">
              {filter === 'active' ? 'No Active Polls' : filter === 'closed' ? 'No Closed Polls' : 'No Polls Found'}
            </h3>
            <p className="text-gray-500 mb-6">
              {filter === 'active' 
                ? 'There are no active vendor polls at the moment. Check back later!'
                : 'No polls match your current filter.'}
            </p>
            {canManagePolls && filter === 'active' && (
              <button
                onClick={() => navigate('/events-office/vendor-polls/create')}
                className="btn btn-primary gap-2"
              >
                <FaPlus />
                Create First Poll
              </button>
            )}
          </div>
        ) : (
          /* Polls Grid */
          <div className="grid gap-6 md:grid-cols-2">
            {polls.map(poll => (
              <VendorPollCard
                key={poll._id}
                poll={poll}
                onVoteSubmitted={handleVoteSubmitted}
              />
            ))}
          </div>
        )}

        {/* Info Card */}
        {!loading && polls.length > 0 && (
          <div className="mt-8 bg-white/80 backdrop-blur rounded-xl p-6 border border-purple-100">
            <h4 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <FaCalendarAlt className="text-purple-500" />
              How Voting Works
            </h4>
            <ul className="text-sm text-gray-600 space-y-1 ml-6 list-disc">
              <li>You can vote for one vendor per poll</li>
              <li>Results are only visible after you cast your vote</li>
              <li>You can change your vote anytime before the poll ends</li>
              <li>Winning vendors may be invited to set up booths on campus</li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
