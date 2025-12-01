import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaArrowLeft, FaCheck, FaTimes, FaEdit, 
  FaCalendarAlt, FaMapMarkerAlt, FaClock, FaUsers, 
  FaMoneyBillWave, FaUniversity, FaClipboardList, FaChalkboardTeacher, FaExclamationTriangle
} from 'react-icons/fa';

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
    setSelectedWorkshop(workshop);
    setRejectionReason('');
    setShowRejectModal(true);
  };

  const submitRejection = async () => {
    if (!selectedWorkshop) return;

    setProcessingId(selectedWorkshop._id);
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/events/${selectedWorkshop._id}/reject-workshop`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ reason: rejectionReason })
      });

      if (response.ok) {
        alert('Workshop rejected successfully!');
        setShowRejectModal(false);
        setSelectedWorkshop(null);
        fetchPendingWorkshops();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to reject workshop');
      }
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleRequestEdits = (workshop) => {
    setSelectedWorkshop(workshop);
    setEditFeedback('');
    setShowEditRequestModal(true);
  };

  const submitEditRequest = async () => {
    if (!selectedWorkshop) return;
    if (!editFeedback.trim()) {
      alert('Please provide feedback for the professor');
      return;
    }

    setProcessingId(selectedWorkshop._id);
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/events/${selectedWorkshop._id}/request-edits`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ feedback: editFeedback })
      });

      if (response.ok) {
        alert('Edit request sent to professor successfully!');
        setShowEditRequestModal(false);
        setSelectedWorkshop(null);
        fetchPendingWorkshops();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to send edit request');
      }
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
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex flex-col relative overflow-hidden">
      
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-teal-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
        <div className="absolute bottom-40 right-20 w-96 h-96 bg-emerald-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-7xl relative z-20">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-4 animate-fadeIn">
          <div>
            <div className="flex items-center gap-3 mb-2">
               <div className="p-2 bg-teal-100 rounded-xl text-teal-600">
                  <FaClipboardList size={24} />
               </div>
               <h1 className="text-4xl md:text-5xl font-black text-gray-900 bg-clip-text text-transparent bg-gradient-to-r from-teal-600 to-emerald-600 pb-2">
                 Pending Approvals
               </h1>
            </div>
            <p className="text-lg text-gray-600 font-medium">
              Review and manage workshop proposals from professors
            </p>
          </div>
          <button 
            onClick={() => navigate('/events-office/dashboard')} 
            className="flex items-center gap-2 px-5 py-3 text-gray-700 bg-white/80 backdrop-blur-sm rounded-xl shadow-sm hover:shadow-md hover:bg-white transition-all font-semibold"
          >
            <FaArrowLeft /> Back to Dashboard
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl mb-8 animate-shake text-red-700 font-medium">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="loading loading-spinner loading-lg text-teal-600 mb-4"></div>
            <p className="text-gray-500 font-medium">Loading pending workshops...</p>
          </div>
        ) : (
          <div className="space-y-8 animate-slideInUp">
            
            {/* Stats Overview */}
            <div className="bg-white/80 backdrop-blur-md rounded-2xl shadow-lg p-6 border border-white/20 inline-flex items-center gap-4">
              <div className="p-3 bg-yellow-100 text-yellow-700 rounded-xl">
                <FaExclamationTriangle size={24} />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-500 uppercase tracking-wide">Pending Review</p>
                <p className="text-3xl font-black text-gray-800">{workshops.length}</p>
              </div>
            </div>

            {workshops.length === 0 ? (
              <div className="text-center py-20 bg-white/60 backdrop-blur-lg rounded-3xl shadow-xl border border-white/40">
                <FaCheck className="mx-auto text-6xl text-teal-200 mb-4" />
                <h3 className="text-2xl font-bold text-gray-700 mb-2">All Caught Up!</h3>
                <p className="text-gray-500">There are no pending workshop requests at the moment.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-8">
                {workshops.map((workshop) => (
                  <div key={workshop._id} className="group bg-white rounded-2xl shadow-lg hover:shadow-2xl hover:shadow-teal-500/10 transform hover:-translate-y-1 transition-all duration-300 overflow-hidden border border-gray-100">
                    
                    {/* Header Strip */}
                    <div className="bg-gradient-to-r from-teal-500 to-emerald-500 p-6 text-white relative overflow-hidden">
                       <div className="absolute top-0 right-0 p-6 opacity-10 transform translate-x-4 -translate-y-4">
                          <FaChalkboardTeacher size={100} />
                       </div>
                       <div className="relative z-10 flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                               <span className="bg-white/20 backdrop-blur px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                                  Workshop
                               </span>
                               <span className="bg-yellow-400/90 text-yellow-900 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1">
                                  <FaClock size={10} /> Pending
                               </span>
                            </div>
                            <h3 className="text-2xl font-bold mb-1">{workshop.title}</h3>
                            <p className="opacity-90 flex items-center gap-2">
                               <FaChalkboardTeacher /> 
                               Proposed by: <span className="font-semibold">{workshop.createdBy?.name || workshop.createdBy?.email || 'Unknown'}</span>
                            </p>
                          </div>
                       </div>
                    </div>

                    {/* Content Body */}
                    <div className="p-6 md:p-8">
                      {/* Description */}
                      <div className="mb-8 bg-gray-50 rounded-xl p-5 border border-gray-100">
                        <p className="text-gray-700 leading-relaxed">{workshop.description || "No description provided."}</p>
                      </div>

                      {/* Info Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                        <div className="flex items-center gap-3">
                           <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600">
                              <FaMapMarkerAlt />
                           </div>
                           <div>
                              <p className="text-xs text-gray-500 font-bold uppercase">Location</p>
                              <p className="font-semibold text-gray-900">{workshop.location || 'Not specified'}</p>
                           </div>
                        </div>

                        <div className="flex items-center gap-3">
                           <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600">
                              <FaCalendarAlt />
                           </div>
                           <div>
                              <p className="text-xs text-gray-500 font-bold uppercase">Date & Time</p>
                              <p className="font-semibold text-gray-900">{formatDate(workshop.startAt)}</p>
                           </div>
                        </div>

                        <div className="flex items-center gap-3">
                           <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600">
                              <FaUniversity />
                           </div>
                           <div>
                              <p className="text-xs text-gray-500 font-bold uppercase">Faculty</p>
                              <p className="font-semibold text-gray-900">{workshop.facultyResponsible}</p>
                           </div>
                        </div>

                        <div className="flex items-center gap-3">
                           <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600">
                              <FaUsers />
                           </div>
                           <div>
                              <p className="text-xs text-gray-500 font-bold uppercase">Capacity</p>
                              <p className="font-semibold text-gray-900">{workshop.capacity} participants</p>
                           </div>
                        </div>

                        <div className="flex items-center gap-3">
                           <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600">
                              <FaMoneyBillWave />
                           </div>
                           <div>
                              <p className="text-xs text-gray-500 font-bold uppercase">Budget</p>
                              <p className="font-semibold text-gray-900">EGP {workshop.requiredBudget}</p>
                           </div>
                        </div>

                        <div className="flex items-center gap-3">
                           <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600">
                              <FaUniversity />
                           </div>
                           <div>
                              <p className="text-xs text-gray-500 font-bold uppercase">Funding</p>
                              <p className="font-semibold text-gray-900">{workshop.fundingSource}</p>
                           </div>
                        </div>
                      </div>

                      {/* Accordion-style Details */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                        {workshop.professors && workshop.professors.length > 0 && (
                          <div className="bg-white border border-gray-200 rounded-xl p-4">
                             <h4 className="text-sm font-bold text-gray-900 uppercase mb-3">Participating Professors</h4>
                             <div className="flex flex-wrap gap-2">
                                {workshop.professors.map((prof, idx) => (
                                  <span key={idx} className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-lg text-sm font-medium border border-indigo-100">
                                    {prof}
                                  </span>
                                ))}
                             </div>
                          </div>
                        )}

                        {workshop.extraResources && workshop.extraResources.length > 0 && (
                          <div className="bg-white border border-gray-200 rounded-xl p-4">
                             <h4 className="text-sm font-bold text-gray-900 uppercase mb-3">Requested Resources</h4>
                             <ul className="list-disc list-inside space-y-1">
                                {workshop.extraResources.map((resource, idx) => (
                                  <li key={idx} className="text-sm text-gray-700">{resource}</li>
                                ))}
                             </ul>
                          </div>
                        )}
                      </div>

                      {workshop.fullAgenda && (
                         <div className="mb-8">
                            <h4 className="text-sm font-bold text-gray-900 uppercase mb-3">Detailed Agenda</h4>
                            <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 text-sm text-gray-700 whitespace-pre-wrap font-mono">
                               {workshop.fullAgenda}
                            </div>
                         </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-gray-100">
                        <button
                          onClick={() => handleApprove(workshop._id)}
                          disabled={processingId === workshop._id}
                          className="btn flex-1 bg-gradient-to-r from-emerald-500 to-teal-600 text-white border-none hover:shadow-lg hover:-translate-y-0.5 transition-all rounded-xl h-12 text-lg font-bold"
                        >
                          {processingId === workshop._id ? (
                            <span className="loading loading-spinner loading-sm"></span>
                          ) : (
                            <><FaCheck className="mr-2" /> Approve & Publish</>
                          )}
                        </button>

                        <button
                          onClick={() => handleRequestEdits(workshop)}
                          disabled={processingId === workshop._id}
                          className="btn flex-1 bg-white border-2 border-amber-400 text-amber-600 hover:bg-amber-50 hover:border-amber-500 rounded-xl h-12 text-lg font-bold"
                        >
                          <FaEdit className="mr-2" /> Request Edits
                        </button>

                        <button
                          onClick={() => handleReject(workshop)}
                          disabled={processingId === workshop._id}
                          className="btn flex-1 bg-white border-2 border-red-200 text-red-500 hover:bg-red-50 hover:border-red-400 rounded-xl h-12 text-lg font-bold"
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
        )}
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={() => setShowRejectModal(false)}></div>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg relative z-10 overflow-hidden animate-slideInUp">
             <div className="bg-red-50 p-6 border-b border-red-100">
                <h3 className="text-xl font-bold text-red-800 flex items-center gap-2">
                   <FaTimes className="text-red-600" /> Reject Workshop
                </h3>
             </div>
             <div className="p-6">
                <p className="text-gray-600 mb-4 font-medium">
                  Are you sure you want to reject <span className="font-bold text-gray-900">"{selectedWorkshop?.title}"</span>?
                </p>
                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">Rejection Reason (Optional)</span>
                  </label>
                  <textarea
                    className="textarea textarea-bordered w-full text-base rounded-xl border-2 border-gray-200 focus:border-red-500 focus:ring-4 focus:ring-red-500/10 min-h-[120px] p-4 transition-all"
                    placeholder="Explain why this workshop is being rejected..."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                  ></textarea>
                </div>
             </div>
             <div className="bg-gray-50 p-6 flex gap-3 justify-end">
                <button 
                   onClick={() => setShowRejectModal(false)}
                   className="btn btn-ghost text-gray-600 rounded-xl font-bold"
                   disabled={processingId}
                >
                   Cancel
                </button>
                <button 
                   onClick={submitRejection}
                   className="btn bg-red-600 hover:bg-red-700 text-white border-none rounded-xl font-bold px-6 shadow-lg shadow-red-500/30"
                   disabled={processingId}
                >
                   {processingId ? 'Processing...' : 'Confirm Rejection'}
                </button>
             </div>
          </div>
        </div>
      )}

      {/* Request Edits Modal */}
      {showEditRequestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" onClick={() => setShowEditRequestModal(false)}></div>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg relative z-10 overflow-hidden animate-slideInUp">
             <div className="bg-amber-50 p-6 border-b border-amber-100">
                <h3 className="text-xl font-bold text-amber-800 flex items-center gap-2">
                   <FaEdit className="text-amber-600" /> Request Edits
                </h3>
             </div>
             <div className="p-6">
                <p className="text-gray-600 mb-4 font-medium">
                  Provide feedback to the professor for <span className="font-bold text-gray-900">"{selectedWorkshop?.title}"</span>
                </p>
                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-bold text-gray-700 text-sm uppercase tracking-wide">Feedback <span className="text-red-500">*</span></span>
                  </label>
                  <textarea
                    className="textarea textarea-bordered w-full text-base rounded-xl border-2 border-gray-200 focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 min-h-[150px] p-4 transition-all"
                    placeholder="Describe what needs to be changed or improved..."
                    value={editFeedback}
                    onChange={(e) => setEditFeedback(e.target.value)}
                  ></textarea>
                </div>
             </div>
             <div className="bg-gray-50 p-6 flex gap-3 justify-end">
                <button 
                   onClick={() => setShowEditRequestModal(false)}
                   className="btn btn-ghost text-gray-600 rounded-xl font-bold"
                   disabled={processingId}
                >
                   Cancel
                </button>
                <button 
                   onClick={submitEditRequest}
                   className="btn bg-amber-500 hover:bg-amber-600 text-white border-none rounded-xl font-bold px-6 shadow-lg shadow-amber-500/30"
                   disabled={processingId || !editFeedback.trim()}
                >
                   {processingId ? 'Sending...' : 'Send Feedback'}
                </button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
}