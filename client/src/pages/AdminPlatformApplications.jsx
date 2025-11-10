import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://localhost:4000/api';

// Helper function to get token from localStorage or sessionStorage
const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function AdminPlatformApplications() {
  const navigate = useNavigate();
  
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [startDate, setStartDate] = useState('');
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [userRole, setUserRole] = useState('');

  useEffect(() => {
    // Get user role from token
    const token = getToken();
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        setUserRole(payload.role || '');
      } catch (err) {
        console.error('Failed to parse token:', err);
      }
    }
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [statusFilter]);

  const fetchApplications = async () => {
    setLoading(true);
    setError('');
    
    try {
      const token = getToken();
      const params = new URLSearchParams();
      if (statusFilter) params.append('status', statusFilter);
      
      const response = await fetch(`${API_BASE}/platform-booth/applications?${params}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (response.ok) {
        const data = await response.json();
        setApplications(data);
      } else {
        throw new Error('Failed to fetch applications');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApproveClick = (application) => {
    setSelectedApplication(application);
    
    // Use vendor's requested start date if available, otherwise use current/next day
    let defaultDate;
    if (application.startDate) {
      defaultDate = new Date(application.startDate).toISOString().split('T')[0];
    } else if (userRole === 'admin') {
      defaultDate = new Date().toISOString().split('T')[0];
    } else {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      defaultDate = tomorrow.toISOString().split('T')[0];
    }
    
    setStartDate(defaultDate);
    
    // Admins auto-submit, Events Office can choose
    if (userRole === 'admin') {
      submitApprovalWithDate(application._id, defaultDate);
    } else {
      setShowApproveModal(true);
    }
  };

  const submitApprovalWithDate = async (applicationId, dateToUse) => {
    setProcessingId(applicationId);
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/platform-booth/applications/${applicationId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          status: 'approved',
          startDate: dateToUse
        })
      });

      if (response.ok) {
        fetchApplications(); // Refresh list
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to approve application');
      }
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const submitApproval = async () => {
    if (!selectedApplication || !startDate) {
      alert('Please select a start date');
      return;
    }

    await submitApprovalWithDate(selectedApplication._id, startDate);
    setShowApproveModal(false);
    setSelectedApplication(null);
    setStartDate('');
  };

  const handleReject = (application) => {
    setSelectedApplication(application);
    setShowRejectModal(true);
    setRejectionReason('');
  };

  const submitRejection = async () => {
    if (!selectedApplication) return;

    setProcessingId(selectedApplication._id);
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/platform-booth/applications/${selectedApplication._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          status: 'rejected',
          rejectionReason: rejectionReason || undefined
        })
      });

      if (response.ok) {
        setShowRejectModal(false);
        setSelectedApplication(null);
        setRejectionReason('');
        fetchApplications(); // Refresh list
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to reject application');
      }
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const confirmPlatformPayment = async (applicationId) => {
    if (!window.confirm('Confirm that payment has been received for this application?')) return;

    try {
      setProcessingId(applicationId);
      const token = getToken();
      const res = await fetch(`${API_BASE}/platform-booth/applications/${applicationId}/confirm-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || 'Failed to confirm payment');
      }

      // refresh
      fetchApplications();
    } catch (err) {
      alert(err.message || 'Confirm payment failed');
    } finally {
      setProcessingId(null);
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

  const pendingApplications = applications.filter(app => app.status === 'pending');
  const approvedApplications = applications.filter(app => app.status === 'approved');
  const rejectedApplications = applications.filter(app => app.status === 'rejected');

  if (loading) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-200 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Platform Booth Applications</h1>
          <button 
            onClick={() => {
              // Fixed: Ensure proper navigation based on user role
              if (userRole === 'event_office') {
                navigate('/events-office/dashboard');
              } else if (userRole === 'admin') {
                navigate('/admin/dashboard');
              } else {
                // Fallback to the previous page if role is unclear
                navigate(-1);
              }
            }} 
            className="btn btn-ghost"
          >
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

        {/* Statistics */}
        <div className="stats shadow mb-6 w-full">
          <div className="stat">
            <div className="stat-title">Pending</div>
            <div className="stat-value text-warning">{pendingApplications.length}</div>
          </div>
          <div className="stat">
            <div className="stat-title">Approved</div>
            <div className="stat-value text-success">{approvedApplications.length}</div>
          </div>
          <div className="stat">
            <div className="stat-title">Rejected</div>
            <div className="stat-value text-error">{rejectedApplications.length}</div>
          </div>
        </div>

        {/* Filter */}
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <label className="label">
            <span className="label-text font-semibold">Filter by Status</span>
          </label>
          <select
            className="select select-bordered w-full max-w-xs"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        {/* Pending Applications */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Pending Applications ({pendingApplications.length})
          </h2>
          {pendingApplications.length === 0 ? (
            <p className="text-center py-8 text-gray-500">No pending applications</p>
          ) : (
            <div className="space-y-4">
              {pendingApplications.map((app) => (
                <div key={app._id} className="border border-gray-300 rounded-lg p-6 bg-yellow-50">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">
                        {app.vendorId?.companyName || app.vendorId?.email || 'Vendor'}
                      </h3>
                      <p className="text-sm text-gray-600">
                        Applied on {new Date(app.appliedAt).toLocaleDateString()}
                      </p>
                      {app.vendorId?.email && (
                        <p className="text-sm text-gray-600">Email: {app.vendorId.email}</p>
                      )}
                    </div>
                    <span className={`badge ${getStatusBadge(app.status)}`}>
                      {app.status.toUpperCase()}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                    <div>
                      <span className="font-semibold text-gray-700">Booth Size:</span>
                      <p className="text-gray-900">{app.boothSize}</p>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-700">Duration:</span>
                      <p className="text-gray-900">{app.duration} week(s)</p>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-700">Requested Start Date:</span>
                      <p className="text-gray-900">
                        {app.startDate ? new Date(app.startDate).toLocaleDateString() : 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-700">Location:</span>
                      <p className="text-gray-900">{app.location?.area || 'N/A'}</p>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-700">Coordinates:</span>
                      <p className="text-gray-900">X: {app.location?.coordinates?.x}, Y: {app.location?.coordinates?.y}</p>
                    </div>
                  </div>

                  {app.attendees && app.attendees.length > 0 && (
                    <div className="mb-4">
                      <span className="font-semibold text-gray-700">Attendees ({app.attendees.length}):</span>
                      <div className="bg-white rounded p-3 mt-2">
                        {app.attendees.map((attendee, idx) => (
                          <div key={idx} className="flex justify-between py-1 border-b border-gray-200 last:border-0">
                            <span className="text-gray-900">{attendee.name}</span>
                            <span className="text-gray-600">{attendee.email}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => handleReject(app)}
                      className="btn btn-error btn-sm"
                      disabled={processingId === app._id}
                    >
                      {processingId === app._id ? <span className="loading loading-spinner loading-sm"></span> : 'Reject'}
                    </button>
                    <button
                      onClick={() => handleApproveClick(app)}
                      className="btn btn-success btn-sm"
                      disabled={processingId === app._id}
                    >
                      {processingId === app._id ? <span className="loading loading-spinner loading-sm"></span> : 'Approve'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Approved Applications */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Approved Applications ({approvedApplications.length})
          </h2>
          {approvedApplications.length === 0 ? (
            <p className="text-center py-8 text-gray-500">No approved applications</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-zebra w-full">
                <thead>
                  <tr>
                    <th className="text-center">Vendor</th>
                    <th className="text-center">Email</th>
                    <th className="text-center">Duration</th>
                    <th className="text-center">Booth Size</th>
                    <th className="text-center">Location</th>
                    <th className="text-center">Payment</th>
                  </tr>
                </thead>
                <tbody>
                  {approvedApplications.map((app) => (
                    <tr key={app._id}>
                      <td className="text-center">{app.vendorId?.companyName || app.vendorId?.email || 'N/A'}</td>
                      <td className="text-center">{app.vendorId?.email || 'N/A'}</td>
                      <td className="text-center">{app.duration} week(s)</td>
                      <td className="text-center">{app.boothSize}</td>
                      <td className="text-center">{app.location?.area || 'N/A'}</td>
                      <td className="text-center">
                        {app.paymentStatus === 'paid' ? (
                          <div className="badge badge-success">✓ Paid{app.paidAt ? ` ${new Date(app.paidAt).toLocaleDateString()}` : ''}</div>
                        ) : (
                          <button
                            className="btn btn-sm btn-primary"
                            disabled={processingId === app._id}
                            onClick={() => confirmPlatformPayment(app._id)}
                          >
                            {processingId === app._id ? <span className="loading loading-spinner loading-sm"></span> : 'Confirm Payment'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Rejected Applications */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Rejected Applications ({rejectedApplications.length})
          </h2>
          {rejectedApplications.length === 0 ? (
            <p className="text-center py-8 text-gray-500">No rejected applications</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-zebra w-full">
                <thead>
                  <tr>
                    <th className="text-center">Vendor</th>
                    <th className="text-center">Email</th>
                    <th className="text-center">Duration</th>
                    <th className="text-center">Booth Size</th>
                    <th className="text-center">Reason</th>
                    <th className="text-center">Rejected Date</th>
                  </tr>
                </thead>
                <tbody>
                  {rejectedApplications.map((app) => (
                    <tr key={app._id}>
                      <td className="text-center">{app.vendorId?.companyName || app.vendorId?.email || 'N/A'}</td>
                      <td className="text-center">{app.vendorId?.email || 'N/A'}</td>
                      <td className="text-center">{app.duration} week(s)</td>
                      <td className="text-center">{app.boothSize}</td>
                      <td className="text-center">{app.rejectionReason || 'No reason provided'}</td>
                      <td className="text-center">{app.reviewedAt ? new Date(app.reviewedAt).toLocaleDateString() : 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Approve Modal */}
      {showApproveModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full mx-4">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Approve Application</h3>
            <p className="text-gray-600 mb-4">
              Approve application from <strong>{selectedApplication?.vendorId?.email}</strong>
            </p>
            
            {selectedApplication?.startDate && (
              <div className="alert alert-info mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                <span>
                  Vendor requested: {new Date(selectedApplication.startDate).toLocaleDateString()}
                </span>
              </div>
            )}
            
            <div className="form-control mb-6">
              <label className="label">
                <span className="label-text font-semibold">Start Date {selectedApplication?.startDate ? '(Override if needed)' : '*'}</span>
              </label>
              <input
                type="date"
                className="input input-bordered"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                required
              />
              <label className="label">
                <span className="label-text-alt">
                  Duration: {selectedApplication?.duration} week(s) - 
                  End date will be automatically calculated
                </span>
              </label>
            </div>

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => {
                  setShowApproveModal(false);
                  setSelectedApplication(null);
                  setStartDate('');
                }}
                className="btn btn-ghost"
                disabled={processingId !== null}
              >
                Cancel
              </button>
              <button
                onClick={submitApproval}
                className="btn btn-success"
                disabled={processingId !== null || !startDate}
              >
                {processingId ? <span className="loading loading-spinner loading-sm"></span> : 'Approve Application'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full mx-4">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Reject Application</h3>
            <p className="text-gray-600 mb-4">
              Are you sure you want to reject the application from <strong>{selectedApplication?.vendorId?.email}</strong>?
            </p>
            
            <div className="form-control mb-6">
              <label className="label">
                <span className="label-text font-semibold">Rejection Reason (Optional)</span>
              </label>
              <textarea
                className="textarea textarea-bordered h-24"
                placeholder="Provide a reason for rejection..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setSelectedApplication(null);
                  setRejectionReason('');
                }}
                className="btn btn-ghost"
                disabled={processingId !== null}
              >
                Cancel
              </button>
              <button
                onClick={submitRejection}
                className="btn btn-error"
                disabled={processingId !== null}
              >
                {processingId ? <span className="loading loading-spinner loading-sm"></span> : 'Reject Application'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
