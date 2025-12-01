import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  FaArrowLeft, FaEnvelope, FaBan, FaTrash, 
  FaCheckCircle, FaClock, FaIdCard, 
  FaUserTag, FaExclamationTriangle 
} from 'react-icons/fa';
import { getJson, postJson, deleteJson, API } from '../utils/api';
import { sendMail } from '../utils/email';

export default function AdminRoleRequests() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [processingId, setProcessingId] = useState(null);

  useEffect(() => {
    loadRequests();
  }, []);

  const loadRequests = async () => {
    setIsLoading(true);
    setError('');
    
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const result = await getJson(`${API}/role-requests`, token);
      
      if (result.status === 200) {
        setRequests(result.body.requests || []);
      } else if (result.status === 401 || result.status === 403) {
        setError('Unauthorized. Redirecting to login...');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setError(result.body?.message || 'Failed to load role requests');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while loading requests');
    } finally {
      setIsLoading(false);
    }
  };

  const sendVerificationEmail = async (requestId, requestedRole) => {
    setProcessingId(requestId);
    setError('');
    setSuccessMessage('');
    
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) { navigate('/login'); return; }

    try {
      const result = await postJson(`${API}/role-requests/${requestId}/send`, { role: requestedRole }, token);
      
      if (result.status === 200) {
        const { verificationLink, recipient } = result.body;
        const emailResult = await sendMail(recipient.name, recipient.email, verificationLink);
        
        if (emailResult.success) {
          setSuccessMessage('Verification email sent successfully!');
          setTimeout(() => setSuccessMessage(''), 3000);
          loadRequests();
        } else {
          setError(emailResult.error || 'Failed to send email');
        }
      } else {
        setError(result.body?.message || 'Failed to send verification email');
      }
    } catch (err) { setError(err.message); } 
    finally { setProcessingId(null); }
  };

  const resendVerificationEmail = async (requestId) => {
    setProcessingId(requestId);
    setError('');
    setSuccessMessage('');
    
    const token = localStorage.getItem('token');
    if (!token) { navigate('/login'); return; }

    try {
      const result = await postJson(`${API}/role-requests/${requestId}/resend`, {}, token);
      
      if (result.status === 200) {
        const { verificationLink, recipient } = result.body;
        const emailResult = await sendMail(recipient.name, recipient.email, verificationLink);
        
        if (emailResult.success) {
          setSuccessMessage('Verification email resent successfully!');
          setTimeout(() => setSuccessMessage(''), 3000);
          loadRequests();
        } else {
          setError(emailResult.error || 'Failed to send email');
        }
      } else {
        setError(result.body?.message || 'Failed to resend verification email');
      }
    } catch (err) { setError(err.message); } 
    finally { setProcessingId(null); }
  };

  const denyRequest = async (requestId) => {
    if (!confirm('Are you sure you want to deny this role request?')) return;
    setProcessingId(requestId);
    setError('');
    
    const token = localStorage.getItem('token');
    if (!token) { navigate('/login'); return; }

    try {
      const result = await postJson(`${API}/role-requests/${requestId}/deny`, {}, token);
      if (result.status === 200) {
        setSuccessMessage('Request denied');
        setTimeout(() => setSuccessMessage(''), 3000);
        loadRequests();
      } else { setError(result.body?.message || 'Failed to deny request'); }
    } catch (err) { setError(err.message); } 
    finally { setProcessingId(null); }
  };

  const deleteRequest = async (requestId) => {
    if (!confirm('Are you sure you want to delete this request?')) return;
    setProcessingId(requestId);
    setError('');
    
    const token = localStorage.getItem('token');
    if (!token) { navigate('/login'); return; }

    try {
      const result = await deleteJson(`${API}/role-requests/${requestId}`, token);
      if (result.status === 200) {
        setSuccessMessage('Request deleted');
        setTimeout(() => setSuccessMessage(''), 3000);
        loadRequests();
      } else { setError(result.body?.message || 'Failed to delete request'); }
    } catch (err) { setError(err.message); } 
    finally { setProcessingId(null); }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: FaClock, text: 'Pending Review' },
      email_sent: { color: 'bg-blue-100 text-blue-800 border-blue-200', icon: FaEnvelope, text: 'Email Sent' },
      completed: { color: 'bg-green-100 text-green-800 border-green-200', icon: FaCheckCircle, text: 'Completed' },
      denied: { color: 'bg-red-100 text-red-800 border-red-200', icon: FaBan, text: 'Denied' },
    };
    const badge = badges[status] || badges.pending;
    const Icon = badge.icon;
    
    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border ${badge.color}`}>
        <Icon /> {badge.text}
      </span>
    );
  };

  const getRoleColor = (role) => {
    const colors = {
      staff: 'text-amber-600 bg-amber-50',
      ta: 'text-emerald-600 bg-emerald-50',
      professor: 'text-blue-600 bg-blue-50',
    };
    return colors[role] || 'text-gray-600 bg-gray-50';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex flex-col relative overflow-hidden">
      
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-96 h-96 bg-blue-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float"></div>
        <div className="absolute bottom-40 right-20 w-96 h-96 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-float" style={{animationDelay: '2s'}}></div>
      </div>

      <div className="container mx-auto px-4 py-8 max-w-7xl relative z-10">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-10 gap-4 animate-fadeIn">
          <div>
            <h1 className="text-4xl md:text-5xl font-black text-gray-900 mb-2 bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary-dark pb-2">
              Role Requests
            </h1>
            <p className="text-lg text-gray-600 font-medium">
              Review and manage user role change applications
            </p>
          </div>
          <button
            onClick={() => navigate('/admin/dashboard')}
            className="flex items-center gap-2 px-5 py-3 text-gray-700 bg-white/80 backdrop-blur-sm rounded-xl shadow-sm hover:shadow-md hover:bg-white transition-all font-semibold"
          >
            <FaArrowLeft /> Back to Dashboard
          </button>
        </div>

        {/* Messages */}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl mb-6 animate-shake shadow-sm flex items-center gap-3">
            <FaExclamationTriangle className="text-red-500" />
            <span className="text-red-700 font-bold">{error}</span>
          </div>
        )}

        {successMessage && (
          <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-xl mb-6 shadow-sm flex items-center gap-3">
            <FaCheckCircle className="text-green-500" />
            <span className="text-green-700 font-bold">{successMessage}</span>
          </div>
        )}

        {/* Requests List */}
        {requests.length === 0 ? (
          <div className="bg-white/60 backdrop-blur rounded-3xl shadow-xl p-12 text-center border border-white/40">
            <FaUserTag className="mx-auto text-6xl text-gray-300 mb-4" />
            <h3 className="text-2xl font-bold text-gray-700 mb-2">No Requests Found</h3>
            <p className="text-gray-500">There are no pending role change requests at the moment.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-slideInUp">
            {requests.map((request) => (
              <div 
                key={request.id} 
                className="bg-white rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 flex flex-col"
              >
                {/* Header Strip */}
                <div className={`h-2 ${request.status === 'pending' ? 'bg-yellow-400' : request.status === 'completed' ? 'bg-green-500' : 'bg-blue-400'}`} />
                
                <div className="p-6 flex-1 flex flex-col">
                  {/* Status & ID */}
                  <div className="flex justify-between items-start mb-4">
                    {getStatusBadge(request.status)}
                    <span className="text-xs font-mono text-gray-400">ID: {request.id.substring(0, 8)}</span>
                  </div>

                  {/* User Info */}
                  <div className="flex items-start gap-4 mb-6">
                    <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 text-xl font-bold">
                      {(request.user?.firstName?.[0] || 'U')}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 leading-tight">
                        {request.user?.firstName} {request.user?.lastName}
                      </h3>
                      <p className="text-sm text-gray-500 mb-1">{request.user?.email}</p>
                      
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Requesting:</span>
                        <span className={`px-2 py-0.5 rounded-md text-xs font-bold uppercase ${getRoleColor(request.requestedRole)}`}>
                          {request.requestedRole}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Additional Details */}
                  <div className="bg-gray-50 rounded-xl p-4 mb-6 text-sm text-gray-600 space-y-2">
                    <div className="flex items-center gap-2">
                      <FaIdCard className="text-primary/70" />
                      <span className="font-semibold">Uni ID:</span> {request.user?.uniId || 'N/A'}
                    </div>
                  </div>

                  {/* Actions Footer - FIXED ALIGNMENT */}
                  <div className="mt-auto pt-4 border-t border-gray-100 flex flex-wrap gap-2">
                    {request.status === 'pending' && (
                      <>
                        <button
                          onClick={() => sendVerificationEmail(request.id, request.requestedRole)}
                          disabled={processingId === request.id}
                          className="btn btn-sm flex-1 bg-primary hover:bg-primary-focus text-white border-none rounded-lg flex items-center justify-center gap-2"
                        >
                          {processingId === request.id ? <span className="loading loading-spinner loading-xs"></span> : <><FaEnvelope /> Approve & Send</>}
                        </button>
                        <button
                          onClick={() => denyRequest(request.id)}
                          disabled={processingId === request.id}
                          className="btn btn-sm flex-1 bg-red-50 hover:bg-red-100 text-red-600 border-red-200 hover:border-red-300 rounded-lg flex items-center justify-center gap-2"
                        >
                          <FaBan /> Deny
                        </button>
                      </>
                    )}

                    {request.status === 'email_sent' && (
                      <button
                        onClick={() => resendVerificationEmail(request.id)}
                        disabled={processingId === request.id}
                        className="btn btn-sm w-full bg-blue-50 hover:bg-blue-100 text-blue-600 border-blue-200 hover:border-blue-300 rounded-lg flex items-center justify-center gap-2"
                      >
                        {processingId === request.id ? <span className="loading loading-spinner loading-xs"></span> : <><FaEnvelope /> Resend Verification</>}
                      </button>
                    )}

                    {(request.status === 'completed' || request.status === 'denied') && (
                      <button
                        onClick={() => deleteRequest(request.id)}
                        disabled={processingId === request.id}
                        className="btn btn-sm w-full btn-ghost text-gray-500 hover:text-red-500 rounded-lg flex items-center justify-center gap-2"
                      >
                        {processingId === request.id ? <span className="loading loading-spinner loading-xs"></span> : <><FaTrash /> Remove Request</>}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
          {[
            { label: 'Total Requests', value: requests.length, color: 'text-gray-900', bg: 'bg-white' },
            { label: 'Pending Review', value: requests.filter(r => r.status === 'pending').length, color: 'text-yellow-600', bg: 'bg-yellow-50' },
            { label: 'Email Sent', value: requests.filter(r => r.status === 'email_sent').length, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'Completed', value: requests.filter(r => r.status === 'completed').length, color: 'text-green-600', bg: 'bg-green-50' }
          ].map((stat, idx) => (
            <div key={idx} className={`rounded-2xl p-6 shadow-sm border border-gray-100 text-center ${stat.bg}`}>
              <div className={`text-3xl font-black ${stat.color} mb-1`}>{stat.value}</div>
              <div className="text-xs font-bold text-gray-500 uppercase tracking-wide">{stat.label}</div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}