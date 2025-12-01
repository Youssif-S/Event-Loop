import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaChalkboardTeacher, 
  FaCalendarAlt, 
  FaMapMarkerAlt, 
  FaUsers, 
  FaExclamationTriangle, 
  FaTimesCircle, 
  FaCheckCircle, 
  FaEye, 
  FaEdit, 
  FaArrowLeft, 
  FaClock, 
  FaSpinner,
  FaInbox,
  FaWrench
} from 'react-icons/fa';

const API_BASE = 'http://localhost:4000/api';

export default function MyWorkshops() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [workshops, setWorkshops] = useState([]);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return navigate('/login');

    async function fetchWorkshops() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_BASE}/events/my-workshops`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.status === 401) {
          localStorage.removeItem('token');
          return navigate('/login');
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch');
        setWorkshops(data.workshops || []);
      } catch (err) {
        setError(err.message || 'Network error');
      } finally {
        setLoading(false);
      }
    }

    fetchWorkshops();
  }, [navigate]);

  const getStatusStyle = (status) => {
    switch (status) {
      case 'Accepted': return 'bg-green-100 text-green-800 border-green-200';
      case 'Rejected': return 'bg-red-100 text-red-800 border-red-200';
      case 'Pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Accepted': return <FaCheckCircle className="mr-1" />;
      case 'Rejected': return <FaTimesCircle className="mr-1" />;
      case 'Pending': return <FaClock className="mr-1" />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 py-12 px-4 sm:px-6 relative overflow-hidden">
      
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
        <div className="absolute bottom-40 right-20 w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
      </div>

      {/* Back Button */}
      <button
        onClick={() => navigate('/dashboard')}
        className="fixed top-6 right-6 btn btn-ghost btn-sm gap-2 z-50 hover:bg-white/80 transition-all duration-300 shadow-md rounded-xl"
      >
        <FaArrowLeft /> Back
      </button>

      <div className="max-w-4xl mx-auto relative z-10">
        
        {/* Header */}
        <div className="text-center mb-10 animate-fadeIn">
          <div className="inline-flex items-center justify-center p-3 bg-white rounded-2xl shadow-md mb-4 text-primary">
            <FaChalkboardTeacher size={32} />
          </div>
          <h1 className="text-4xl font-black text-gray-900 mb-2 bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary-dark">
            My Workshops
          </h1>
          <p className="text-lg text-gray-600 font-medium">
            Manage and track the status of your workshop proposals
          </p>
        </div>

        {loading && (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="loading loading-spinner loading-lg text-primary mb-4"></div>
            <p className="text-gray-500 font-medium">Loading your workshops...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-xl animate-shake shadow-sm mb-8">
            <div className="flex items-center gap-3">
              <FaTimesCircle className="text-red-500 text-xl" />
              <span className="text-red-700 font-bold">{error}</span>
            </div>
          </div>
        )}

        {!loading && !error && (
          <div className="space-y-6">
            
            {/* Empty State */}
            {workshops.length === 0 && (
              <div className="bg-white/80 backdrop-blur-md rounded-3xl shadow-xl p-12 text-center border border-white/20">
                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <FaInbox className="text-4xl text-gray-400" />
                </div>
                <h3 className="text-xl font-bold text-gray-800 mb-2">No Workshops Found</h3>
                <p className="text-gray-500 mb-8">You haven't created any workshops yet.</p>
                <button 
                  onClick={() => navigate('/events/workshop')}
                  className="btn bg-primary text-white hover:bg-primary-dark border-none rounded-xl px-8 shadow-lg shadow-primary/30"
                >
                  Create Your First Workshop
                </button>
              </div>
            )}

            {/* Workshop List */}
            {workshops.map((w, index) => {
              const status = w.pendingApproval || 'N/A';
              const needsRevision = w.needsRevision === true;
              const hasRejection = status === 'Rejected' && w.rejectionReason;
              
              return (
                <div 
                  key={w._id || w.id} 
                  className={`bg-white rounded-2xl shadow-lg border transition-all duration-300 hover:shadow-xl hover:-translate-y-1 overflow-hidden animate-slideInUp
                    ${needsRevision ? 'border-amber-400 ring-2 ring-amber-100' : 'border-gray-100'}`}
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="p-6 md:p-8">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-4">
                      <div className="flex-1">
                        <div className="flex items-center flex-wrap gap-2 mb-2">
                          <h2 className="text-2xl font-bold text-gray-800">{w.title}</h2>
                          
                          {/* Status Badge */}
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${getStatusStyle(status)}`}>
                            {getStatusIcon(status)}
                            {status}
                          </span>

                          {needsRevision && (
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200 animate-pulse">
                              <FaExclamationTriangle className="mr-1" />
                              Edits Requested
                            </span>
                          )}
                        </div>
                        
                        <p className="text-gray-600 mb-4 line-clamp-2">{w.description || 'No description provided.'}</p>
                        
                        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-500">
                          <div className="flex items-center gap-2">
                            <FaMapMarkerAlt className="text-primary/70" />
                            <span>{w.location}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <FaCalendarAlt className="text-primary/70" />
                            <span>{new Date(w.startAt).toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <FaClock className="text-primary/70" />
                            <span>{new Date(w.startAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          
                          {w.attendees && w.attendees.length > 0 && (
                            <div className="flex items-center gap-2 font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                              <FaUsers />
                              <span>{w.attendees.length} Attendee{w.attendees.length !== 1 ? 's' : ''}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Alerts Section */}
                    <div className="space-y-3">
                      {needsRevision && w.editFeedback && (
                        <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-xl">
                          <div className="flex items-start gap-3">
                            <FaWrench className="text-amber-600 mt-1 flex-shrink-0" />
                            <div>
                              <h3 className="font-bold text-amber-800 text-sm uppercase tracking-wide">Events Office Feedback</h3>
                              <p className="text-amber-900 text-sm mt-1">{w.editFeedback}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {hasRejection && (
                        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl">
                          <div className="flex items-start gap-3">
                            <FaTimesCircle className="text-red-600 mt-1 flex-shrink-0" />
                            <div>
                              <h3 className="font-bold text-red-800 text-sm uppercase tracking-wide">Rejection Reason</h3>
                              <p className="text-red-900 text-sm mt-1">{w.rejectionReason}</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Actions Toolbar */}
                    <div className="mt-6 pt-6 border-t border-gray-100 flex flex-wrap gap-3">
                      <button 
                        onClick={() => navigate(`/events/${w._id || w.id}`)}
                        className="btn btn-sm h-10 px-5 bg-white border border-gray-200 hover:border-primary hover:text-primary text-gray-700 rounded-xl shadow-sm hover:shadow-md transition-all font-semibold"
                      >
                        <FaEye className="mr-2" /> View Details
                      </button>
                      
                      <button 
                        onClick={() => navigate(`/events/${w._id || w.id}/edit`)}
                        className="btn btn-sm h-10 px-5 bg-white border border-gray-200 hover:border-primary hover:text-primary text-gray-700 rounded-xl shadow-sm hover:shadow-md transition-all font-semibold"
                      >
                        <FaEdit className="mr-2" /> Edit Workshop
                      </button>

                      {needsRevision && (
                        <button 
                          className="btn btn-sm h-10 px-5 bg-amber-500 hover:bg-amber-600 border-none text-white rounded-xl shadow-md hover:shadow-lg transition-all font-bold ml-auto"
                          // Logic note: kept as a visual button based on original file, 
                          // though typically this would link to edit.
                        >
                          <FaWrench className="mr-2" /> Address Feedback
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}