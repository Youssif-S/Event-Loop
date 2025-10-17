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
              const needsRevision = w.needsRevision === true;
              const hasRejection = status === 'Rejected' && w.rejectionReason;
              
              return (
                <div key={w._id || w.id} className="card p-4 border-2" style={{ borderColor: needsRevision ? '#ff9800' : 'transparent' }}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h2 className="text-lg font-semibold">{w.title}</h2>
                      <p className="text-sm opacity-70">{w.description || ''}</p>
                      <p className="text-sm">Location: {w.location} — Start: {new Date(w.startAt).toLocaleString()}</p>
                      {w.attendees && w.attendees.length > 0 && (
                        <p className="text-sm text-blue-600 font-semibold mt-1">
                          👥 {w.attendees.length} attendee{w.attendees.length !== 1 ? 's' : ''} registered
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <span className={`badge ${statusClass} text-sm`}>{status}</span>
                      {needsRevision && (
                        <span className="badge badge-warning text-sm ml-2">⚠️ Edits Requested</span>
                      )}
                    </div>
                  </div>

                  {/* Edit Feedback Alert */}
                  {needsRevision && w.editFeedback && (
                    <div className="alert alert-warning mt-3 shadow-lg">
                      <div>
                        <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current flex-shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <div>
                          <h3 className="font-bold">Events Office Feedback:</h3>
                          <div className="text-sm">{w.editFeedback}</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Rejection Reason Alert */}
                  {hasRejection && (
                    <div className="alert alert-error mt-3 shadow-lg">
                      <div>
                        <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current flex-shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <div>
                          <h3 className="font-bold">Rejection Reason:</h3>
                          <div className="text-sm">{w.rejectionReason}</div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="mt-2 flex gap-2">
                    <button className="btn btn-primary btn-sm" onClick={() => navigate(`/events/${w._id || w.id}`)}>View</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/events/${w._id || w.id}/edit`)}>Edit</button>
                    {needsRevision && (
                      <button className="btn btn-warning btn-sm">Address Feedback</button>
                    )}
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
