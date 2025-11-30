import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

const API_BASE = 'http://localhost:4000/api';

export default function EventsOfficeBazaarApplications() {
  const { bazaarId } = useParams();
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [bazaar, setBazaar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [qrLoading, setQrLoading] = useState({});
  const [qrStatus, setQrStatus] = useState({});

  useEffect(() => {
    fetchBazaarDetails();
    fetchApplications();
  }, [bazaarId]);

  const fetchBazaarDetails = async () => {
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const res = await fetch(`${API_BASE}/events/${bazaarId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setBazaar(data);
      }
    } catch (error) {
      console.error('Fetch bazaar error:', error);
    }
  };

  const fetchApplications = async () => {
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const res = await fetch(`${API_BASE}/bazaars/${bazaarId}/applications`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (res.ok) {
        const data = await res.json();
        setApplications(data);
      }
    } catch (error) {
      console.error('Fetch applications error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (applicationId) => {
    if (!window.confirm('Approve this application?')) return;

    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const res = await fetch(`${API_BASE}/bazaars/applications/${applicationId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: 'approved' })
      });

      if (res.ok) {
        alert('Application approved successfully!');
        fetchApplications();
      } else {
        const data = await res.json();
        alert(data.message || 'Failed to approve');
      }
    } catch (error) {
      console.error('Approve error:', error);
      alert('Error approving application');
    }
  };

  const handleRejectClick = (app) => {
    setSelectedApp(app);
    setRejectModalOpen(true);
  };

  const handleRejectSubmit = async () => {
    if (!rejectionReason.trim()) {
      alert('Please provide a rejection reason');
      return;
    }

    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const res = await fetch(`${API_BASE}/bazaars/applications/${selectedApp._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          status: 'rejected',
          rejectionReason 
        })
      });

      if (res.ok) {
        alert('Application rejected successfully!');
        setRejectModalOpen(false);
        setRejectionReason('');
        setSelectedApp(null);
        fetchApplications();
      } else {
        const data = await res.json();
        alert(data.message || 'Failed to reject');
      }
    } catch (error) {
      console.error('Reject error:', error);
      alert('Error rejecting application');
    }
  };

  const handleConfirmPayment = async (applicationId) => {
    if (!window.confirm('Confirm that payment has been received for this application?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      // Changed endpoint path
      const res = await fetch(`${API_BASE}/bazaar-applications/${applicationId}/confirm-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (res.ok) {
        const data = await res.json();
        alert(data.message || 'Payment confirmed successfully!');
        fetchApplications();
      } else {
        const data = await res.json();
        alert(data.message || 'Failed to confirm payment');
      }
    } catch (error) {
      console.error('Confirm payment error:', error);
      alert('Error confirming payment: ' + error.message);
    }
  };

  const handleGenerateQrCodes = async (applicationId) => {
    if (!window.confirm('Generate and email QR codes to the vendor?')) {
      return;
    }

    setQrLoading(prev => ({ ...prev, [applicationId]: true }));

    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const res = await fetch(`${API_BASE}/vendor-attendee-ids/bazaar/${applicationId}/generate-qr`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to generate QR codes');
      }

      setQrStatus(prev => ({
        ...prev,
        [applicationId]: {
          message: data.message,
          generated: data.generated,
          emailed: data.emailed,
          timestamp: new Date().toISOString()
        }
      }));

      alert(data.message || 'QR codes generated and emailed successfully');
    } catch (error) {
      console.error('Generate QR error:', error);
      alert(error.message || 'Error generating QR codes');
    } finally {
      setQrLoading(prev => ({ ...prev, [applicationId]: false }));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <span className="loading loading-spinner loading-lg"></span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="container mx-auto px-6 py-4">
          <button onClick={() => navigate(-1)} className="btn btn-ghost mb-2">
            ← Back
          </button>
          <h1 className="text-3xl font-bold text-gray-900">
            {bazaar?.title || 'Bazaar'} - Applications
          </h1>
          <p className="text-gray-600 mt-1">
            Manage vendor applications for this bazaar
          </p>
        </div>
      </div>

      {/* Applications List */}
      <div className="container mx-auto px-6 py-8">
        {applications.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-500">No applications yet</p>
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => (
              <div key={app._id} className="bg-white rounded-lg shadow p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold">
                      {app.vendorId?.name || app.vendorId?.firstName || 'Vendor'}
                    </h3>
                    <p className="text-sm text-gray-600">
                      {app.vendorId?.email}
                    </p>
                  </div>
                  <span className={`badge badge-lg ${
                    app.status === 'approved' ? 'badge-success' : 
                    app.status === 'pending' ? 'badge-warning' : 
                    'badge-error'
                  }`}>
                    {app.status.toUpperCase()}
                  </span>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                  <div>
                    <span className="text-sm font-semibold text-gray-700">Booth Size:</span>
                    <p className="text-gray-900">{app.boothSize}</p>
                  </div>
                  <div>
                    <span className="text-sm font-semibold text-gray-700">Attendees:</span>
                    <p className="text-gray-900">{app.attendees?.length || 0}</p>
                  </div>
                  <div>
                    <span className="text-sm font-semibold text-gray-700">Applied:</span>
                    <p className="text-gray-900">{new Date(app.appliedAt).toLocaleDateString()}</p>
                  </div>
                  {app.status === 'approved' && (
                    <div>
                      <span className="text-sm font-semibold text-gray-700">Payment:</span>
                      {app.paymentStatus === 'paid' ? (
                        <p className="text-success font-bold flex items-center gap-1">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          PAID
                        </p>
                      ) : (
                        <p className="text-warning font-bold">UNPAID</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Attendee Details */}
                <div className="mb-4">
                  <details className="collapse collapse-arrow bg-gray-50">
                    <summary className="collapse-title text-sm font-medium">
                      View Attendees ({app.attendees?.length || 0})
                    </summary>
                    <div className="collapse-content">
                      <div className="space-y-2">
                        {app.attendees?.map((attendee, idx) => (
                          <div key={idx} className="p-3 bg-white rounded border">
                            <p className="font-semibold">{attendee.name}</p>
                            <p className="text-sm text-gray-600">{attendee.email}</p>
                            <p className="text-xs text-gray-500 mt-1">
                              Phone: {attendee.phoneNumber || 'N/A'} • ID: {attendee.idType === 'passport' ? 'Passport' : 'National ID'} {attendee.idNumber || 'N/A'}
                            </p>
                            {attendee.notes && (
                              <p className="text-xs text-gray-500 mt-1">Notes: {attendee.notes}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </details>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-2">
                  {app.status === 'pending' && (
                    <>
                      <button
                        onClick={() => handleApprove(app._id)}
                        className="btn btn-success btn-sm"
                      >
                        ✓ Approve
                      </button>
                      <button
                        onClick={() => handleRejectClick(app)}
                        className="btn btn-error btn-sm"
                      >
                        ✕ Reject
                      </button>
                    </>
                  )}

                  {app.status === 'approved' && app.paymentStatus !== 'paid' && (
                    <button
                      onClick={() => handleConfirmPayment(app._id)}
                      className="btn btn-primary btn-sm"
                    >
                      💰 Confirm Payment
                    </button>
                  )}

                  {app.status === 'approved' && app.paymentStatus === 'paid' && (
                    <div className="flex flex-col gap-2 w-full">
                      <div className="alert alert-success py-2 px-4">
                        <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="text-sm">
                          Payment confirmed on {new Date(app.paidAt).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => handleGenerateQrCodes(app._id)}
                          className="btn btn-secondary btn-sm"
                          disabled={!!qrLoading[app._id]}
                        >
                          {qrLoading[app._id] ? 'Generating…' : 'Generate QR Codes'}
                        </button>
                      </div>
                      {qrStatus[app._id] && (
                        <div className="text-sm text-blue-600">
                          {qrStatus[app._id].message}
                          <br />
                          Last run: {new Date(qrStatus[app._id].timestamp).toLocaleString()}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Rejection Reason */}
                {app.status === 'rejected' && app.rejectionReason && (
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded">
                    <p className="text-sm font-semibold text-red-800">Rejection Reason:</p>
                    <p className="text-sm text-red-700 mt-1">{app.rejectionReason}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {rejectModalOpen && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg mb-4">Reject Application</h3>
            <p className="mb-2">
              Vendor: {selectedApp?.vendorId?.name || selectedApp?.vendorId?.email}
            </p>
            <div className="form-control">
              <label className="label">
                <span className="label-text">Rejection Reason *</span>
              </label>
              <textarea
                className="textarea textarea-bordered h-24"
                placeholder="Please provide a reason for rejection..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
              />
            </div>
            <div className="modal-action">
              <button
                onClick={() => {
                  setRejectModalOpen(false);
                  setRejectionReason('');
                  setSelectedApp(null);
                }}
                className="btn btn-ghost"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectSubmit}
                className="btn btn-error"
              >
                Reject Application
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
