import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

const API_BASE = 'http://localhost:4000/api';

export default function EventAttendees() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return navigate('/login');

    async function fetchAttendees() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_BASE}/events/${id}/attendees`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.status === 401) {
          localStorage.removeItem('token');
          return navigate('/login');
        }
        
        const json = await res.json();
        if (!res.ok) throw new Error(json.message || 'Failed to fetch attendees');
        
        setData(json);
      } catch (err) {
        setError(err.message || 'Network error');
      } finally {
        setLoading(false);
      }
    }

    fetchAttendees();
  }, [id, navigate]);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold">Workshop Participants</h1>
          <button className="btn btn-ghost" onClick={() => navigate('/events/my-workshops')}>
            Back to My Workshops
          </button>
        </div>

        {loading && (
          <div className="flex justify-center items-center min-h-[200px]">
            <span className="loading loading-spinner loading-lg"></span>
          </div>
        )}

        {error && (
          <div className="alert alert-error mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {!loading && !error && data && (
          <>
            <div className="card bg-base-100 shadow-xl mb-6">
              <div className="card-body">
                <h2 className="card-title text-2xl">{data.eventTitle}</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                  <div className="stat bg-base-200 rounded-lg">
                    <div className="stat-title">Total Capacity</div>
                    <div className="stat-value text-primary">{data.capacity || 'Unlimited'}</div>
                  </div>
                  <div className="stat bg-base-200 rounded-lg">
                    <div className="stat-title">Registered</div>
                    <div className="stat-value text-secondary">{data.attendeeCount}</div>
                  </div>
                  <div className="stat bg-base-200 rounded-lg">
                    <div className="stat-title">Remaining Spots</div>
                    <div className="stat-value text-accent">
                      {data.remainingSpots !== null ? data.remainingSpots : '∞'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="card bg-base-100 shadow-xl">
              <div className="card-body">
                <h3 className="card-title mb-4">
                  Participants ({data.attendeeCount})
                </h3>
                
                {data.attendees.length === 0 ? (
                  <div className="text-center py-8 text-base-content opacity-60">
                    No participants have registered yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="table table-zebra w-full">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Name</th>
                          <th>Email</th>
                          <th>University ID</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.attendees.map((attendee, idx) => (
                          <tr key={attendee._id || attendee.id || idx}>
                            <td>{idx + 1}</td>
                            <td>
                              {attendee.firstName} {attendee.lastName}
                            </td>
                            <td>{attendee.email}</td>
                            <td>{attendee.uniId || 'N/A'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}