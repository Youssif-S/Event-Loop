import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://localhost:4000/api';

// Helper function to get token from localStorage or sessionStorage
const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function VendorApplications() {
  const navigate = useNavigate();
  
  const [bazaarApplications, setBazaarApplications] = useState({ pending: [], approved: [], rejected: [] });
  const [platformApplications, setPlatformApplications] = useState({ pending: [], approved: [], rejected: [] });
  const [loyaltyApplications, setLoyaltyApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('bazaar');

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    setLoading(true);
    setError('');
    
    try {
      const token = getToken();
      
      // Fetch bazaar applications
      const bazaarResponse = await fetch(`${API_BASE}/bazaars/applications/my`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      // Fetch platform booth applications
      const platformResponse = await fetch(`${API_BASE}/platform-booth/applications/my`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      // Fetch loyalty program applications
      const loyaltyResponse = await fetch(`${API_BASE}/loyalty-program/applications/my`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (bazaarResponse.status === 401 || platformResponse.status === 401 || loyaltyResponse.status === 401) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (bazaarResponse.ok) {
        const bazaarData = await bazaarResponse.json();
        setBazaarApplications(bazaarData);
      }

      if (platformResponse.ok) {
        const platformData = await platformResponse.json();
        setPlatformApplications(platformData);
      }

      if (loyaltyResponse.ok) {
        const loyaltyData = await loyaltyResponse.json();
        setLoyaltyApplications(loyaltyData.applications || []);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const cancelApplication = async (type, applicationId) => {
    if (!window.confirm('Are you sure you want to cancel this application?')) {
      return;
    }

    try {
      const token = getToken();
      const endpoint = type === 'bazaar' 
        ? `${API_BASE}/bazaars/applications/${applicationId}`
        : `${API_BASE}/platform-booth/applications/${applicationId}`;

      const response = await fetch(endpoint, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        fetchApplications(); // Refresh the list
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to cancel application');
      }
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'badge-warning',
      approved: 'badge-success',
      rejected: 'badge-error'
    };
    return badges[status] || 'badge-ghost';
  };

  const renderLoyaltyApplications = (applications, status) => {
    const filtered = applications.filter(app => app.status === status);
    
    if (filtered.length === 0) {
      return (
        <div className="text-center py-8 text-gray-500">
          No {status} applications
        </div>
      );
    }

    return filtered.map((app) => (
      <div key={app._id} className="border border-gray-300 rounded-lg p-6 hover:shadow-md transition-shadow">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-xl font-bold text-gray-900">GUC Loyalty Program</h3>
            <p className="text-sm text-gray-600">
              Applied on {new Date(app.createdAt).toLocaleDateString()}
            </p>
            {app.status === 'approved' && (
              <p className="text-sm font-semibold text-green-600 mt-1">
                ✓ Your loyalty program is now active!
              </p>
            )}
          </div>
          <span className={`badge ${getStatusBadge(app.status)}`}>
            {app.status.toUpperCase()}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <span className="font-semibold text-gray-700">Discount Rate:</span>
            <p className="text-gray-600 text-2xl font-bold text-purple-600">{app.discountRate}%</p>
          </div>
          <div>
            <span className="font-semibold text-gray-700">Promo Code:</span>
            <p className="text-gray-600 font-mono text-lg">{app.promoCode}</p>
          </div>
        </div>

        <div className="mb-4">
          <span className="font-semibold text-gray-700">Terms and Conditions:</span>
          <p className="text-gray-600 mt-1 whitespace-pre-wrap">{app.termsAndConditions}</p>
        </div>

        {app.status === 'rejected' && app.rejectionReason && (
          <div className="bg-red-50 border border-red-200 rounded p-3 mb-4">
            <span className="font-semibold text-red-900">Rejection Reason:</span>
            <p className="text-red-800 mt-1">{app.rejectionReason}</p>
          </div>
        )}

        {app.status === 'pending' && (
          <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
            <p className="text-yellow-800 text-sm">
              ⏳ Your application is being reviewed by the Events Office or Admin team.
            </p>
          </div>
        )}

        {app.reviewedBy && (
          <div className="mt-3 pt-3 border-t text-sm text-gray-500">
            Reviewed by {app.reviewedBy.email || 'Admin'} on {new Date(app.reviewedAt).toLocaleDateString()}
          </div>
        )}
      </div>
    ));
  };

  const renderBazaarApplications = (applications, status) => {
    if (applications.length === 0) {
      return (
        <div className="text-center py-8 text-gray-500">
          No {status} applications
        </div>
      );
    }

    return applications.map((app) => (
      <div key={app._id} className="border border-gray-300 rounded-lg p-6 hover:shadow-md transition-shadow">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-xl font-bold text-gray-900">{app.bazaarId?.title || 'Bazaar'}</h3>
            <p className="text-sm text-gray-600">
              Applied on {new Date(app.appliedAt).toLocaleDateString()}
            </p>
            {app.status === 'approved' && app.bazaarId?.startAt && (
              <p className="text-sm font-semibold text-green-600 mt-1">
                ✓ Bazaar starts on {new Date(app.bazaarId.startAt).toLocaleDateString()}
              </p>
            )}
          </div>
          <span className={`badge ${getStatusBadge(app.status)}`}>
            {app.status.toUpperCase()}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <span className="font-semibold text-gray-700">Location:</span>
            <p className="text-gray-600">{app.bazaarId?.location || 'TBA'}</p>
          </div>
          <div>
            <span className="font-semibold text-gray-700">Booth Size:</span>
            <p className="text-gray-600">{app.boothSize}</p>
          </div>
          <div>
            <span className="font-semibold text-gray-700">Attendees:</span>
            <p className="text-gray-600">{app.attendees?.length || 0} people</p>
          </div>
        </div>

        {app.attendees && app.attendees.length > 0 && (
          <div className="mb-4">
            <span className="font-semibold text-gray-700">Attendee List:</span>
            <ul className="mt-2 space-y-1">
              {app.attendees.map((attendee, idx) => (
                <li key={idx} className="text-sm text-gray-600">
                  • {attendee.name} ({attendee.email})
                </li>
              ))}
            </ul>
          </div>
        )}

        {app.status === 'pending' && (
          <button
            onClick={() => cancelApplication('bazaar', app._id)}
            className="btn btn-md btn-error btn-outline h-12 min-h-12 px-6"
          >
            Cancel Application
          </button>
        )}
      </div>
    ));
  };

  const renderPlatformApplications = (applications, status) => {
    if (applications.length === 0) {
      return (
        <div className="text-center py-8 text-gray-500">
          No {status} applications
        </div>
      );
    }

    return applications.map((app) => (
      <div key={app._id} className="border border-gray-300 rounded-lg p-6 hover:shadow-md transition-shadow">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-xl font-bold text-gray-900">Platform Booth Application</h3>
            <p className="text-sm text-gray-600">
              Applied on {new Date(app.appliedAt).toLocaleDateString()}
            </p>
            {app.status === 'approved' && app.startDate && (
              <p className="text-sm font-semibold text-green-600 mt-1">
                ✓ Booth starts on {new Date(app.startDate).toLocaleDateString()}
              </p>
            )}
            {app.status === 'approved' && app.endDate && (
              <p className="text-sm text-green-600">
                Ends on {new Date(app.endDate).toLocaleDateString()}
              </p>
            )}
          </div>
          <span className={`badge ${getStatusBadge(app.status)}`}>
            {app.status.toUpperCase()}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <span className="font-semibold text-gray-700">Duration:</span>
            <p className="text-gray-600">{app.duration} week(s)</p>
          </div>
          <div>
            <span className="font-semibold text-gray-700">Booth Size:</span>
            <p className="text-gray-600">{app.boothSize}</p>
          </div>
          <div>
            <span className="font-semibold text-gray-700">Location:</span>
            <p className="text-gray-600">
              {app.location?.area || 'N/A'} (X: {app.location?.coordinates?.x}, Y: {app.location?.coordinates?.y})
            </p>
          </div>
          <div>
            <span className="font-semibold text-gray-700">Attendees:</span>
            <p className="text-gray-600">{app.attendees?.length || 0} people</p>
          </div>
        </div>

        {app.attendees && app.attendees.length > 0 && (
          <div className="mb-4">
            <span className="font-semibold text-gray-700">Attendee List:</span>
            <ul className="mt-2 space-y-1">
              {app.attendees.map((attendee, idx) => (
                <li key={idx} className="text-sm text-gray-600">
                  • {attendee.name} ({attendee.email})
                </li>
              ))}
            </ul>
          </div>
        )}

        {app.status === 'pending' && (
          <button
            onClick={() => cancelApplication('platform', app._id)}
            className="btn btn-md btn-error btn-outline h-12 min-h-12 px-6"
          >
            Cancel Application
          </button>
        )}
      </div>
    ));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-purple-50 overflow-auto">
      <div className="container mx-auto px-6 py-8 max-w-7xl min-h-screen">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-4xl font-bold text-gray-900">My Applications</h1>
          <button onClick={() => navigate('/vendor/dashboard')} className="btn btn-ghost h-12 min-h-12 px-6">
            ← Back to Dashboard
          </button>
        </div>

        {error && (
          <div className="alert alert-error mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="tabs tabs-boxed bg-white mb-8 p-2">
          <button 
            className={`tab tab-lg h-12 ${activeTab === 'bazaar' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('bazaar')}
          >
            Bazaar Applications ({bazaarApplications.pending.length + bazaarApplications.approved.length + bazaarApplications.rejected.length})
          </button>
          <button 
            className={`tab tab-lg h-12 ${activeTab === 'platform' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('platform')}
          >
            Platform Booth ({platformApplications.pending.length + platformApplications.approved.length + platformApplications.rejected.length})
          </button>
          <button 
            className={`tab tab-lg h-12 ${activeTab === 'loyalty' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('loyalty')}
          >
            Loyalty Program ({loyaltyApplications.length})
          </button>
        </div>

        {/* Application Lists */}
        {activeTab === 'bazaar' && (
          <div className="space-y-6">
            {/* Pending */}
            <div className="bg-white rounded-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Pending Applications ({bazaarApplications.pending.length})
              </h2>
              <div className="space-y-4">
                {renderBazaarApplications(bazaarApplications.pending, 'pending')}
              </div>
            </div>

            {/* Approved */}
            <div className="bg-white rounded-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Approved Applications ({bazaarApplications.approved.length})
              </h2>
              <div className="space-y-4">
                {renderBazaarApplications(bazaarApplications.approved, 'approved')}
              </div>
            </div>

            {/* Rejected */}
            <div className="bg-white rounded-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Rejected Applications ({bazaarApplications.rejected.length})
              </h2>
              <div className="space-y-4">
                {renderBazaarApplications(bazaarApplications.rejected, 'rejected')}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'platform' && (
          <div className="space-y-6">
            {/* Pending */}
            <div className="bg-white rounded-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Pending Applications ({platformApplications.pending.length})
              </h2>
              <div className="space-y-4">
                {renderPlatformApplications(platformApplications.pending, 'pending')}
              </div>
            </div>

            {/* Approved */}
            <div className="bg-white rounded-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Approved Applications ({platformApplications.approved.length})
              </h2>
              <div className="space-y-4">
                {renderPlatformApplications(platformApplications.approved, 'approved')}
              </div>
            </div>

            {/* Rejected */}
            <div className="bg-white rounded-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Rejected Applications ({platformApplications.rejected.length})
              </h2>
              <div className="space-y-4">
                {renderPlatformApplications(platformApplications.rejected, 'rejected')}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'loyalty' && (
          <div className="space-y-6">
            {/* Pending */}
            <div className="bg-white rounded-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Pending Applications ({loyaltyApplications.filter(a => a.status === 'pending').length})
              </h2>
              <div className="space-y-4">
                {renderLoyaltyApplications(loyaltyApplications, 'pending')}
              </div>
            </div>

            {/* Approved */}
            <div className="bg-white rounded-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Approved Applications ({loyaltyApplications.filter(a => a.status === 'approved').length})
              </h2>
              <div className="space-y-4">
                {renderLoyaltyApplications(loyaltyApplications, 'approved')}
              </div>
            </div>

            {/* Rejected */}
            <div className="bg-white rounded-lg p-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                Rejected Applications ({loyaltyApplications.filter(a => a.status === 'rejected').length})
              </h2>
              <div className="space-y-4">
                {renderLoyaltyApplications(loyaltyApplications, 'rejected')}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
