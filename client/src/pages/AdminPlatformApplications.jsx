import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaBuilding, FaCheckCircle, FaTimesCircle, FaClock, FaMapMarkerAlt, FaCalendarAlt, FaUsers, FaMoneyBillWave, FaIdCard, FaDownload, FaEye, FaFileAlt, FaImage } from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function AdminPlatformApplications() {
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [filteredApplications, setFilteredApplications] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [processingId, setProcessingId] = useState(null);
  const [qrLoading, setQrLoading] = useState({});
  const [qrStatus, setQrStatus] = useState({});
  const [attendeeDocs, setAttendeeDocs] = useState({}); // Cache for attendee documents metadata
  const [loadingDocs, setLoadingDocs] = useState({});
  const [expandedDocs, setExpandedDocs] = useState({}); // Track which attendee doc sections are expanded
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  const getUserRole = () => {
    const token = getToken();
    if (!token) return null;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.role;
    } catch (e) {
      return null;
    }
  };

  const userRole = getUserRole();

  useEffect(() => {
    loadApplications();
  }, []);

  useEffect(() => {
    filterApplications();
  }, [applications, statusFilter]);

  const loadApplications = async () => {
    setIsLoading(true);
    setError('');
    
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/platform-booth/applications`, {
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
      setIsLoading(false);
    }
  };

  const filterApplications = () => {
    if (statusFilter === 'all') {
      setFilteredApplications(applications);
    } else {
      setFilteredApplications(applications.filter(app => app.status === statusFilter));
    }
  };

  const handleApprove = async (applicationId) => {
    setProcessingId(applicationId);
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/platform-booth/applications/${applicationId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'approved' })
      });

      if (response.ok) {
        loadApplications(); // Refresh list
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
        loadApplications(); // Refresh list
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

  // Note: Payment confirmation is done by the vendor, not by Events Office

  const handleGenerateQrCodes = async (applicationId) => {
    if (!window.confirm('Generate and email QR codes to the vendor and listed attendees?')) {
      return;
    }

    setQrLoading((prev) => ({ ...prev, [applicationId]: true }));

    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/vendor-attendee-ids/platform/${applicationId}/generate-qr`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to generate QR codes');
      }

      setQrStatus((prev) => ({
        ...prev,
        [applicationId]: {
          message: data.message,
          timestamp: new Date().toISOString()
        }
      }));

      alert(data.message || 'QR codes generated and emailed successfully.');
      loadApplications();
    } catch (err) {
      alert(err.message || 'Error generating QR codes');
    } finally {
      setQrLoading((prev) => ({ ...prev, [applicationId]: false }));
    }
  };

  // Fetch attendee documents metadata for an application
  const fetchAttendeeDocs = async (applicationId) => {
    if (attendeeDocs[applicationId]) return; // Already fetched

    setLoadingDocs(prev => ({ ...prev, [applicationId]: true }));
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/documents/attendee-ids/platform/${applicationId}`, {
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
    const url = `${API_BASE}/documents/attendee-ids/platform/${applicationId}/${attendeeId}/${documentId}?token=${token}`;
    window.open(url, '_blank');
  };

  // Download document
  const downloadDocument = async (applicationId, attendeeId, documentId, filename) => {
    try {
      const token = getToken();
      const response = await fetch(
        `${API_BASE}/documents/attendee-ids/platform/${applicationId}/${attendeeId}/${documentId}?download=true`,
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

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { color: 'badge-warning', icon: <FaClock />, text: 'PENDING' },
      approved: { color: 'badge-success', icon: <FaCheckCircle />, text: 'APPROVED' },
      rejected: { color: 'badge-error', icon: <FaTimesCircle />, text: 'REJECTED' }
    };
    const badge = badges[status] || badges.pending;
    return (
      <span className={`badge ${badge.color} badge-lg gap-2`}>
        {badge.icon} {badge.text}
      </span>
    );
  };

  const getPaymentBadge = (paymentStatus) => {
    if (paymentStatus === 'paid') {
      return <span className="badge badge-success gap-2"><FaCheckCircle /> PAID</span>;
    }
    return <span className="badge badge-warning gap-2"><FaClock /> UNPAID</span>;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex items-center justify-center">
        <div className="loading loading-spinner loading-lg text-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b-2 border-purple-200">
        <div className="container mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-gradient-to-br from-purple-500 to-indigo-600 p-4 rounded-xl shadow-lg">
                <FaBuilding className="text-3xl text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-800">Platform Booth Applications</h1>
                <p className="text-gray-600 mt-1">Manage vendor booth requests</p>
              </div>
            </div>
            <button
              onClick={() => {
                if (userRole === 'event_office') {
                  navigate('/events-office/dashboard');
                } else if (userRole === 'admin') {
                  navigate('/admin/dashboard');
                } else {
                  navigate(-1);
                }
              }}
              className="btn btn-circle btn-lg bg-gradient-to-br from-purple-500 to-indigo-600 border-0 text-white hover:scale-110 transition-transform"
            >
              <FaArrowLeft className="text-xl" />
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8 max-w-7xl">
        {error && (
          <div className="alert alert-error shadow-lg mb-6">
            <span>{error}</span>
          </div>
        )}

        {/* Simple Stats */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl shadow p-5">
            <div className="stat-value text-3xl text-yellow-600">{applications.filter(a => a.status === 'pending').length}</div>
            <div className="stat-title">Pending</div>
          </div>
          <div className="bg-white rounded-xl shadow p-5">
            <div className="stat-value text-3xl text-green-600">{applications.filter(a => a.status === 'approved').length}</div>
            <div className="stat-title">Approved</div>
          </div>
          <div className="bg-white rounded-xl shadow p-5">
            <div className="stat-value text-3xl text-red-600">{applications.filter(a => a.status === 'rejected').length}</div>
            <div className="stat-title">Rejected</div>
          </div>
          <div className="bg-white rounded-xl shadow p-5">
            <div className="stat-value text-3xl text-purple-600">{applications.length}</div>
            <div className="stat-title">Total</div>
          </div>
        </div>

        {/* Simple Tabs */}
        <div className="bg-white rounded-xl shadow p-1 mb-6 flex gap-2">
          <button 
            className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all ${statusFilter === 'all' ? 'bg-purple-600 text-white' : 'hover:bg-gray-100'}`}
            onClick={() => setStatusFilter('all')}
          >
            All ({applications.length})
          </button>
          <button 
            className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all ${statusFilter === 'pending' ? 'bg-yellow-500 text-white' : 'hover:bg-gray-100'}`}
            onClick={() => setStatusFilter('pending')}
          >
            Pending ({applications.filter(a => a.status === 'pending').length})
          </button>
          <button 
            className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all ${statusFilter === 'approved' ? 'bg-green-500 text-white' : 'hover:bg-gray-100'}`}
            onClick={() => setStatusFilter('approved')}
          >
            Approved ({applications.filter(a => a.status === 'approved').length})
          </button>
          <button 
            className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all ${statusFilter === 'rejected' ? 'bg-red-500 text-white' : 'hover:bg-gray-100'}`}
            onClick={() => setStatusFilter('rejected')}
          >
            Rejected ({applications.filter(a => a.status === 'rejected').length})
          </button>
        </div>

        {/* Applications List */}
        {filteredApplications.length === 0 ? (
          <div className="bg-white rounded-xl shadow-lg p-16 text-center">
            <FaBuilding className="text-6xl text-gray-300 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-gray-800 mb-2">No Applications</h3>
            <p className="text-gray-600">
              {statusFilter === 'all' ? 'No applications yet.' : `No ${statusFilter} applications.`}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredApplications.map((app) => (
              <div key={app._id} className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-shadow">
                {/* Simple Header */}
                <div className={`p-6 ${
                  app.status === 'pending' ? 'bg-yellow-50 border-l-4 border-yellow-500' :
                  app.status === 'approved' ? 'bg-green-50 border-l-4 border-green-500' :
                  'bg-red-50 border-l-4 border-red-500'
                }`}>
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="text-xl font-bold text-gray-800 mb-1">Platform Booth Application</h3>
                      <p className="text-gray-600">
                        <strong>Vendor:</strong> {app.vendorId?.companyName || app.vendorId?.email || 'Unknown'}
                      </p>
                    </div>
                    {getStatusBadge(app.status)}
                  </div>
                </div>

                {/* Clean Body */}
                <div className="p-6">
                  <div className="grid grid-cols-3 gap-6 mb-6">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Booth Size & Duration</p>
                      <p className="text-lg font-bold text-gray-800">{app.boothSize} • {app.duration} week{app.duration > 1 ? 's' : ''}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Location</p>
                      <p className="text-lg font-bold text-gray-800">{app.location?.area || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Timeline</p>
                      <p className="text-sm font-semibold text-gray-700">{formatDate(app.startDate)} - {formatDate(app.endDate)}</p>
                    </div>
                  </div>

                  {/* Vendor Documents Section */}
                  {app.vendorId && (
                    <div className="mb-6">
                      <p className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                        <FaFileAlt className="text-purple-500" /> Vendor Documents
                      </p>
                      <div className="bg-purple-50 p-3 rounded-lg border border-purple-200">
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => viewVendorDocument(app.vendorId._id, 'taxCard')}
                            className="btn btn-sm btn-outline btn-primary gap-2"
                          >
                            <FaEye /> View Tax Card
                          </button>
                          <button
                            onClick={() => downloadVendorDocument(app.vendorId._id, 'taxCard', 'tax-card.pdf')}
                            className="btn btn-sm btn-outline gap-2"
                          >
                            <FaDownload /> Download Tax Card
                          </button>
                          <button
                            onClick={() => viewVendorDocument(app.vendorId._id, 'logo')}
                            className="btn btn-sm btn-outline btn-secondary gap-2"
                          >
                            <FaImage /> View Logo
                          </button>
                          <button
                            onClick={() => downloadVendorDocument(app.vendorId._id, 'logo', 'company-logo.png')}
                            className="btn btn-sm btn-outline gap-2"
                          >
                            <FaDownload /> Download Logo
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Attendees */}
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm font-semibold text-gray-700">Attendees ({app.attendees?.length || 0})</p>
                      <button
                        onClick={() => toggleDocsSection(app._id)}
                        className="btn btn-xs btn-outline btn-primary gap-1"
                      >
                        <FaIdCard /> {expandedDocs[app._id] ? 'Hide ID Docs' : 'View ID Docs'}
                      </button>
                    </div>
                    <div className="space-y-2">
                      {app.attendees?.map((attendee, idx) => {
                        const docInfo = attendeeDocs[app._id]?.find(a => a._id === attendee._id);
                        return (
                          <div key={idx} className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                            <p className="font-semibold text-sm text-gray-800">{attendee.name}</p>
                            <p className="text-xs text-gray-600">{attendee.email}</p>
                            <p className="text-xs text-gray-500 mt-1">
                              Phone: {attendee.phoneNumber || 'N/A'} • ID: {attendee.idType === 'passport' ? 'Passport' : 'National ID'} {attendee.idNumber || 'N/A'}
                            </p>
                            {attendee.notes && (
                              <p className="text-xs text-gray-500 mt-1">Notes: {attendee.notes}</p>
                            )}
                            
                            {/* ID Documents Section */}
                            {expandedDocs[app._id] && (
                              <div className="mt-3 pt-3 border-t border-gray-200">
                                {loadingDocs[app._id] ? (
                                  <div className="flex items-center gap-2 text-gray-500 text-xs">
                                    <span className="loading loading-spinner loading-xs"></span> Loading documents...
                                  </div>
                                ) : docInfo?.idDocuments?.length > 0 ? (
                                  <div className="space-y-2">
                                    <p className="text-xs font-semibold text-gray-600 flex items-center gap-1">
                                      <FaIdCard className="text-green-500" /> ID Documents ({docInfo.idDocuments.length})
                                    </p>
                                    {docInfo.idDocuments.map((doc, docIdx) => (
                                      <div key={docIdx} className="flex items-center justify-between bg-white p-2 rounded border border-gray-200">
                                        <div className="flex-1 min-w-0">
                                          <p className="text-xs font-medium text-gray-700 truncate">{doc.filename}</p>
                                          <p className="text-xs text-gray-400">{doc.label || (docIdx === 0 ? 'Front' : 'Back')}</p>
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

                  {/* Payment */}
                  {app.status === 'approved' && (
                    <div className="bg-purple-50 rounded-lg p-4 mb-6">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="text-sm text-gray-600 mb-1">Payment Status</p>
                          {getPaymentBadge(app.paymentStatus)}
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-600">Amount</p>
                          <p className="text-2xl font-bold text-purple-700">{app.paymentAmount} EGP</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {['event_office', 'admin'].includes(userRole) && app.status === 'approved' && app.paymentStatus === 'paid' && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                      <p className="text-sm text-blue-700 mb-3">
                        Payment confirmed on {app.paidAt ? formatDate(app.paidAt) : 'N/A'}. Use the button below to email QR codes to the vendor and attendees.
                      </p>
                      <button
                        onClick={() => handleGenerateQrCodes(app._id)}
                        className="btn btn-secondary"
                        disabled={!!qrLoading[app._id]}
                      >
                        {qrLoading[app._id] ? 'Generating…' : 'Generate & Email QR Codes'}
                      </button>
                      {qrStatus[app._id] && (
                        <p className="text-xs text-blue-600 mt-2">
                          {qrStatus[app._id].message} — {new Date(qrStatus[app._id].timestamp).toLocaleString()}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Rejection Reason */}
                  {app.status === 'rejected' && app.rejectionReason && (
                    <div className="bg-red-50 rounded-lg p-4 mb-6">
                      <p className="text-sm font-semibold text-red-700 mb-1">Rejection Reason:</p>
                      <p className="text-gray-700">{app.rejectionReason}</p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-3">
                    {app.status === 'pending' && (
                      <>
                        <button
                          onClick={() => handleApprove(app._id)}
                          disabled={processingId === app._id}
                          className="btn btn-success flex-1"
                        >
                          {processingId === app._id ? <span className="loading loading-spinner"></span> : '✓ Approve'}
                        </button>
                        <button
                          onClick={() => handleReject(app)}
                          disabled={processingId === app._id}
                          className="btn btn-error flex-1"
                        >
                          {processingId === app._id ? <span className="loading loading-spinner"></span> : '✗ Reject'}
                        </button>
                      </>
                    )}
                    {app.status === 'approved' && app.paymentStatus !== 'paid' && (
                      <div className="alert alert-warning">
                        <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                        <span>Awaiting payment from vendor ({app.paymentAmount} EGP)</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Rejection Modal */}
        {showRejectModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full mx-4">
              <h3 className="text-2xl font-bold text-gray-900 mb-4">Reject Application</h3>
              <p className="text-gray-600 mb-4">
                Are you sure you want to reject the application from <strong>{selectedApplication?.vendorId?.companyName || selectedApplication?.vendorId?.email}</strong>?
              </p>
              
              <div className="form-control mb-6">
                <label className="label">
                  <span className="label-text font-semibold">Rejection Reason (Optional)</span>
                </label>
                <textarea
                  className="textarea textarea-bordered h-24"
                  placeholder="Provide a reason for rejection that will be shown to the vendor..."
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
    </div>
  );
}
