import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://localhost:4000/api';

// Helper function to get token from localStorage or sessionStorage
const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function VendorApplications() {
  const navigate = useNavigate();
  console.debug('[VendorApplications] render');
  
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
    console.debug('[VendorApplications] fetching applications');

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
        const bazaarData = await bazaarResponse.json().catch(() => ({}));
        setBazaarApplications(bazaarData && typeof bazaarData === 'object' ? bazaarData : { pending: [], approved: [], rejected: [] });
      }

      if (platformResponse.ok) {
        const platformData = await platformResponse.json().catch(() => ({}));
        // defensive shape handling
        if (Array.isArray(platformData)) {
          setPlatformApplications({ pending: platformData, approved: [], rejected: [] });
        } else if (platformData && typeof platformData === 'object') {
          setPlatformApplications({
            pending: platformData.pending || [],
            approved: platformData.approved || [],
            rejected: platformData.rejected || []
          });
        } else {
          setPlatformApplications({ pending: [], approved: [], rejected: [] });
        }
      }

      if (loyaltyResponse.ok) {
        const loyaltyData = await loyaltyResponse.json();
        setLoyaltyApplications(loyaltyData.applications || []);
      }
    } catch (err) {
      console.error('[VendorApplications] fetch error', err);
      setError(err.message || 'Failed to fetch applications');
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
            <p className="text-sm text-gray-600 mt-1">{app.bazaarId?.description}</p>
          </div>
          <span className={`badge ${
            app.status === 'approved' ? 'badge-success' : 
            app.status === 'pending' ? 'badge-warning' : 
            'badge-error'
          }`}>
            {app.status.toUpperCase()}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm mb-4">
          <div>
            <span className="font-semibold text-gray-700">Date:</span>
            <p className="text-gray-600">
              {app.bazaarId?.startAt ? new Date(app.bazaarId.startAt).toLocaleDateString() : 'TBA'}
            </p>
          </div>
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
            <p className="text-gray-600">{app.attendees?.length || 0}</p>
          </div>
        </div>

        {/* Payment Status Section */}
        {app.status === 'approved' && (
          <div className="my-4">
            {app.paymentStatus === 'paid' ? (
              <div className="alert alert-success">
                <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <h3 className="font-bold">Payment Confirmed</h3>
                  <div className="text-xs">Confirmed on {new Date(app.paidAt).toLocaleDateString()}</div>
                </div>
              </div>
            ) : (
              <div className="bg-gradient-to-r from-red-500 to-orange-500 rounded-xl p-6 text-white shadow-2xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <div>
                      <h3 className="font-bold text-2xl">Payment Required!</h3>
                      <p className="text-sm text-red-100 mt-1">
                        Amount: <span className="font-bold text-xl">{app.paymentAmount || 0} EGP</span>
                      </p>
                      {app.paymentDeadline && (
                        <p className="text-sm text-red-100">
                          Deadline: {new Date(app.paymentDeadline).toLocaleDateString()} 
                          <span className="font-bold ml-2">
                            ({Math.ceil((new Date(app.paymentDeadline) - new Date()) / (1000 * 60 * 60 * 24))} days left)
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => navigate('/vendor/payments')}
                    className="btn btn-warning btn-lg gap-2 shadow-xl hover:shadow-2xl transform hover:scale-110 transition-all animate-pulse"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
                      <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd" />
                    </svg>
                    PAY NOW
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Upload Attendee IDs Button - Only show when paid */}
        {app.status === 'approved' && app.paymentStatus === 'paid' && (
          <div className="mt-4">
            <button
              onClick={() => navigate(`/vendor/upload-ids/bazaar/${app._id}`)}
              className="btn btn-primary w-full gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
              </svg>
              Upload Attendee IDs
            </button>
          </div>
        )}

        {/* Rejection reason */}
        {app.status === 'rejected' && app.rejectionReason && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded">
            <p className="text-sm font-semibold text-red-800">Rejection Reason:</p>
            <p className="text-sm text-red-700 mt-1">{app.rejectionReason}</p>
          </div>
        )}

        {/* Cancel button for pending applications */}
        {app.status === 'pending' && (
          <button
            onClick={() => cancelApplication('bazaar', app._id)}
            className="btn btn-md btn-error btn-outline h-12 min-h-12 px-6"
          >
            Cancel Application
          </button>
        )}

        <div className="text-xs text-gray-500 mt-4">
          Applied: {new Date(app.appliedAt).toLocaleString()}
        </div>
      </div>
    ));
  };

  const renderPlatformApplications = (applications, status) => {
    if (!Array.isArray(applications) || applications.length === 0) {
      return (
        <div className="text-center py-8 text-gray-500">
          No {status} applications
        </div>
      );
    }

    return applications.map((app) => {
      // defensive: handle location being object or string
      const locationDisplay = typeof app.location === 'string' ? app.location : (app.location?.area || 'TBA');
      // show duration instead of start/end dates
      const durationDisplay = app?.duration ? `${app.duration} week${app.duration > 1 ? 's' : ''}` : 'N/A';

      return (
        <div key={app._id} className="border border-gray-300 rounded-lg p-6 hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-xl font-bold text-gray-900">Platform Booth Application</h3>
              <p className="text-sm text-gray-600 mt-1">Booth setup on campus platform</p>
            </div>
            <span className={`badge ${
              app.status === 'approved' ? 'badge-success' : 
              app.status === 'pending' ? 'badge-warning' : 
              'badge-error'
            }`}>
              {app.status?.toUpperCase() || 'UNKNOWN'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm mb-4">
            <div>
              <span className="font-semibold text-gray-700">Duration:</span>
              <p className="text-gray-600">{durationDisplay}</p>
            </div>
            <div>
              <span className="font-semibold text-gray-700">Location:</span>
              <p className="text-gray-600">{locationDisplay}</p>
            </div>
            <div>
              <span className="font-semibold text-gray-700">Booth Size:</span>
              <p className="text-gray-600">{app.boothSize}</p>
            </div>
            <div>
              <span className="font-semibold text-gray-700">Attendees:</span>
              <p className="text-gray-600">{Array.isArray(app.attendees) ? app.attendees.length : 0}</p>
            </div>
          </div>

          {/* Payment Status Section (defensive checks) */}
          {app.status === 'approved' && (
            <div className="my-4">
              {app?.paymentStatus === 'paid' ? (
                <div className="alert alert-success">
                  <div>
                    <h3 className="font-bold">Payment Confirmed</h3>
                    <div className="text-xs">{app.paidAt ? `Confirmed on ${new Date(app.paidAt).toLocaleDateString()}` : ''}</div>
                  </div>
                </div>
              ) : (
                <div className="bg-gradient-to-r from-red-500 to-orange-500 rounded-xl p-6 text-white shadow-2xl">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                      <div>
                        <h3 className="font-bold text-2xl">Payment Required!</h3>
                        <p className="text-sm text-red-100 mt-1">
                          Amount: <span className="font-bold text-xl">{app.paymentAmount || 0} EGP</span>
                        </p>
                        {app.paymentDeadline && (
                          <p className="text-sm text-red-100">
                            Deadline: {new Date(app.paymentDeadline).toLocaleDateString()} 
                            <span className="font-bold ml-2">
                              ({Math.ceil((new Date(app.paymentDeadline) - new Date()) / (1000 * 60 * 60 * 24))} days left)
                            </span>
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => navigate('/vendor/payments')}
                      className="btn btn-warning btn-lg gap-2 shadow-xl hover:shadow-2xl transform hover:scale-110 transition-all animate-pulse"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
                        <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd" />
                      </svg>
                      PAY NOW
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Upload Attendee IDs Button - Only show when paid */}
          {app.status === 'approved' && app?.paymentStatus === 'paid' && (
            <div className="mt-4">
              <button
                onClick={() => navigate(`/vendor/upload-ids/platform/${app._id}`)}
                className="btn btn-primary w-full gap-2"
              >
                Upload Attendee IDs
              </button>
            </div>
          )}

          {/* Rejection reason */}
          {app.status === 'rejected' && app.rejectionReason && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded">
              <p className="text-sm font-semibold text-red-800">Rejection Reason:</p>
              <p className="text-sm text-red-700 mt-1">{app.rejectionReason}</p>
            </div>
          )}

          {/* Cancel button for pending applications */}
          {app.status === 'pending' && (
            <div className="mt-4">
              <button
                onClick={() => cancelApplication(app._id, 'platform')}
                className="btn btn-error btn-outline btn-sm"
              >
                Cancel Application
              </button>
            </div>
          )}

          <div className="text-xs text-gray-500 mt-4">
            Applied: {new Date(app.appliedAt).toLocaleString()}
          </div>
        </div>
      );
    });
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
