import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaPlus, FaTrash, FaTimes, FaChartBar, FaUsers, FaCalendarAlt, FaEye, FaPoll } from 'react-icons/fa';
import NotificationBell from '../components/NotificationBell';

const API_BASE = 'http://localhost:4000/api';

const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function VendorPollsManage() {
  const navigate = useNavigate();
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [actionLoading, setActionLoading] = useState(null);

  useEffect(() => {
    const token = getToken();
    const userData = localStorage.getItem('user') || sessionStorage.getItem('user');
    
    if (!token || !userData) {
      navigate('/login');
      return;
    }

    try {
      const user = JSON.parse(userData);
      if (user.role !== 'event_office' && user.role !== 'admin') {
        navigate('/dashboard');
        return;
      }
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
      const response = await fetch(`${API_BASE}/vendor-polls/manage?status=${filter}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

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

  const closePoll = async (pollId) => {
    if (!window.confirm('Are you sure you want to close this poll? Users will no longer be able to vote.')) {
      return;
    }

    setActionLoading(pollId);

    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/vendor-polls/${pollId}/close`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        fetchPolls();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to close poll');
      }
    } catch (err) {
      alert('Network error. Please try again.');
    } finally {
      setActionLoading(null);
    }
  };

  const deletePoll = async (pollId) => {
    if (!window.confirm('Are you sure you want to delete this poll? This action cannot be undone.')) {
      return;
    }

    setActionLoading(pollId);

    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/vendor-polls/${pollId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        fetchPolls();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to delete poll');
      }
    } catch (err) {
      alert('Network error. Please try again.');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusBadge = (poll) => {
    const now = new Date();
    const endDate = new Date(poll.endDate);

    if (poll.status === 'cancelled') {
      return <span className="badge badge-error">Cancelled</span>;
    }
    if (poll.status === 'closed' || endDate <= now) {
      return <span className="badge badge-warning">Closed</span>;
    }
    return <span className="badge badge-success">Active</span>;
  };

  const getWinner = (poll) => {
    if (!poll.options || poll.options.length === 0) return null;
    let maxVotes = 0;
    let winner = null;
    poll.options.forEach(opt => {
      if (opt.voteCount > maxVotes) {
        maxVotes = opt.voteCount;
        winner = opt;
      }
    });
    return winner && maxVotes > 0 ? winner : null;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-indigo-50 to-blue-50">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate('/events-office/dashboard')}
              className="btn btn-ghost btn-circle"
            >
              <FaArrowLeft className="text-xl" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                <FaPoll className="text-purple-600" />
                Manage Vendor Polls
              </h1>
              <p className="text-gray-600 mt-1">Create and manage polls for vendor booth selection</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <NotificationBell />
            <button
              onClick={() => navigate('/events-office/vendor-polls/create')}
              className="btn btn-primary gap-2"
            >
              <FaPlus />
              Create Poll
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="bg-white rounded-xl shadow-sm p-2 mb-8 inline-flex">
          {['all', 'active', 'closed', 'cancelled'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-6 py-2 rounded-lg font-medium transition-all capitalize ${
                filter === status
                  ? 'bg-purple-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="alert alert-error mb-6">
            <span>{error}</span>
          </div>
        )}

        {/* Loading */}
        {loading ? (
          <div className="flex justify-center py-20">
            <span className="loading loading-spinner loading-lg text-purple-600"></span>
          </div>
        ) : polls.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <FaPoll className="text-5xl text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-800 mb-2">No Polls Found</h3>
            <p className="text-gray-500 mb-6">Create your first vendor poll to get started.</p>
            <button
              onClick={() => navigate('/events-office/vendor-polls/create')}
              className="btn btn-primary gap-2"
            >
              <FaPlus />
              Create Poll
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="table w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left">Poll</th>
                    <th className="text-center">Status</th>
                    <th className="text-center">Options</th>
                    <th className="text-center">Votes</th>
                    <th className="text-center">Leader</th>
                    <th className="text-center">End Date</th>
                    <th className="text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {polls.map(poll => {
                    const winner = getWinner(poll);
                    const isActive = poll.status === 'active' && new Date(poll.endDate) > new Date();

                    return (
                      <tr key={poll._id} className="hover:bg-gray-50">
                        <td>
                          <div className="max-w-xs">
                            <div className="font-semibold text-gray-800 truncate">{poll.title}</div>
                            {poll.description && (
                              <div className="text-sm text-gray-500 truncate">{poll.description}</div>
                            )}
                          </div>
                        </td>
                        <td className="text-center">
                          {getStatusBadge(poll)}
                        </td>
                        <td className="text-center">
                          <span className="font-medium">{poll.options?.length || 0}</span>
                        </td>
                        <td className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            <FaUsers className="text-purple-500" />
                            <span className="font-medium">{poll.totalVotes || 0}</span>
                          </div>
                        </td>
                        <td className="text-center">
                          {winner ? (
                            <div className="flex flex-col items-center">
                              <span className="font-medium text-green-700">{winner.vendorName}</span>
                              <span className="text-xs text-gray-500">{winner.percentage}%</span>
                            </div>
                          ) : (
                            <span className="text-gray-400">No votes</span>
                          )}
                        </td>
                        <td className="text-center text-sm">
                          <div className="flex flex-col items-center">
                            <span>{new Date(poll.endDate).toLocaleDateString()}</span>
                            <span className="text-xs text-gray-500">
                              {new Date(poll.endDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </td>
                        <td className="text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => navigate(`/vendor-polls`)}
                              className="btn btn-ghost btn-sm btn-circle"
                              title="View Poll"
                            >
                              <FaEye />
                            </button>
                            {isActive && (
                              <button
                                onClick={() => closePoll(poll._id)}
                                disabled={actionLoading === poll._id}
                                className="btn btn-warning btn-sm btn-circle"
                                title="Close Poll"
                              >
                                {actionLoading === poll._id ? (
                                  <span className="loading loading-spinner loading-xs"></span>
                                ) : (
                                  <FaTimes />
                                )}
                              </button>
                            )}
                            <button
                              onClick={() => deletePoll(poll._id)}
                              disabled={actionLoading === poll._id}
                              className="btn btn-error btn-sm btn-circle"
                              title="Delete Poll"
                            >
                              {actionLoading === poll._id ? (
                                <span className="loading loading-spinner loading-xs"></span>
                              ) : (
                                <FaTrash />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Stats Summary */}
        {!loading && polls.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-8">
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                  <FaPoll className="text-2xl text-purple-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-gray-800">{polls.length}</div>
                  <div className="text-sm text-gray-500">Total Polls</div>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                  <FaChartBar className="text-2xl text-green-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-gray-800">
                    {polls.filter(p => p.status === 'active' && new Date(p.endDate) > new Date()).length}
                  </div>
                  <div className="text-sm text-gray-500">Active Polls</div>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                  <FaUsers className="text-2xl text-blue-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-gray-800">
                    {polls.reduce((sum, p) => sum + (p.totalVotes || 0), 0)}
                  </div>
                  <div className="text-sm text-gray-500">Total Votes</div>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
                  <FaCalendarAlt className="text-2xl text-yellow-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-gray-800">
                    {polls.filter(p => p.status === 'closed').length}
                  </div>
                  <div className="text-sm text-gray-500">Closed Polls</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
