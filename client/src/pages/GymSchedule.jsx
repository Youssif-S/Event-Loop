import React, { useEffect, useMemo, useState } from 'react';

const API_BASE = 'http://localhost:4000/api';
const pad2 = (n) => String(n).padStart(2, '0');
const fmtDate = (iso) => new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

export default function GymSchedule() {
  const now = new Date();
  const [currentMonth, setCurrentMonth] = useState(now.getMonth() + 1); // 1-12
  const [currentYear, setCurrentYear] = useState(now.getFullYear());
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [userRole, setUserRole] = useState('');

  // Create session form state
  const [newSession, setNewSession] = useState({
    name: '',
    type: '',
    date: '',
    startTime: '',
    durationMinutes: 60,
    maxParticipants: 20
  });

  useEffect(() => {
    // Get user role from token
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setUserRole(payload.role || '');
      } catch (e) {
        console.error('Failed to decode token', e);
      }
    }
  }, []);

  const title = useMemo(() => {
    const d = new Date(currentYear, currentMonth - 1, 1);
    return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }, [currentMonth, currentYear]);

  const grouped = useMemo(() => {
    const sorted = [...sessions].sort((a, b) => {
      const ad = new Date(a.date), bd = new Date(b.date);
      if (ad - bd !== 0) return ad - bd;
      return (a.startTime || '').localeCompare(b.startTime || '');
    });
    return sorted.reduce((acc, s) => {
      const key = new Date(s.date).toISOString().slice(0, 10);
      (acc[key] ||= []).push(s);
      return acc;
    }, {});
  }, [sessions]);

  async function load() {
    setLoading(true);
    setErr('');
    try {
      const res = await fetch(`${API_BASE}/sessions?month=${currentMonth}&year=${currentYear}`);
      if (!res.ok) throw new Error((await res.text()) || 'Failed to fetch');
      const data = await res.json();
      setSessions(Array.isArray(data) ? data : []);
    } catch (e) {
      setErr(e.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [currentMonth, currentYear]);

  const prevMonth = () => {
    let m = currentMonth - 1, y = currentYear;
    if (m < 1) { m = 12; y -= 1; }
    setCurrentMonth(m); setCurrentYear(y);
  };
  
  const nextMonth = () => {
    let m = currentMonth + 1, y = currentYear;
    if (m > 12) { m = 1; y += 1; }
    setCurrentMonth(m); setCurrentYear(y);
  };

  const handleCreateSession = async (e) => {
    e.preventDefault();
    setErr('');

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        window.location.href = '/login';
        return;
      }

      const response = await fetch(`${API_BASE}/sessions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newSession)
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        window.location.href = '/login';
        return;
      }

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to create session');
      }

      // Reset form and reload
      setNewSession({
        name: '',
        type: '',
        date: '',
        startTime: '',
        durationMinutes: 60,
        maxParticipants: 20
      });
      setShowCreateModal(false);
      load();
    } catch (e) {
      setErr(e.message || 'Failed to create session');
    }
  };

  const canManageSessions = userRole === 'event_office' || userRole === 'admin';

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-4xl font-bold mb-2">Gym Schedule</h1>
          <p className="text-gray-600">View and manage gym sessions</p>
        </div>
        
        {canManageSessions && (
          <button 
            className="btn btn-primary"
            onClick={() => setShowCreateModal(true)}
          >
            Create Session
          </button>
        )}
      </div>

      <div className="flex justify-between items-center mb-6">
        <div className="btn-group">
          <button className="btn" onClick={prevMonth}>«</button>
          <button className="btn">{title}</button>
          <button className="btn" onClick={nextMonth}>»</button>
        </div>
      </div>

      {loading && (
        <div className="flex justify-center items-center min-h-[400px]">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      )}

      {!loading && err && (
        <div className="alert alert-error">
          <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{err}</span>
        </div>
      )}

      {!loading && !err && sessions.length === 0 && (
        <div className="text-center py-16">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-24 w-24 mx-auto text-gray-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="text-xl text-gray-500 mb-2">No sessions scheduled</p>
          <p className="text-gray-400">Check back later for upcoming gym sessions</p>
        </div>
      )}

      {!loading && !err && sessions.length > 0 && (
        <div className="space-y-6">
          {Object.keys(grouped).map((dateKey) => (
            <div key={dateKey} className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="card-title">{fmtDate(dateKey)}</h2>
                  <span className="badge badge-ghost">{grouped[dateKey].length} session(s)</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {grouped[dateKey].map((s) => (
                    <div key={s._id} className="border border-base-300 rounded-lg p-4">
                      <div className="flex justify-between items-start mb-2">
                        <h3 className="font-bold">{s.name}</h3>
                        <span className="badge badge-primary badge-sm">{s.type}</span>
                      </div>
                      <div className="space-y-1 text-sm">
                        <div className="flex items-center gap-2">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          <span>{s.startTime} - {s.endTime}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                          </svg>
                          <span>{Array.isArray(s.bookings) ? s.bookings.length : 0} / {s.maxParticipants} booked</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                          </svg>
                          <span>{s.durationMinutes} minutes</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Session Modal */}
      {showCreateModal && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg mb-4">Create Gym Session</h3>
            <form onSubmit={handleCreateSession}>
              <div className="form-control mb-4">
                <label className="label">
                  <span className="label-text">Session Name *</span>
                </label>
                <input
                  type="text"
                  className="input input-bordered"
                  value={newSession.name}
                  onChange={(e) => setNewSession({ ...newSession, name: e.target.value })}
                  required
                  placeholder="e.g., Yoga, Zumba, Pilates"
                />
              </div>

              <div className="form-control mb-4">
                <label className="label">
                  <span className="label-text">Type *</span>
                </label>
                <input
                  type="text"
                  className="input input-bordered"
                  value={newSession.type}
                  onChange={(e) => setNewSession({ ...newSession, type: e.target.value })}
                  required
                  placeholder="e.g., Aerobics, Strength, Dance"
                />
              </div>

              <div className="form-control mb-4">
                <label className="label">
                  <span className="label-text">Date *</span>
                </label>
                <input
                  type="date"
                  className="input input-bordered"
                  value={newSession.date}
                  onChange={(e) => setNewSession({ ...newSession, date: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Start Time *</span>
                  </label>
                  <input
                    type="time"
                    className="input input-bordered"
                    value={newSession.startTime}
                    onChange={(e) => setNewSession({ ...newSession, startTime: e.target.value })}
                    required
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Duration (min) *</span>
                  </label>
                  <input
                    type="number"
                    className="input input-bordered"
                    value={newSession.durationMinutes}
                    onChange={(e) => setNewSession({ ...newSession, durationMinutes: parseInt(e.target.value) })}
                    required
                    min="15"
                  />
                </div>
              </div>

              <div className="form-control mb-4">
                <label className="label">
                  <span className="label-text">Max Participants *</span>
                </label>
                <input
                  type="number"
                  className="input input-bordered"
                  value={newSession.maxParticipants}
                  onChange={(e) => setNewSession({ ...newSession, maxParticipants: parseInt(e.target.value) })}
                  required
                  min="1"
                />
              </div>

              <div className="modal-action">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setShowCreateModal(false);
                    setErr('');
                  }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
