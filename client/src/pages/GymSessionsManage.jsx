import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaDumbbell, FaPlus, FaEdit, FaTrash, FaClock, FaUsers, FaCalendarAlt } from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

const getToken = () => localStorage.getItem('token') || sessionStorage.getItem('token');

export default function GymSessionsManage() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  
  // Form state for create
  const [newSession, setNewSession] = useState({
    name: '',
    type: '',
    date: '',
    startTime: '',
    durationMinutes: 60,
    maxParticipants: 20
  });

  // Form state for edit (only editable fields)
  const [editForm, setEditForm] = useState({
    date: '',
    startTime: '',
    durationMinutes: 60
  });

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    setLoading(true);
    setError('');
    const token = getToken();
    
    try {
      const now = new Date();
      const response = await fetch(`${API_BASE}/sessions?month=${now.getMonth() + 1}&year=${now.getFullYear()}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });

      if (!response.ok) throw new Error('Failed to fetch sessions');
      const data = await response.json();
      setSessions(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSession = async (e) => {
    e.preventDefault();
    const token = getToken();
    
    try {
      const response = await fetch(`${API_BASE}/sessions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newSession)
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to create session');

      alert('✓ Gym session created successfully!');
      setShowCreateModal(false);
      setNewSession({
        name: '',
        type: '',
        date: '',
        startTime: '',
        durationMinutes: 60,
        maxParticipants: 20
      });
      fetchSessions();
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  const handleEditSession = async (e) => {
    e.preventDefault();
    const token = getToken();
    
    try {
      const response = await fetch(`${API_BASE}/sessions/${editingSession._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editForm)
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to update session');

      alert('✓ Gym session updated successfully!');
      setShowEditModal(false);
      setEditingSession(null);
      fetchSessions();
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  const handleDeleteSession = async (sessionId, sessionName) => {
    if (!window.confirm(`Are you sure you want to delete "${sessionName}"?`)) return;

    const token = getToken();
    
    try {
      const response = await fetch(`${API_BASE}/sessions/${sessionId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to delete session');

      alert('✓ Session deleted successfully!');
      fetchSessions();
    } catch (err) {
      alert(`Error: ${err.message}`);
    }
  };

  const openEditModal = (session) => {
    setEditingSession(session);
    setEditForm({
      date: new Date(session.date).toISOString().split('T')[0],
      startTime: session.startTime,
      durationMinutes: session.durationMinutes
    });
    setShowEditModal(true);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', { 
      weekday: 'short', 
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 via-green-50 to-emerald-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-green-600"></div>
          <p className="mt-4 text-gray-600">Loading gym sessions...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-green-50 to-emerald-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button 
            onClick={() => navigate('/events-office/dashboard')} 
            className="btn btn-ghost mb-4"
          >
            ← Back to Dashboard
          </button>
          
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-5xl font-bold text-gray-900 mb-2 flex items-center gap-3">
                <FaDumbbell className="text-red-600" />
                Manage Gym Sessions
              </h1>
              <p className="text-xl text-gray-600">Create, edit, and delete gym classes</p>
            </div>
            
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn bg-gradient-to-r from-green-500 to-green-600 text-white border-none hover:from-green-600 hover:to-green-700 h-14 px-8 text-lg"
            >
              <FaPlus className="mr-2" />
              Create New Session
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="alert alert-error shadow-lg mb-6">
            <span>{error}</span>
          </div>
        )}

        {/* Sessions List */}
        {sessions.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
            <FaDumbbell className="text-6xl text-gray-300 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-gray-700 mb-2">No gym sessions found</h3>
            <p className="text-gray-500 mb-4">Create your first gym session to get started!</p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn btn-primary"
            >
              <FaPlus className="mr-2" />
              Create Session
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sessions.map((session) => (
              <div 
                key={session._id} 
                className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border-2 border-green-100"
              >
                {/* Card Header */}
                <div className="bg-gradient-to-r from-green-500 to-emerald-500 p-6 text-white">
                  <h3 className="text-2xl font-bold mb-1">{session.name}</h3>
                  <p className="text-green-100">{session.type}</p>
                </div>

                {/* Card Body */}
                <div className="p-6">
                  <div className="space-y-3 mb-6">
                    <div className="flex items-center gap-3 text-gray-700">
                      <FaCalendarAlt className="text-green-600" />
                      <span className="font-medium">{formatDate(session.date)}</span>
                    </div>
                    
                    <div className="flex items-center gap-3 text-gray-700">
                      <FaClock className="text-green-600" />
                      <span className="font-medium">
                        {session.startTime} - {session.endTime} ({session.durationMinutes} min)
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-3 text-gray-700">
                      <FaUsers className="text-green-600" />
                      <span className="font-medium">
                        {session.bookings?.length || 0} / {session.maxParticipants} participants
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => openEditModal(session)}
                      className="btn btn-outline border-2 border-blue-500 text-blue-600 hover:bg-blue-500 hover:text-white flex-1"
                    >
                      <FaEdit className="mr-2" />
                      Edit
                    </button>
                    
                    <button
                      onClick={() => handleDeleteSession(session._id, session.name)}
                      className="btn btn-outline border-2 border-red-500 text-red-600 hover:bg-red-500 hover:text-white flex-1"
                      disabled={session.bookings?.length > 0}
                      title={session.bookings?.length > 0 ? 'Cannot delete: has bookings' : 'Delete session'}
                    >
                      <FaTrash className="mr-2" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="bg-gradient-to-r from-green-500 to-emerald-500 p-6 text-white">
                <h2 className="text-3xl font-bold">Create New Gym Session</h2>
              </div>
              
              <form onSubmit={handleCreateSession} className="p-6 space-y-4">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Session Name</span>
                  </label>
                  <input
                    type="text"
                    className="input input-bordered h-14"
                    value={newSession.name}
                    onChange={(e) => setNewSession({...newSession, name: e.target.value})}
                    placeholder="e.g., Yoga, Zumba, Pilates"
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Type</span>
                  </label>
                  <input
                    type="text"
                    className="input input-bordered h-14"
                    value={newSession.type}
                    onChange={(e) => setNewSession({...newSession, type: e.target.value})}
                    placeholder="e.g., Cardio, Strength, Mind-Body"
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Date</span>
                  </label>
                  <input
                    type="date"
                    className="input input-bordered h-14"
                    value={newSession.date}
                    onChange={(e) => setNewSession({...newSession, date: e.target.value})}
                    min={new Date().toISOString().split('T')[0]}
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Start Time</span>
                  </label>
                  <input
                    type="time"
                    className="input input-bordered h-14"
                    value={newSession.startTime}
                    onChange={(e) => setNewSession({...newSession, startTime: e.target.value})}
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Duration (minutes)</span>
                  </label>
                  <input
                    type="number"
                    className="input input-bordered h-14"
                    value={newSession.durationMinutes}
                    onChange={(e) => setNewSession({...newSession, durationMinutes: parseInt(e.target.value)})}
                    min="15"
                    step="15"
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Max Participants</span>
                  </label>
                  <input
                    type="number"
                    className="input input-bordered h-14"
                    value={newSession.maxParticipants}
                    onChange={(e) => setNewSession({...newSession, maxParticipants: parseInt(e.target.value)})}
                    min="1"
                    required
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="btn btn-outline flex-1 h-12"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn bg-gradient-to-r from-green-500 to-emerald-500 text-white border-none hover:from-green-600 hover:to-emerald-600 flex-1 h-12"
                  >
                    Create Session
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Modal */}
        {showEditModal && editingSession && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 text-white">
                <h2 className="text-3xl font-bold">Edit Gym Session</h2>
                <p className="text-blue-100 mt-1">{editingSession.name} - {editingSession.type}</p>
              </div>
              
              <form onSubmit={handleEditSession} className="p-6 space-y-4">
                <div className="alert alert-info">
                  <span>You can only edit the date, time, and duration of the session.</span>
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Date</span>
                  </label>
                  <input
                    type="date"
                    className="input input-bordered h-14"
                    value={editForm.date}
                    onChange={(e) => setEditForm({...editForm, date: e.target.value})}
                    min={new Date().toISOString().split('T')[0]}
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Start Time</span>
                  </label>
                  <input
                    type="time"
                    className="input input-bordered h-14"
                    value={editForm.startTime}
                    onChange={(e) => setEditForm({...editForm, startTime: e.target.value})}
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold">Duration (minutes)</span>
                  </label>
                  <input
                    type="number"
                    className="input input-bordered h-14"
                    value={editForm.durationMinutes}
                    onChange={(e) => setEditForm({...editForm, durationMinutes: parseInt(e.target.value)})}
                    min="15"
                    step="15"
                    required
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditModal(false);
                      setEditingSession(null);
                    }}
                    className="btn btn-outline flex-1 h-12"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn bg-gradient-to-r from-blue-500 to-blue-600 text-white border-none hover:from-blue-600 hover:to-blue-700 flex-1 h-12"
                  >
                    Update Session
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
