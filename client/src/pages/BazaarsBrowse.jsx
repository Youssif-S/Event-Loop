import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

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
    navigate(`/bazaars/${bazaarId}/apply`);
  };

  const getApplicationStatus = (bazaarId) => {
    const app = myApplications[bazaarId];
    if (!app) return null;

    const statusColors = {
      pending: 'badge-warning',
      approved: 'badge-success',
      rejected: 'badge-error'
    };

    return (
      <div className="badge badge-lg {statusColors[app.status]}">
        {app.status.toUpperCase()}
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
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-center items-center min-h-[400px]">
          <span className="loading loading-spinner loading-lg"></span>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold mb-2">Available Bazaars</h1>
        <p className="text-base-content opacity-70">Browse and apply to upcoming bazaars</p>
      </div>

      {error && (
        <div className="alert alert-error mb-6">
          <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {bazaars.length === 0 ? (
        <div className="card bg-base-100 shadow-xl">
          <div className="card-body text-center py-12">
            <p className="text-lg text-base-content opacity-70">No upcoming bazaars available at the moment.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {bazaars.map((bazaar) => (
            <div key={bazaar._id} className="card bg-base-100 shadow-xl hover:shadow-2xl transition-shadow">
              <div className="card-body">
                <h2 className="card-title">{bazaar.title}</h2>
                
                {bazaar.description && (
                  <p className="text-sm text-base-content opacity-70 line-clamp-3">
                    {bazaar.description}
                  </p>
                )}

                <div className="space-y-2 mt-4">
                  {bazaar.location && (
                    <div className="flex items-center gap-2 text-sm">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span>{bazaar.location}</span>
                    </div>
                  )}

                  {bazaar.startAt && (
                    <div className="flex items-center gap-2 text-sm">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span>{new Date(bazaar.startAt).toLocaleDateString()}</span>
                    </div>
                  )}

                  {bazaar.registrationDeadline && (
                    <div className="flex items-center gap-2 text-sm text-warning">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>Deadline: {new Date(bazaar.registrationDeadline).toLocaleDateString()}</span>
                    </div>
                  )}

                  {bazaar.vendors && bazaar.vendors.length > 0 && (
                    <div className="text-sm text-base-content opacity-70">
                      {bazaar.vendors.length} vendor(s) currently registered
                    </div>
                  )}
                </div>

                <div className="card-actions justify-end mt-4">
                  {getApplicationStatus(bazaar._id)}
                  
                  {canApply(bazaar) ? (
                    <button 
                      className="btn btn-primary"
                      onClick={() => handleApply(bazaar._id)}
                    >
                      Apply to Join
                    </button>
                  ) : myApplications[bazaar._id] ? (
                    <button 
                      className="btn btn-ghost btn-sm"
                      onClick={() => navigate('/bazaars/my-applications')}
                    >
                      View Application
                    </button>
                  ) : (
                    <button className="btn btn-disabled btn-sm">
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
  );
}
