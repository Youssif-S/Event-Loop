import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const API_BASE = 'http://localhost:4000/api';

// Helper function to get token from localStorage or sessionStorage
const getToken = () => {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
};

export default function AdminAccounts() {
  const navigate = useNavigate();
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentUserId, setCurrentUserId] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Create account form state
  const [newAccount, setNewAccount] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    role: 'event_office'
  });
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    // Get current user ID from token
    const token = getToken();
    if (!token) {
      console.log('[AdminAccounts] No token found, redirecting to login');
      navigate('/login');
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      console.log('[AdminAccounts] Decoded token payload:', payload);
      setCurrentUserId(payload.id || '');
      
      // Check if user is admin
      if (payload.role !== 'admin') {
        console.log('[AdminAccounts] User is not admin, role:', payload.role);
        navigate('/dashboard');
        return;
      }

      console.log('[AdminAccounts] User is admin, fetching accounts');
    } catch (e) {
      console.error('[AdminAccounts] Failed to decode token', e);
      navigate('/login');
      return;
    }

    fetchAccounts();
  }, [navigate]);

  const fetchAccounts = async () => {
    setLoading(true);
    setError('');
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/auth/admins`, {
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

      if (!response.ok) {
        throw new Error('Failed to fetch accounts');
      }

      const data = await response.json();
      setAccounts(data.users || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateError('');

    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/auth/admins`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(newAccount)
      });

      if (response.status === 401) {
        localStorage.removeItem('token');
        sessionStorage.removeItem('token');
        navigate('/login');
        return;
      }

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to create account');
      }

      // Success - reset form and reload accounts
      setNewAccount({
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        role: 'event_office'
      });
      setShowCreateModal(false);
      fetchAccounts();
    } catch (err) {
      setCreateError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteAccount = async (accountId, accountEmail) => {
    if (!window.confirm(`Are you sure you want to delete the account for ${accountEmail}? This action cannot be undone.`)) {
      return;
    }

    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/auth/admins/${accountId}`, {
        method: 'DELETE',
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

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || 'Failed to delete account');
      }

      // Reload accounts
      fetchAccounts();
    } catch (err) {
      alert('Delete failed: ' + err.message);
    }
  };

  const getRoleBadgeColor = (role) => {
    return role === 'admin' ? 'badge-error' : 'badge-info';
  };

  const getRoleLabel = (role) => {
    return role === 'event_office' ? 'Event Office' : 'Admin';
  };

  // Filter out current user from the list
  const displayAccounts = accounts.filter(account => account.id !== currentUserId);

  return (
    <div className="min-h-screen bg-base-200">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-4xl font-bold text-base-content mb-2">Admin Account Management</h1>
              <p className="text-base-content opacity-70">Manage admin and event office accounts</p>
            </div>
            <button
              className="btn btn-primary"
              onClick={() => setShowCreateModal(true)}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              Create Account
            </button>
          </div>
        </div>

        {error && (
          <div className="alert alert-error mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center min-h-[400px]">
            <span className="loading loading-spinner loading-lg"></span>
          </div>
        ) : (
          <div className="card bg-base-100 shadow-xl">
            <div className="card-body">
              <h2 className="card-title text-base-content mb-4">
                Admin & Event Office Accounts ({displayAccounts.length})
              </h2>

              {displayAccounts.length === 0 ? (
                <div className="text-center py-12">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-24 w-24 mx-auto text-base-content opacity-30 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <p className="text-xl text-base-content opacity-70 mb-2">No other accounts found</p>
                  <p className="text-base-content opacity-50">Create an admin or event office account to get started</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="table table-zebra w-full">
                    <thead>
                      <tr>
                        <th className="text-base-content w-1/4 text-center">Name</th>
                        <th className="text-base-content w-1/4 text-center">Email</th>
                        <th className="text-base-content w-1/6 text-center">Role</th>
                        <th className="text-base-content w-1/6 text-center">Status</th>
                        <th className="text-base-content w-1/6 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {displayAccounts.map((account) => (
                        <tr key={account.id}>
                          <td className="text-base-content text-center">
                            <div className="font-bold">
                              {account.firstName && account.lastName 
                                ? `${account.firstName} ${account.lastName}`
                                : account.firstName || account.email}
                            </div>
                          </td>
                          <td className="text-base-content opacity-80 text-center">{account.email}</td>
                          <td className="text-center">
                            <span className={`badge ${getRoleBadgeColor(account.role)}`}>
                              {getRoleLabel(account.role)}
                            </span>
                          </td>
                          <td className="text-center">
                            {account.isVerified ? (
                              <span className="badge badge-success">Verified</span>
                            ) : (
                              <span className="badge badge-warning">Unverified</span>
                            )}
                          </td>
                          <td className="text-center">
                            <button
                              className="btn btn-error btn-sm"
                              onClick={() => handleDeleteAccount(account.id, account.email)}
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-6">
          <button
            className="btn btn-ghost"
            onClick={() => navigate('/admin/dashboard')}
          >
            ← Back to Admin Dashboard
          </button>
        </div>
      </div>

      {/* Create Account Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-base-200">
          <div className="bg-white rounded-lg shadow-2xl border border-gray-300 p-8 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto relative">
            <button
              type="button"
              className="absolute top-4 right-4 btn btn-sm btn-circle btn-ghost text-2xl hover:bg-gray-200"
              onClick={() => {
                setShowCreateModal(false);
                setCreateError('');
                setNewAccount({
                  firstName: '',
                  lastName: '',
                  email: '',
                  password: '',
                  role: 'event_office'
                });
              }}
            >
              ✕
            </button>
            <h3 className="font-bold text-xl text-gray-900 mb-6">Create New Account</h3>
            
            <form onSubmit={handleCreateAccount}>
              <div className="form-control mb-4">
                <label className="label">
                  <span className="label-text font-semibold text-base-content">Role *</span>
                </label>
                <select
                  className="select select-bordered bg-base-100"
                  value={newAccount.role}
                  onChange={(e) => setNewAccount({ ...newAccount, role: e.target.value })}
                  required
                >
                  <option value="event_office">Event Office</option>
                  <option value="admin">Admin</option>
                </select>
                <label className="label">
                  <span className="label-text-alt text-base-content opacity-70">
                    Event Office can create/manage events. Admin has full access.
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold text-base-content">First Name</span>
                  </label>
                  <input
                    type="text"
                    className="input input-bordered bg-base-100"
                    value={newAccount.firstName}
                    onChange={(e) => setNewAccount({ ...newAccount, firstName: e.target.value })}
                    placeholder="John"
                  />
                </div>

                <div className="form-control">
                  <label className="label">
                    <span className="label-text font-semibold text-base-content">Last Name</span>
                  </label>
                  <input
                    type="text"
                    className="input input-bordered bg-base-100"
                    value={newAccount.lastName}
                    onChange={(e) => setNewAccount({ ...newAccount, lastName: e.target.value })}
                    placeholder="Doe"
                  />
                </div>
              </div>

              <div className="form-control mb-4">
                <label className="label">
                  <span className="label-text font-semibold text-base-content">Email *</span>
                </label>
                <input
                  type="email"
                  className="input input-bordered bg-base-100"
                  value={newAccount.email}
                  onChange={(e) => setNewAccount({ ...newAccount, email: e.target.value })}
                  required
                  placeholder="user@example.com"
                />
              </div>

              <div className="form-control mb-4">
                <label className="label">
                  <span className="label-text font-semibold text-base-content">Password *</span>
                </label>
                <input
                  type="password"
                  className="input input-bordered bg-base-100"
                  value={newAccount.password}
                  onChange={(e) => setNewAccount({ ...newAccount, password: e.target.value })}
                  required
                  minLength="6"
                  placeholder="Minimum 6 characters"
                />
                <label className="label">
                  <span className="label-text-alt text-base-content opacity-70">
                    Account will be immediately verified and usable
                  </span>
                </label>
              </div>

              {createError && (
                <div className="alert alert-error mb-4">
                  <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{createError}</span>
                </div>
              )}

              <div className="flex justify-end mt-6">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={creating}
                >
                  {creating ? <span className="loading loading-spinner"></span> : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
