import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaGift, FaCheck, FaTimes, FaSpinner } from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

// Helper function to get token
const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function EventsOfficeLoyaltyApplications() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [filteredApplications, setFilteredApplications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('pending');
  const [processingId, setProcessingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(null);

  useEffect(() => {
    loadApplications();
  }, []);

  useEffect(() => {
    // Filter applications based on active tab
    const filtered = applications.filter(app => app.status === activeTab);
    setFilteredApplications(filtered);
  }, [activeTab, applications]);

  const loadApplications = async () => {
    setIsLoading(true);
    setError('');

    const token = getToken();
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/loyalty-program/applications`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        navigate('/login');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load applications');
      }

      setApplications(data.applications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApprove = async (id) => {
    if (!window.confirm('Are you sure you want to approve this loyalty program application?')) {
      return;
    }

    setProcessingId(id);
    const token = getToken();

    try {
      const response = await fetch(`${API_BASE}/loyalty-program/applications/${id}/approve`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to approve application');
      }

      // Update the application in state
      setApplications(prev => prev.map(app => 
        app._id === id ? data.application : app
      ));

      alert('Loyalty program application approved successfully!');
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (id) => {
    if (!rejectReason.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }

    setProcessingId(id);
    const token = getToken();

    try {
      const response = await fetch(`${API_BASE}/loyalty-program/applications/${id}/reject`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ reason: rejectReason })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to reject application');
      }

      // Update the application in state
      setApplications(prev => prev.map(app => 
        app._id === id ? data.application : app
      ));

      setShowRejectModal(null);
      setRejectReason('');
      alert('Loyalty program application rejected');
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: 'badge-warning',
      approved: 'badge-success',
      rejected: 'badge-error'
    };
    return `badge ${styles[status]} badge-lg`;
  };

  return (
    <div className="fixed inset-0 bg-green-50 overflow-auto">
      <div className="container mx-auto px-6 py-8 max-w-7xl min-h-screen">
        <button onClick={() => navigate('/events-office/dashboard')} className="btn btn-ghost mb-4 h-12 min-h-12 px-6">
          ← Back to Dashboard
        </button>

        {/* Header */}
        <div className="mb-8 flex items-center gap-3">
          <FaGift className="text-4xl text-green-600" />
          <div>
            <h1 className="text-4xl font-bold text-gray-900">Loyalty Program Applications</h1>
            <p className="text-gray-600 text-lg">Review and manage vendor loyalty program requests</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="tabs tabs-boxed mb-6 bg-white p-2 shadow-md">
          <button
            className={`tab tab-lg h-12 ${activeTab === 'pending' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('pending')}
          >
            Pending ({applications.filter(a => a.status === 'pending').length})
          </button>
          <button
            className={`tab tab-lg h-12 ${activeTab === 'approved' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('approved')}
          >
            Approved ({applications.filter(a => a.status === 'approved').length})
          </button>
          <button
            className={`tab tab-lg h-12 ${activeTab === 'rejected' ? 'tab-active' : ''}`}
            onClick={() => setActiveTab('rejected')}
          >
            Rejected ({applications.filter(a => a.status === 'rejected').length})
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="alert alert-error shadow-lg mb-6">
            <div>
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current flex-shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="flex justify-center items-center py-12">
            <FaSpinner className="animate-spin text-4xl text-green-600" />
          </div>
        )}

        {/* Applications List */}
        {!isLoading && filteredApplications.length === 0 && (
          <div className="bg-white rounded-2xl shadow-xl p-12 text-center">
            <FaGift className="text-6xl text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-600 mb-2">No {activeTab} applications</h3>
            <p className="text-gray-500">
              {activeTab === 'pending' 
                ? 'There are no pending loyalty program applications to review.' 
                : `No ${activeTab} applications found.`}
            </p>
          </div>
        )}

        {!isLoading && filteredApplications.length > 0 && (
          <div className="space-y-6">
            {filteredApplications.map((application) => (
              <div key={application._id} className="bg-white rounded-2xl shadow-xl overflow-hidden">
                <div className="p-6">
                  {/* Header */}
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-2xl font-bold text-gray-900 mb-1">
                        {application.companyName}
                      </h3>
                      <p className="text-gray-600">
                        Vendor: {application.vendor?.email || 'N/A'}
                      </p>
                      <p className="text-sm text-gray-500">
                        Submitted: {formatDate(application.createdAt)}
                      </p>
                    </div>
                    <span className={getStatusBadge(application.status)}>
                      {application.status.toUpperCase()}
                    </span>
                  </div>

                  {/* Application Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div className="bg-green-50 p-4 rounded-lg">
                      <label className="text-sm font-semibold text-gray-700 block mb-1">
                        Discount Rate
                      </label>
                      <p className="text-2xl font-bold text-green-600">
                        {application.discountRate}%
                      </p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg">
                      <label className="text-sm font-semibold text-gray-700 block mb-1">
                        Promo Code
                      </label>
                      <p className="text-xl font-mono font-bold text-gray-900">
                        {application.promoCode}
                      </p>
                    </div>
                  </div>

                  {/* Terms and Conditions */}
                  <div className="mb-6">
                    <label className="text-sm font-semibold text-gray-700 block mb-2">
                      Terms and Conditions
                    </label>
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <p className="text-gray-700 whitespace-pre-wrap">
                        {application.termsAndConditions}
                      </p>
                    </div>
                  </div>

                  {/* Review Info */}
                  {application.status !== 'pending' && (
                    <div className="border-t pt-4">
                      <p className="text-sm text-gray-600">
                        Reviewed by: {application.reviewedBy?.email || 'N/A'} on{' '}
                        {formatDate(application.reviewedAt)}
                      </p>
                      {application.status === 'rejected' && application.rejectionReason && (
                        <div className="mt-2 bg-red-50 p-3 rounded-lg">
                          <p className="text-sm font-semibold text-red-900 mb-1">
                            Rejection Reason:
                          </p>
                          <p className="text-sm text-red-800">{application.rejectionReason}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Action Buttons (only for pending) */}
                  {application.status === 'pending' && (
                    <div className="flex gap-4 justify-end mt-6 pt-6 border-t">
                      <button
                        onClick={() => {
                          setShowRejectModal(application._id);
                          setRejectReason('');
                        }}
                        className="btn btn-error gap-2 h-12 min-h-12 px-6"
                        disabled={processingId === application._id}
                      >
                        {processingId === application._id ? (
                          <FaSpinner className="animate-spin" />
                        ) : (
                          <>
                            <FaTimes />
                            Reject
                          </>
                        )}
                      </button>
                      <button
                        onClick={() => handleApprove(application._id)}
                        className="btn btn-success gap-2 h-12 min-h-12 px-6"
                        disabled={processingId === application._id}
                      >
                        {processingId === application._id ? (
                          <FaSpinner className="animate-spin" />
                        ) : (
                          <>
                            <FaCheck />
                            Approve
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Reject Modal */}
        {showRejectModal && (
          <div className="modal modal-open">
            <div className="modal-box max-w-2xl">
              <h3 className="font-bold text-2xl mb-4">Reject Loyalty Program Application</h3>
              <p className="text-gray-600 mb-4">
                Please provide a reason for rejecting this application. This will be visible to the vendor.
              </p>
              <textarea
                className="textarea textarea-bordered w-full h-32 text-base"
                placeholder="Enter rejection reason..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
              <div className="modal-action">
                <button
                  className="btn btn-ghost h-12 min-h-12 px-6"
                  onClick={() => {
                    setShowRejectModal(null);
                    setRejectReason('');
                  }}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-error h-12 min-h-12 px-6"
                  onClick={() => handleReject(showRejectModal)}
                  disabled={!rejectReason.trim() || processingId}
                >
                  {processingId ? <FaSpinner className="animate-spin" /> : 'Confirm Rejection'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
