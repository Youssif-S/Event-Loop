import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://localhost:4000/api';

export default function MyWorkshops() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [workshops, setWorkshops] = useState([]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return navigate('/login');

    async function fetchWorkshops() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_BASE}/events/my-workshops`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.status === 401) {
          localStorage.removeItem('token');
          return navigate('/login');
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch');
        setWorkshops(data.workshops || []);
      } catch (err) {
        setError(err.message || 'Network error');
      } finally {
        setLoading(false);
      }
    }

    fetchWorkshops();
  }, [navigate]);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">My Workshops</h1>
          <button className="btn btn-ghost" onClick={() => navigate('/dashboard')}>Back</button>
        </div>

        {loading && <div>Loading…</div>}
        {error && <div className="alert alert-error">{error}</div>}

        {!loading && !error && (
          <div className="space-y-4">
            {workshops.length === 0 && <div className="card p-4">You have not created any workshops yet.</div>}
            {workshops.map(w => {
              const status = w.pendingApproval || 'N/A';
              const statusClass = status === 'Accepted' ? 'badge-success' : status === 'Rejected' ? 'badge-error' : status === 'Pending' ? 'badge-warning' : 'badge-ghost';
              return (
                <div key={w._id || w.id} className="card p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-lg font-semibold">{w.title}</h2>
                      <p className="text-sm opacity-70">{w.description || ''}</p>
                      <p className="text-sm">Location: {w.location} — Start: {new Date(w.startAt).toLocaleString()}</p>
                    </div>
                    <div className="text-right">
                      <span className={`badge ${statusClass} text-sm`}>{status}</span>
                    </div>
                  </div>
                  <div className="mt-2 flex gap-2">
                    <button className="btn btn-primary btn-sm" onClick={() => navigate(`/events/${w._id || w.id}`)}>View</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/events/${w._id || w.id}/edit`)}>Edit</button>
                    <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/events/${w._id || w.id}/attendees`)}>Participants</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
