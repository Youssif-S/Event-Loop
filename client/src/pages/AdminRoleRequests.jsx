import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaArrowLeft, FaEnvelope, FaBan, FaTrash, FaCheckCircle, FaClock } from 'react-icons/fa';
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
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const result = await postJson(
        `${API}/role-requests/${requestId}/send`,
        { role: requestedRole },
        token
      );
      
      if (result.status === 200) {
        // Actually send the email using EmailJS
        const { verificationLink, recipient } = result.body;
        console.log('Sending email to:', recipient.email);
        console.log('Name:', recipient.name);
        console.log('Link:', verificationLink);
        
        const emailResult = await sendMail(recipient.name, recipient.email, verificationLink);
        console.log('Email result:', emailResult);
        
        if (emailResult.success) {
          setSuccessMessage('Verification email sent successfully!');
          setTimeout(() => setSuccessMessage(''), 3000);
          loadRequests(); // Reload to update status
        } else {
          setError(emailResult.error || 'Failed to send email');
          console.error('Email sending failed:', emailResult.error);
        }
      } else if (result.status === 401 || result.status === 403) {
        setError('Unauthorized. Redirecting to login...');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setError(result.body?.message || 'Failed to send verification email');
      }
    } catch (err) {
      setError(err.message || 'An error occurred');
    } finally {
      setProcessingId(null);
    }
  };

  const resendVerificationEmail = async (requestId) => {
    setProcessingId(requestId);
    setError('');
    setSuccessMessage('');
    
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const result = await postJson(
        `${API}/role-requests/${requestId}/resend`,
        {},
        token
      );
      
      if (result.status === 200) {
        // Actually send the email using EmailJS
        const { verificationLink, recipient } = result.body;
        console.log('Resending email to:', recipient.email);
        console.log('Name:', recipient.name);
        console.log('Link:', verificationLink);
        
        const emailResult = await sendMail(recipient.name, recipient.email, verificationLink);
        console.log('Email result:', emailResult);
        
        if (emailResult.success) {
          setSuccessMessage('Verification email resent successfully!');
          setTimeout(() => setSuccessMessage(''), 3000);
          loadRequests();
        } else {
          setError(emailResult.error || 'Failed to send email');
          console.error('Email sending failed:', emailResult.error);
        }
      } else if (result.status === 401 || result.status === 403) {
        setError('Unauthorized. Redirecting to login...');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setError(result.body?.message || 'Failed to resend verification email');
      }
    } catch (err) {
      setError(err.message || 'An error occurred');
    } finally {
      setProcessingId(null);
    }
  };

  const denyRequest = async (requestId) => {
    if (!confirm('Are you sure you want to deny this role request?')) return;
    
    setProcessingId(requestId);
    setError('');
    setSuccessMessage('');
    
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const result = await postJson(
        `${API}/role-requests/${requestId}/deny`,
        {},
        token
      );
      
      if (result.status === 200) {
        setSuccessMessage('Request denied');
        setTimeout(() => setSuccessMessage(''), 3000);
        loadRequests();
      } else if (result.status === 401 || result.status === 403) {
        setError('Unauthorized. Redirecting to login...');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setError(result.body?.message || 'Failed to deny request');
      }
    } catch (err) {
      setError(err.message || 'An error occurred');
    } finally {
      setProcessingId(null);
    }
  };

  const deleteRequest = async (requestId) => {
    if (!confirm('Are you sure you want to delete this request?')) return;
    
    setProcessingId(requestId);
    setError('');
    setSuccessMessage('');
    
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const result = await deleteJson(
        `${API}/role-requests/${requestId}`,
        token
      );
      
      if (result.status === 200) {
        setSuccessMessage('Request deleted');
        setTimeout(() => setSuccessMessage(''), 3000);
        loadRequests();
      } else if (result.status === 401 || result.status === 403) {
        setError('Unauthorized. Redirecting to login...');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setError(result.body?.message || 'Failed to delete request');
      }
    } catch (err) {
      setError(err.message || 'An error occurred');
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: FaClock, text: 'Pending Review' },
      email_sent: { color: 'bg-blue-100 text-blue-800', icon: FaEnvelope, text: 'Email Sent' },
      completed: { color: 'bg-green-100 text-green-800', icon: FaCheckCircle, text: 'Completed' },
      denied: { color: 'bg-red-100 text-red-800', icon: FaBan, text: 'Denied' },
    };
    const badge = badges[status] || badges.pending;
    const Icon = badge.icon;
    
    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${badge.color}`}>
        <Icon className="mr-1" /> {badge.text}
      </span>
    );
  };

  const getRoleBadge = (role) => {
    const colors = {
      staff: 'bg-yellow-100 text-yellow-800',
      ta: 'bg-green-100 text-green-800',
      professor: 'bg-blue-100 text-blue-800',
    };
    return colors[role] || 'bg-gray-100 text-gray-800';
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-primary"></div>
          <p className="mt-4 text-gray-600">Loading role requests...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/admin/dashboard')}
            className="btn btn-ghost gap-2 mb-4"
          >
            <FaArrowLeft /> Back to Dashboard
          </button>
          <h1 className="text-4xl font-bold text-gray-900">Role Requests</h1>
          <p className="text-lg text-gray-600 mt-2">
            Review and approve role change requests from users
          </p>
        </div>

        {/* Messages */}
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

        {successMessage && (
          <div className="alert alert-success shadow-lg mb-6">
            <div>
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current flex-shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{successMessage}</span>
            </div>
          </div>
        )}

        {/* Requests Table */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table w-full">
              <thead className="bg-green-600 text-white">
                <tr>
                  <th>User</th>
                  <th className="text-center">Email</th>
                  <th className="text-center">Requested Role</th>
                  <th className="text-center">Status</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center py-8 text-gray-500">
                      No role requests found
                    </td>
                  </tr>
                ) : (
                  requests.map((request) => (
                    <tr key={request.id} className="hover">
                      <td>
                        <div className="font-bold">
                          {request.user?.firstName} {request.user?.lastName}
                        </div>
                        <div className="text-sm text-gray-500">{request.user?.uniId}</div>
                      </td>
                      <td className="text-center">{request.user?.email}</td>
                      <td className="text-center">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getRoleBadge(request.requestedRole)}`}>
                          {request.requestedRole}
                        </span>
                      </td>
                      <td className="text-center">{getStatusBadge(request.status)}</td>
                      <td className="text-center">
                        <div className="flex gap-2 justify-center">
                          {request.status === 'pending' && (
                            <>
                              <button
                                onClick={() => sendVerificationEmail(request.id, request.requestedRole)}
                                disabled={processingId === request.id}
                                className="btn btn-sm btn-primary"
                                title="Send Verification Email"
                              >
                                {processingId === request.id ? (
                                  <span className="loading loading-spinner loading-sm"></span>
                                ) : (
                                  <>
                                    <FaEnvelope className="mr-1" /> Send Email
                                  </>
                                )}
                              </button>
                              <button
                                onClick={() => denyRequest(request.id)}
                                disabled={processingId === request.id}
                                className="btn btn-sm btn-error"
                                title="Deny Request"
                              >
                                {processingId === request.id ? (
                                  <span className="loading loading-spinner loading-sm"></span>
                                ) : (
                                  <>
                                    <FaBan className="mr-1" /> Deny
                                  </>
                                )}
                              </button>
                            </>
                          )}
                          {request.status === 'email_sent' && (
                            <button
                              onClick={() => resendVerificationEmail(request.id)}
                              disabled={processingId === request.id}
                              className="btn btn-sm btn-info"
                              title="Resend Verification Email"
                            >
                              {processingId === request.id ? (
                                <span className="loading loading-spinner loading-sm"></span>
                              ) : (
                                <>
                                  <FaEnvelope className="mr-1" /> Resend Email
                                </>
                              )}
                            </button>
                          )}
                          {(request.status === 'completed' || request.status === 'denied') && (
                            <button
                              onClick={() => deleteRequest(request.id)}
                              disabled={processingId === request.id}
                              className="btn btn-sm btn-ghost"
                              title="Delete Request"
                            >
                              {processingId === request.id ? (
                                <span className="loading loading-spinner loading-sm"></span>
                              ) : (
                                <>
                                  <FaTrash className="mr-1" /> Delete
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mt-8">
          <div className="bg-white p-6 rounded-xl shadow-md">
            <div className="text-3xl font-bold text-gray-900">
              {requests.length}
            </div>
            <div className="text-gray-600">Total Requests</div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-md">
            <div className="text-3xl font-bold text-yellow-600">
              {requests.filter(r => r.status === 'pending').length}
            </div>
            <div className="text-gray-600">Pending Review</div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-md">
            <div className="text-3xl font-bold text-blue-600">
              {requests.filter(r => r.status === 'email_sent').length}
            </div>
            <div className="text-gray-600">Email Sent</div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-md">
            <div className="text-3xl font-bold text-green-600">
              {requests.filter(r => r.status === 'completed').length}
            </div>
            <div className="text-gray-600">Completed</div>
          </div>
        </div>
      </div>
    </div>
  );
}