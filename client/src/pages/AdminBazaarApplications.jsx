import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { FaIdCard, FaDownload, FaEye, FaFileAlt, FaImage } from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

// Helper function to get token from localStorage or sessionStorage
const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function AdminBazaarApplications() {
  const { bazaarId } = useParams();
  const navigate = useNavigate();
  
  const [bazaar, setBazaar] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [attendeeDocs, setAttendeeDocs] = useState({}); // Cache for attendee documents metadata
  const [loadingDocs, setLoadingDocs] = useState({});
  const [expandedDocs, setExpandedDocs] = useState({}); // Track which attendee doc sections are expanded

  useEffect(() => {
    fetchBazaarAndApplications();
  }, [bazaarId]);

  const fetchBazaarAndApplications = async () => {
    setLoading(true);
    setError('');
    
    try {
      const token = getToken();
      
      // Fetch bazaar details
      const bazaarResponse = await fetch(`${API_BASE}/events/${bazaarId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (bazaarResponse.status === 401) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (bazaarResponse.ok) {
        const bazaarData = await bazaarResponse.json();
        setBazaar(bazaarData);
      }

      // Fetch applications
      const appsResponse = await fetch(`${API_BASE}/bazaars/${bazaarId}/applications`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (appsResponse.ok) {
        const appsData = await appsResponse.json();
        setApplications(appsData);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (applicationId) => {
    if (!window.confirm('Are you sure you want to approve this application?')) {
      return;
    }

    setProcessingId(applicationId);
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/bazaars/applications/${applicationId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'approved' })
      });

      if (response.ok) {
        fetchBazaarAndApplications(); // Refresh list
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
      const response = await fetch(`${API_BASE}/bazaars/applications/${selectedApplication._id}`, {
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
        fetchBazaarAndApplications(); // Refresh list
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

  const getStatusBadge = (status) => {
    const badges = {
      pending: 'badge-warning',
      approved: 'badge-success',
      rejected: 'badge-error'
    };
    return badges[status] || 'badge-ghost';
  };

  // Fetch attendee documents metadata for an application
  const fetchAttendeeDocs = async (applicationId) => {
    if (attendeeDocs[applicationId]) return; // Already fetched

    setLoadingDocs(prev => ({ ...prev, [applicationId]: true }));
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/documents/attendee-ids/bazaar/${applicationId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setAttendeeDocs(prev => ({ ...prev, [applicationId]: data.attendees }));
      }
    } catch (err) {
      console.error('Failed to fetch attendee documents:', err);
    } finally {
      setLoadingDocs(prev => ({ ...prev, [applicationId]: false }));
    }
  };

  // Toggle document section expansion
  const toggleDocsSection = (applicationId) => {
    const newExpanded = !expandedDocs[applicationId];
    setExpandedDocs(prev => ({ ...prev, [applicationId]: newExpanded }));
    
    if (newExpanded && !attendeeDocs[applicationId]) {
      fetchAttendeeDocs(applicationId);
    }
  };

  // View document in new tab
  const viewDocument = (applicationId, attendeeId, documentId) => {
    const token = getToken();
    const url = `${API_BASE}/documents/attendee-ids/bazaar/${applicationId}/${attendeeId}/${documentId}?token=${token}`;
    window.open(url, '_blank');
  };

  // Download document
  const downloadDocument = async (applicationId, attendeeId, documentId, filename) => {
    try {
      const token = getToken();
      const response = await fetch(
        `${API_BASE}/documents/attendee-ids/bazaar/${applicationId}/${attendeeId}/${documentId}?download=true`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
      }
    } catch (err) {
      console.error('Failed to download document:', err);
    }
  };

  // View vendor document (tax card or logo)
  const viewVendorDocument = (vendorId, documentType) => {
    const token = getToken();
    const url = `${API_BASE}/documents/vendor/${vendorId}/${documentType}?token=${token}`;
    window.open(url, '_blank');
  };

  // Download vendor document
  const downloadVendorDocument = async (vendorId, documentType, filename) => {
    try {
      const token = getToken();
      const response = await fetch(
        `${API_BASE}/documents/vendor/${vendorId}/${documentType}?download=true`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename || `${documentType}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
      }
    } catch (err) {
      console.error('Failed to download vendor document:', err);
    }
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
        <button onClick={() => navigate('/admin/events')} className="btn btn-ghost mb-4">
          ← Back to Events
        </button>

        {/* Bazaar Info */}
        {bazaar && (
          <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{bazaar.title}</h1>
            <p className="text-gray-600 mb-4">{bazaar.description}</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <span className="font-semibold text-gray-700">Date:</span>
                <p className="text-gray-600">
                  {bazaar.startAt ? new Date(bazaar.startAt).toLocaleDateString() : 'TBA'}
                </p>
              </div>
              <div>
                <span className="font-semibold text-gray-700">Location:</span>
                <p className="text-gray-600">{bazaar.location || 'TBA'}</p>
              </div>
              <div>
                <span className="font-semibold text-gray-700">Total Applications:</span>
                <p className="text-gray-600">{applications.length}</p>
              </div>
            </div>
          </div>
        )}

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

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                      <span className="font-semibold text-gray-700">Booth Size:</span>
                      <p className="text-gray-900">{app.boothSize}</p>
                    </div>
                    <div>
                      <span className="font-semibold text-gray-700">Number of Attendees:</span>
                      <p className="text-gray-900">{app.attendees?.length || 0}</p>
                    </div>
                  </div>

                  {/* Vendor Documents */}
                  {app.vendorId && (
                    <div className="mb-4">
                      <span className="font-semibold text-gray-700 flex items-center gap-2">
                        <FaFileAlt className="text-purple-500" /> Vendor Documents:
                      </span>
                      <div className="bg-purple-50 rounded p-3 mt-2 flex flex-wrap gap-2">
                        <button
                          onClick={() => viewVendorDocument(app.vendorId._id, 'taxCard')}
                          className="btn btn-sm btn-outline btn-primary gap-1"
                        >
                          <FaEye /> Tax Card
                        </button>
                        <button
                          onClick={() => downloadVendorDocument(app.vendorId._id, 'taxCard', 'tax-card.pdf')}
                          className="btn btn-sm btn-outline gap-1"
                        >
                          <FaDownload /> Download
                        </button>
                        <button
                          onClick={() => viewVendorDocument(app.vendorId._id, 'logo')}
                          className="btn btn-sm btn-outline btn-secondary gap-1"
                        >
                          <FaImage /> Logo
                        </button>
                        <button
                          onClick={() => downloadVendorDocument(app.vendorId._id, 'logo', 'logo.png')}
                          className="btn btn-sm btn-outline gap-1"
                        >
                          <FaDownload /> Download
                        </button>
                      </div>
                    </div>
                  )}

                  {app.attendees && app.attendees.length > 0 && (
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-gray-700">Attendee List:</span>
                        <button
                          onClick={() => toggleDocsSection(app._id)}
                          className="btn btn-xs btn-outline btn-primary gap-1"
                        >
                          <FaIdCard /> {expandedDocs[app._id] ? 'Hide ID Docs' : 'View ID Docs'}
                        </button>
                      </div>
                      <div className="bg-white rounded p-3 mt-2 space-y-3">
                        {app.attendees.map((attendee, idx) => {
                          const docInfo = attendeeDocs[app._id]?.find(a => a._id === attendee._id);
                          return (
                            <div key={idx} className="border-b border-gray-200 last:border-0 pb-3 last:pb-0">
                              <div className="flex justify-between py-1">
                                <span className="text-gray-900 font-medium">{attendee.name}</span>
                                <span className="text-gray-600">{attendee.email}</span>
                              </div>
                              <p className="text-xs text-gray-500">
                                Phone: {attendee.phoneNumber || 'N/A'} • ID: {attendee.idType === 'passport' ? 'Passport' : 'National ID'} {attendee.idNumber || 'N/A'}
                              </p>
                              
                              {/* ID Documents Section */}
                              {expandedDocs[app._id] && (
                                <div className="mt-2 pt-2 border-t border-gray-100">
                                  {loadingDocs[app._id] ? (
                                    <div className="flex items-center gap-2 text-gray-500 text-xs">
                                      <span className="loading loading-spinner loading-xs"></span> Loading...
                                    </div>
                                  ) : docInfo?.idDocuments?.length > 0 ? (
                                    <div className="space-y-1">
                                      <p className="text-xs font-semibold text-green-600 flex items-center gap-1">
                                        <FaIdCard /> ID Documents ({docInfo.idDocuments.length})
                                      </p>
                                      {docInfo.idDocuments.map((doc, docIdx) => (
                                        <div key={docIdx} className="flex items-center justify-between bg-gray-50 p-2 rounded text-xs">
                                          <div className="flex-1 min-w-0">
                                            <p className="font-medium text-gray-700 truncate">{doc.filename}</p>
                                            <p className="text-gray-400">{doc.label || (docIdx === 0 ? 'Front' : 'Back')}</p>
                                          </div>
                                          <div className="flex gap-1">
                                            <button
                                              onClick={() => viewDocument(app._id, attendee._id, doc._id)}
                                              className="btn btn-xs btn-ghost text-blue-600"
                                              title="View"
                                            >
                                              <FaEye />
                                            </button>
                                            <button
                                              onClick={() => downloadDocument(app._id, attendee._id, doc._id, doc.filename)}
                                              className="btn btn-xs btn-ghost text-green-600"
                                              title="Download"
                                            >
                                              <FaDownload />
                                            </button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-xs text-gray-400">No ID documents uploaded</p>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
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
                      onClick={() => handleApprove(app._id)}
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
                    <th className="text-center">Booth Size</th>
                    <th className="text-center">Attendees</th>
                    <th className="text-center">Applied Date</th>
                  </tr>
                </thead>
                <tbody>
                  {approvedApplications.map((app) => (
                    <tr key={app._id}>
                      <td className="text-center">{app.vendorId?.companyName || app.vendorId?.email || 'N/A'}</td>
                      <td className="text-center">{app.vendorId?.email || 'N/A'}</td>
                      <td className="text-center">{app.boothSize}</td>
                      <td className="text-center">{app.attendees?.length || 0}</td>
                      <td className="text-center">{new Date(app.appliedAt).toLocaleDateString()}</td>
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
