import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://localhost:4000/api';

export default function MyBazaarApplications() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [applications, setApplications] = useState({
    pending: [],
    approved: [],
    rejected: [],
    total: 0
  });
  const [activeTab, setActiveTab] = useState('pending');

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        navigate('/login');
        return;
      }

      const response = await fetch(`${API_BASE}/bazaars/applications/my`, {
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
        throw new Error('Failed to fetch applications');
      }

      const data = await response.json();
      setApplications(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelApplication = async (applicationId) => {
    if (!confirm('Are you sure you want to cancel this application?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/bazaars/applications/${applicationId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to cancel application');
      }

      // Refresh applications
      fetchApplications();
    } catch (err) {
      setError(err.message);
    }
  };

  const renderApplicationCard = (app) => {
    const statusColors = {
      pending: 'badge-warning',
      approved: 'badge-success',
      rejected: 'badge-error'
    };

    return (
      <div key={app._id} className="card bg-base-100 shadow-xl">
        <div className="card-body">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="card-title">{app.bazaarId?.title || 'Bazaar'}</h3>
              <div className={`badge ${statusColors[app.status]} mt-2`}>
                {app.status.toUpperCase()}
              </div>
            </div>
            <div className="text-sm text-base-content opacity-70 text-right">
              <div>Applied: {new Date(app.appliedAt).toLocaleDateString()}</div>
            </div>
          </div>

          {app.bazaarId && (
            <div className="mt-4 space-y-2 text-sm">
              {app.bazaarId.location && (
                <div className="flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  </svg>
                  <span>{app.bazaarId.location}</span>
                </div>
              )}
              {app.bazaarId.startAt && (
                <div className="flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span>{new Date(app.bazaarId.startAt).toLocaleDateString()}</span>
                </div>
              )}
            </div>
          )}

          <div className="divider"></div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold mb-2">Booth Size</h4>
              <div className="badge badge-lg">{app.boothSize}</div>
            </div>

            <div>
              <h4 className="font-semibold mb-2">Attendees ({app.attendees?.length || 0})</h4>
              <div className="space-y-1 text-sm">
                {app.attendees?.map((attendee, idx) => (
                  <div key={idx} className="text-base-content opacity-70">
                    {attendee.name} ({attendee.email})
                  </div>
                ))}
              </div>
            </div>
          </div>

          {app.status === 'rejected' && app.rejectionReason && (
            <div className="alert alert-error mt-4">
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <div className="font-semibold">Rejection Reason:</div>
                <div className="text-sm">{app.rejectionReason}</div>
              </div>
            </div>
          )}

          {app.status === 'pending' && (
            <div className="card-actions justify-end mt-4">
              <button
                className="btn btn-error btn-sm"
                onClick={() => handleCancelApplication(app._id)}
              >
                Cancel Application
              </button>
            </div>
          )}
        </div>
      </div>
    );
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
        <h1 className="text-4xl font-bold mb-2">My Bazaar Applications</h1>
        <p className="text-base-content opacity-70">
          Manage your bazaar applications
        </p>
      </div>

      {error && (
        <div className="alert alert-error mb-6">
          <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      <div className="flex gap-4 mb-6">
        <button
          className="btn btn-primary"
          onClick={() => navigate('/bazaars')}
        >
          Browse Bazaars
        </button>
      </div>

      {/* Tabs */}
      <div className="tabs tabs-boxed mb-6">
        <a 
          className={`tab ${activeTab === 'pending' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('pending')}
        >
          Pending ({applications.pending.length})
        </a>
        <a 
          className={`tab ${activeTab === 'approved' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('approved')}
        >
          Approved ({applications.approved.length})
        </a>
        <a 
          className={`tab ${activeTab === 'rejected' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('rejected')}
        >
          Rejected ({applications.rejected.length})
        </a>
      </div>

      {/* Applications List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {applications[activeTab].length === 0 ? (
          <div className="col-span-full card bg-base-100 shadow-xl">
            <div className="card-body text-center py-12">
              <p className="text-lg text-base-content opacity-70">
                No {activeTab} applications
              </p>
              {activeTab === 'pending' && (
                <button
                  className="btn btn-primary mt-4"
                  onClick={() => navigate('/bazaars')}
                >
                  Browse Available Bazaars
                </button>
              )}
            </div>
          </div>
        ) : (
          applications[activeTab].map(renderApplicationCard)
        )}
      </div>
    </div>
  );
}
