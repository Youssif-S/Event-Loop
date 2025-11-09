import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaCheck, FaTimes, FaEdit, FaCalendarAlt, FaMapMarkerAlt, FaClock, FaUsers } from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

// Helper function to get token
const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function EventsOfficePendingWorkshops() {
  const navigate = useNavigate();
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showEditRequestModal, setShowEditRequestModal] = useState(false);
  const [selectedWorkshop, setSelectedWorkshop] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [editFeedback, setEditFeedback] = useState('');

  useEffect(() => {
    fetchPendingWorkshops();
  }, []);

  const fetchPendingWorkshops = async () => {
    setLoading(true);
    setError('');

    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/events/pending-workshops`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.status === 401) {
        navigate('/login');
        return;
      }

      if (response.ok) {
        const data = await response.json();
        setWorkshops(data.workshops || []);
      } else {
        throw new Error('Failed to fetch pending workshops');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (workshopId) => {
    if (!window.confirm('Are you sure you want to approve this workshop? It will be published and visible to students.')) {
      return;
    }

    setProcessingId(workshopId);
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/events/${workshopId}/approve-workshop`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        alert('Workshop approved successfully!');
        fetchPendingWorkshops();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to approve workshop');
      }
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = (workshop) => {
    console.log('Opening reject modal for workshop:', workshop._id);
    setSelectedWorkshop(workshop);
    setRejectionReason('');
    setShowRejectModal(true);
  };

  const submitRejection = async () => {
    console.log('Submitting rejection for workshop:', selectedWorkshop?._id);
    if (!selectedWorkshop) return;

    setProcessingId(selectedWorkshop._id);
    try {
      const token = getToken();
      console.log('Sending rejection request...');
      const response = await fetch(`${API_BASE}/events/${selectedWorkshop._id}/reject-workshop`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ reason: rejectionReason })
      });

      console.log('Rejection response status:', response.status);
      if (response.ok) {
        alert('Workshop rejected successfully!');
        setShowRejectModal(false);
        setSelectedWorkshop(null);
        fetchPendingWorkshops();
      } else {
        const data = await response.json();
        console.error('Rejection failed:', data);
        alert(data.message || 'Failed to reject workshop');
      }
    } catch (err) {
      console.error('Rejection error:', err);
      alert('Error: ' + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleRequestEdits = (workshop) => {
    console.log('Opening request edits modal for workshop:', workshop._id);
    setSelectedWorkshop(workshop);
    setEditFeedback('');
    setShowEditRequestModal(true);
  };

  const submitEditRequest = async () => {
    console.log('Submitting edit request for workshop:', selectedWorkshop?._id);
    if (!selectedWorkshop) return;
    if (!editFeedback.trim()) {
      alert('Please provide feedback for the professor');
      return;
    }

    setProcessingId(selectedWorkshop._id);
    try {
      const token = getToken();
      console.log('Sending edit request...');
      const response = await fetch(`${API_BASE}/events/${selectedWorkshop._id}/request-edits`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ feedback: editFeedback })
      });

      console.log('Edit request response status:', response.status);
      if (response.ok) {
        alert('Edit request sent to professor successfully!');
        setShowEditRequestModal(false);
        setSelectedWorkshop(null);
        fetchPendingWorkshops();
      } else {
        const data = await response.json();
        console.error('Edit request failed:', data);
        alert(data.message || 'Failed to send edit request');
      }
    } catch (err) {
      console.error('Edit request error:', err);
      alert('Error: ' + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 to-green-50 flex items-center justify-center">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 via-green-50 to-emerald-50">
      {/* Header - Updated to match Revenue/Attendee Analytics style */}
      <div style={{
        background: "#ffffff",
        boxShadow: "0 2px 4px rgba(0, 0, 0, 0.1)",
        borderBottom: "3px solid #14b8a6",
        padding: "0",
      }}>
        <div className="container mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-5">
              <div style={{
                background: "linear-gradient(135deg, #14b8a6 0%, #0d9488 100%)",
                borderRadius: "16px",
                padding: "16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}>
                <FaCalendarAlt style={{ fontSize: "40px", color: "#ffffff" }} />
              </div>
              <div>
                <h1 style={{
                  fontSize: "32px",
                  fontWeight: "700",
                  color: "#0d9488",
                  margin: "0",
                  lineHeight: "1.2",
                  letterSpacing: "-0.5px",
                }}>
                  Pending Workshop Approvals
                </h1>
                <p style={{
                  fontSize: "16px",
                  fontWeight: "500",
                  color: "#14b8a6",
                  margin: "4px 0 0 0",
                  lineHeight: "1.4",
                }}>
                  Review and approve workshops submitted by professors
                </p>
              </div>
            </div>
            <button
              onClick={() => navigate('/events-office/dashboard')}
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #14b8a6 0%, #0d9488 100%)",
                border: "none",
                boxShadow: "0 2px 8px rgba(20, 184, 166, 0.3)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "all 0.2s ease",
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = "scale(1.05)";
                e.currentTarget.style.boxShadow = "0 4px 12px rgba(20, 184, 166, 0.4)";
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = "scale(1)";
                e.currentTarget.style.boxShadow = "0 2px 8px rgba(20, 184, 166, 0.3)";
              }}
              title="Back to Dashboard"
            >
              <FaArrowLeft style={{ fontSize: "24px", color: "#ffffff" }} />
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8">
        {error && (
          <div className="alert alert-error shadow-lg mb-6">
            <span>{error}</span>
          </div>
        )}

        {/* Statistics */}
        <div className="stats shadow mb-6 bg-white">
          <div className="stat">
            <div className="stat-title">Pending Workshops</div>
            <div className="stat-value text-yellow-600">{workshops.length}</div>
            <div className="stat-desc">Awaiting review</div>
          </div>
        </div>

        {/* Workshops List */}
        {workshops.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <FaCalendarAlt className="text-6xl text-gray-300 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-gray-700 mb-2">No Pending Workshops</h3>
            <p className="text-gray-500">All workshops have been reviewed!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {workshops.map((workshop) => (
              <div key={workshop._id} className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-shadow">
                {/* Header */}
                <div className="bg-gradient-to-r from-yellow-400 to-orange-400 p-6">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <h3 className="text-2xl font-bold text-white mb-2">{workshop.title}</h3>
                      <p className="text-white/90">
                        <strong>Professor:</strong> {workshop.createdBy?.name || workshop.createdBy?.email || 'Unknown'}
                      </p>
                    </div>
                    <span className="badge badge-warning badge-lg">PENDING</span>
                  </div>
                </div>

                {/* Body */}
                <div className="p-6">
                  {/* Description */}
                  {workshop.description && (
                    <div className="mb-4">
                      <p className="text-gray-700">{workshop.description}</p>
                    </div>
                  )}

                  {/* Details Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div className="flex items-start gap-2">
                      <FaMapMarkerAlt className="text-teal-500 mt-1" />
                      <div>
                        <p className="text-sm text-gray-600">Location</p>
                        <p className="font-semibold">{workshop.location || 'Not specified'}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-2">
                      <FaClock className="text-teal-500 mt-1" />
                      <div>
                        <p className="text-sm text-gray-600">Date & Time</p>
                        <p className="font-semibold">{formatDate(workshop.startAt)}</p>
                        {workshop.endAt && <p className="text-sm text-gray-500">to {formatDate(workshop.endAt)}</p>}
                      </div>
                    </div>

                    {workshop.facultyResponsible && (
                      <div>
                        <p className="text-sm text-gray-600">Faculty</p>
                        <p className="font-semibold">{workshop.facultyResponsible}</p>
                      </div>
                    )}

                    {workshop.capacity && (
                      <div className="flex items-start gap-2">
                        <FaUsers className="text-teal-500 mt-1" />
                        <div>
                          <p className="text-sm text-gray-600">Capacity</p>
                          <p className="font-semibold">{workshop.capacity} participants</p>
                        </div>
                      </div>
                    )}

                    {workshop.requiredBudget && (
                      <div>
                        <p className="text-sm text-gray-600">Budget</p>
                        <p className="font-semibold">EGP {workshop.requiredBudget}</p>
                      </div>
                    )}

                    {workshop.fundingSource && (
                      <div>
                        <p className="text-sm text-gray-600">Funding Source</p>
                        <p className="font-semibold">{workshop.fundingSource}</p>
                      </div>
                    )}
                  </div>

                  {/* Professors */}
                  {workshop.professors && workshop.professors.length > 0 && (
                    <div className="mb-4">
                      <p className="text-sm text-gray-600 mb-2">Participating Professors</p>
                      <div className="flex flex-wrap gap-2">
                        {workshop.professors.map((prof, idx) => (
                          <span key={idx} className="badge badge-info">{prof}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Agenda */}
                  {workshop.fullAgenda && (
                    <div className="mb-4">
                      <p className="text-sm text-gray-600 mb-2">Full Agenda</p>
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <p className="text-sm whitespace-pre-wrap">{workshop.fullAgenda}</p>
                      </div>
                    </div>
                  )}

                  {/* Extra Resources */}
                  {workshop.extraResources && workshop.extraResources.length > 0 && (
                    <div className="mb-6">
                      <p className="text-sm text-gray-600 mb-2">Extra Required Resources</p>
                      <ul className="list-disc list-inside space-y-1">
                        {workshop.extraResources.map((resource, idx) => (
                          <li key={idx} className="text-sm text-gray-700">{resource}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        console.log('Approve button clicked for workshop:', workshop._id);
                        handleApprove(workshop._id);
                      }}
                      disabled={processingId === workshop._id}
                      className="btn btn-success flex-1"
                    >
                      {processingId === workshop._id ? (
                        <span className="loading loading-spinner loading-sm"></span>
                      ) : (
                        <><FaCheck className="mr-2" /> Approve & Publish</>
                      )}
                    </button>

                    <button
                      onClick={() => {
                        console.log('Request Edits button clicked for workshop:', workshop._id);
                        handleRequestEdits(workshop);
                      }}
                      disabled={processingId === workshop._id}
                      className="btn btn-warning flex-1"
                    >
                      <FaEdit className="mr-2" /> Request Edits
                    </button>

                    <button
                      onClick={() => {
                        console.log('Reject button clicked for workshop:', workshop._id);
                        handleReject(workshop);
                      }}
                      disabled={processingId === workshop._id}
                      className="btn btn-error flex-1"
                    >
                      <FaTimes className="mr-2" /> Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            {/* Background overlay */}
            <div 
              className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" 
              onClick={() => {
                console.log('Backdrop clicked');
                setShowRejectModal(false);
                setSelectedWorkshop(null);
              }}
            ></div>

            {/* Modal panel */}
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full relative z-50">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Reject Workshop</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Are you sure you want to reject "{selectedWorkshop?.title}"?
                </p>
                
                <div className="form-control">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Rejection Reason (Optional)
                  </label>
                  <textarea
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                    rows="4"
                    placeholder="Explain why this workshop is being rejected..."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                  ></textarea>
                </div>
              </div>

              <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse gap-3">
                <button 
                  type="button"
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-red-600 text-base font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50"
                  onClick={() => {
                    console.log('Reject button clicked in modal');
                    submitRejection();
                  }}
                  disabled={processingId}
                >
                  {processingId ? 'Processing...' : 'Reject Workshop'}
                </button>
                <button 
                  type="button"
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:w-auto sm:text-sm"
                  onClick={() => {
                    console.log('Cancel button clicked');
                    setShowRejectModal(false);
                    setSelectedWorkshop(null);
                  }}
                  disabled={processingId}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Request Edits Modal */}
      {showEditRequestModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0">
            {/* Background overlay */}
            <div 
              className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" 
              onClick={() => {
                console.log('Backdrop clicked');
                setShowEditRequestModal(false);
                setSelectedWorkshop(null);
              }}
            ></div>

            {/* Modal panel */}
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full relative z-50">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Request Edits</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Provide feedback to the professor for "{selectedWorkshop?.title}"
                </p>
                
                <div className="form-control">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Feedback <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500"
                    rows="4"
                    placeholder="Describe what needs to be changed or improved..."
                    value={editFeedback}
                    onChange={(e) => setEditFeedback(e.target.value)}
                    required
                  ></textarea>
                  {!editFeedback.trim() && (
                    <p className="mt-1 text-xs text-gray-500">Please provide feedback to send this request</p>
                  )}
                </div>
              </div>

              <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse gap-3">
                <button 
                  type="button"
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-yellow-600 text-base font-medium text-white hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-yellow-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50"
                  onClick={() => {
                    console.log('Send Feedback button clicked in modal');
                    submitEditRequest();
                  }}
                  disabled={processingId || !editFeedback.trim()}
                >
                  {processingId ? 'Sending...' : 'Send Feedback'}
                </button>
                <button 
                  type="button"
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:w-auto sm:text-sm"
                  onClick={() => {
                    console.log('Cancel button clicked');
                    setShowEditRequestModal(false);
                    setSelectedWorkshop(null);
                  }}
                  disabled={processingId}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
