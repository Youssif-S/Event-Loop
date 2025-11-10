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
                <div key={w._id || w.id} className="card bg-base-100 shadow-md">
                  <div className="card-body">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h2 className="card-title">{w.title}</h2>
                        <p className="text-sm opacity-70 mt-1">{w.description || ''}</p>
                        <p className="text-sm mt-2">
                          <span className="font-semibold">Location:</span> {w.location} <br />
                          <span className="font-semibold">Start:</span> {new Date(w.startAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className={`badge ${statusClass} text-sm`}>{status}</span>
                      </div>
                    </div>

                    {/* Display admin feedback and requested edits */}
                    {w.adminFeedback && (
                      <div className="alert alert-info mt-4">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                        </svg>
                        <div>
                          <div className="font-bold">Admin Feedback:</div>
                          <div className="text-sm">{w.adminFeedback}</div>
                        </div>
                      </div>
                    )}

                    {w.requestedEdits && (
                      <div className="alert alert-warning mt-4">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <div>
                          <div className="font-bold">Requested Edits:</div>
                          <div className="text-sm">{w.requestedEdits}</div>
                        </div>
                      </div>
                    )}

                    <div className="card-actions mt-4">
                      <button className="btn btn-primary btn-sm" onClick={() => navigate(`/events/${w._id || w.id}`)}>View</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/events/${w._id || w.id}/edit`)}>Edit</button>
                      <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/events/${w._id || w.id}/attendees`)}>Participants</button>
                    </div>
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
