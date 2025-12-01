import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaDumbbell, FaPlus, FaEdit, FaTrash, FaClock, 
  FaUsers, FaCalendarAlt, FaArrowLeft, FaRunning, 
  FaClipboardList, FaCheck, FaTimes 
} from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

const getToken = () => localStorage.getItem('token') || sessionStorage.getItem('token');

// --- HELPER COMPONENT (Outside main function to avoid focus loss) ---
const InputField = ({ label, icon: Icon, type = "text", value, onChange, placeholder, required = false, min, step, disabled = false }) => (
  <div className="form-control group">
    <label className="label">
      <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">
        {label} {required && <span className="text-red-500">*</span>}
      </span>
    </label>
    <div className="relative">
      <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-green-600 transition-colors z-10">
        <Icon size={18} />
      </div>
      <input
        type={type}
        placeholder={placeholder}
        className={`input input-bordered w-full pl-12 pr-4 py-7 text-base rounded-xl border-2 border-gray-200 focus:border-green-500 focus:ring-4 focus:ring-green-500/10 transition-all duration-300 hover:border-gray-300 ${disabled ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-white'}`}
        value={value}
        onChange={onChange}
        required={required}
        min={min}
        step={step}
        disabled={disabled}
      />
    </div>
  </div>
);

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-green-50 to-emerald-50 flex flex-col relative overflow-hidden">
      
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-green-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
        <div className="absolute bottom-40 right-20 w-96 h-96 bg-emerald-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-7xl relative z-10">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4 animate-fadeIn">
          <div>
            <div className="flex items-center gap-3 mb-2">
               <div className="p-2 bg-green-100 rounded-xl text-green-600">
                  <FaDumbbell size={24} />
               </div>
               <h1 className="text-4xl md:text-5xl font-black text-gray-900 bg-clip-text text-transparent bg-gradient-to-r from-green-600 to-emerald-600 pb-2">
                 Gym Sessions
               </h1>
            </div>
            <p className="text-lg text-gray-600 font-medium">Create and manage gym classes for the semester</p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
            <button 
              onClick={() => navigate('/events-office/dashboard')} 
              className="flex items-center justify-center gap-2 px-5 py-3 text-gray-700 bg-white/80 backdrop-blur-sm rounded-xl shadow-sm hover:shadow-md hover:bg-white transition-all font-semibold"
            >
              <FaArrowLeft /> Back
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl font-bold shadow-lg hover:shadow-green-500/30 hover:-translate-y-1 transition-all"
            >
              <FaPlus /> Create Session
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl mb-8 animate-shake">
            <span className="text-red-700 font-medium">{error}</span>
          </div>
        )}

        {/* Loading State */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="loading loading-spinner loading-lg text-green-600 mb-4"></div>
            <p className="text-gray-500 font-medium">Loading gym schedule...</p>
          </div>
        ) : (
          <div className="animate-slideInUp">
            {sessions.length === 0 ? (
              <div className="text-center py-20 bg-white/60 backdrop-blur-lg rounded-3xl shadow-xl border border-white/40">
                <FaDumbbell className="mx-auto text-6xl text-green-200 mb-4" />
                <h3 className="text-2xl font-bold text-gray-700 mb-2">No Sessions Found</h3>
                <p className="text-gray-500 mb-6">Create your first gym session to get started!</p>
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="btn btn-outline btn-success rounded-xl"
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
                    className="group bg-white rounded-2xl shadow-lg hover:shadow-2xl hover:shadow-green-500/10 transform hover:-translate-y-1 transition-all duration-300 overflow-hidden border border-gray-100 flex flex-col h-full"
                  >
                    {/* Top Strip */}
                    <div className="h-2 bg-gradient-to-r from-green-400 to-emerald-500" />
                    
                    <div className="p-6 flex-1 flex flex-col">
                      {/* Header */}
                      <div className="flex justify-between items-start mb-4">
                         <div>
                            <span className="inline-block px-3 py-1 bg-green-50 text-green-700 rounded-full text-xs font-bold uppercase tracking-wider mb-2 border border-green-100">
                              {session.type}
                            </span>
                            <h3 className="text-xl font-bold text-gray-900 group-hover:text-green-600 transition-colors">
                              {session.name}
                            </h3>
                         </div>
                         <div className="bg-gray-100 p-2 rounded-lg text-gray-500">
                            <FaRunning size={20} />
                         </div>
                      </div>

                      {/* Details */}
                      <div className="space-y-3 mb-6">
                        <div className="flex items-center gap-3 text-sm text-gray-600">
                          <FaCalendarAlt className="text-green-500" />
                          <span className="font-medium">{formatDate(session.date)}</span>
                        </div>
                        
                        <div className="flex items-center gap-3 text-sm text-gray-600">
                          <FaClock className="text-green-500" />
                          <span className="font-medium">
                            {session.startTime} ({session.durationMinutes} min)
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-3 text-sm text-gray-600">
                          <FaUsers className="text-green-500" />
                          <span className="font-medium">
                            {session.bookings?.length || 0} / {session.maxParticipants} participants
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2 mt-auto pt-4 border-t border-gray-100">
                        <button
                          onClick={() => openEditModal(session)}
                          className="btn btn-sm flex-1 bg-white border border-gray-200 text-gray-700 hover:border-blue-500 hover:text-blue-500 hover:bg-blue-50 rounded-xl font-bold"
                        >
                          <FaEdit className="mr-1" /> Edit
                        </button>
                        
                        <button
                          onClick={() => handleDeleteSession(session._id, session.name)}
                          className={`btn btn-sm flex-1 border border-gray-200 rounded-xl font-bold
                            ${session.bookings?.length > 0 
                              ? 'bg-gray-50 text-gray-400 cursor-not-allowed hover:bg-gray-50' 
                              : 'bg-white text-red-500 hover:bg-red-50 hover:border-red-500'}`
                          }
                          disabled={session.bookings?.length > 0}
                          title={session.bookings?.length > 0 ? 'Cannot delete: has bookings' : 'Delete session'}
                        >
                          <FaTrash className="mr-1" /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Create Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={() => setShowCreateModal(false)}></div>
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl relative z-10 overflow-hidden animate-slideInUp max-h-[90vh] overflow-y-auto">
              
              <div className="bg-green-50 p-6 border-b border-green-100">
                <h2 className="text-2xl font-bold text-green-800 flex items-center gap-2">
                  <FaPlus className="text-green-600" /> Create Session
                </h2>
              </div>
              
              <form onSubmit={handleCreateSession} className="p-6 md:p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <InputField
                      label="Session Name"
                      icon={FaDumbbell}
                      value={newSession.name}
                      onChange={(e) => setNewSession({...newSession, name: e.target.value})}
                      placeholder="e.g. Yoga, Zumba"
                      required={true}
                   />
                   <InputField
                      label="Type"
                      icon={FaRunning}
                      value={newSession.type}
                      onChange={(e) => setNewSession({...newSession, type: e.target.value})}
                      placeholder="e.g. Cardio"
                      required={true}
                   />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <InputField
                      label="Date"
                      icon={FaCalendarAlt}
                      type="date"
                      value={newSession.date}
                      onChange={(e) => setNewSession({...newSession, date: e.target.value})}
                      min={new Date().toISOString().split('T')[0]}
                      required={true}
                   />
                   <InputField
                      label="Start Time"
                      icon={FaClock}
                      type="time"
                      value={newSession.startTime}
                      onChange={(e) => setNewSession({...newSession, startTime: e.target.value})}
                      required={true}
                   />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <InputField
                      label="Duration (min)"
                      icon={FaClock}
                      type="number"
                      value={newSession.durationMinutes}
                      onChange={(e) => setNewSession({...newSession, durationMinutes: parseInt(e.target.value)})}
                      min="15"
                      step="15"
                      required={true}
                   />
                   <InputField
                      label="Max Participants"
                      icon={FaUsers}
                      type="number"
                      value={newSession.maxParticipants}
                      onChange={(e) => setNewSession({...newSession, maxParticipants: parseInt(e.target.value)})}
                      min="1"
                      required={true}
                   />
                </div>

                <div className="bg-gray-50 p-6 -mx-6 -mb-8 md:-mx-8 md:-mb-8 flex gap-3 justify-end border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="btn btn-ghost text-gray-600 rounded-xl font-bold h-12"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn bg-gradient-to-r from-green-500 to-emerald-600 text-white border-none rounded-xl font-bold px-8 shadow-lg hover:shadow-green-500/30 h-12"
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
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={() => setShowEditModal(false)}></div>
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl relative z-10 overflow-hidden animate-slideInUp">
              
              <div className="bg-blue-50 p-6 border-b border-blue-100">
                <h2 className="text-2xl font-bold text-blue-800 flex items-center gap-2">
                  <FaEdit className="text-blue-600" /> Edit Session
                </h2>
                <p className="text-blue-600/80 text-sm mt-1 ml-8">
                   Editing: <span className="font-semibold">{editingSession.name}</span>
                </p>
              </div>
              
              <form onSubmit={handleEditSession} className="p-6 md:p-8 space-y-6">
                <div className="alert bg-blue-50 border border-blue-100 rounded-xl text-blue-800 text-sm">
                   <FaClipboardList /> Only timing details can be modified for existing sessions.
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <InputField
                      label="Date"
                      icon={FaCalendarAlt}
                      type="date"
                      value={editForm.date}
                      onChange={(e) => setEditForm({...editForm, date: e.target.value})}
                      min={new Date().toISOString().split('T')[0]}
                      required={true}
                   />
                   <InputField
                      label="Start Time"
                      icon={FaClock}
                      type="time"
                      value={editForm.startTime}
                      onChange={(e) => setEditForm({...editForm, startTime: e.target.value})}
                      required={true}
                   />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   <InputField
                      label="Duration (min)"
                      icon={FaClock}
                      type="number"
                      value={editForm.durationMinutes}
                      onChange={(e) => setEditForm({...editForm, durationMinutes: parseInt(e.target.value)})}
                      min="15"
                      step="15"
                      required={true}
                   />
                   {/* Placeholder to keep grid alignment */}
                   <div className="hidden md:block"></div>
                </div>

                <div className="bg-gray-50 p-6 -mx-6 -mb-8 md:-mx-8 md:-mb-8 flex gap-3 justify-end border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => {
                      setShowEditModal(false);
                      setEditingSession(null);
                    }}
                    className="btn btn-ghost text-gray-600 rounded-xl font-bold h-12"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn bg-gradient-to-r from-blue-500 to-indigo-600 text-white border-none rounded-xl font-bold px-8 shadow-lg hover:shadow-blue-500/30 h-12"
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