import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaUserCircle, FaBan, FaCheckCircle, FaArrowLeft, FaSearch, FaFilter } from 'react-icons/fa';
import { getJson, postJson, API } from '../utils/api';

export default function AdminUsers() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [processingUserId, setProcessingUserId] = useState(null);
  
  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [users, searchTerm, roleFilter, statusFilter]);

  const applyFilters = () => {
    let filtered = [...users];
    
    // Apply search filter
    if (searchTerm) {
      const search = searchTerm.toLowerCase().trim();
      filtered = filtered.filter(user => {
        // Combine first and last name for full name search
        const fullName = user.firstName && user.lastName 
          ? `${user.firstName} ${user.lastName}`.toLowerCase()
          : '';
        
        return (
          (user.firstName && user.firstName.toLowerCase().includes(search)) ||
          (user.lastName && user.lastName.toLowerCase().includes(search)) ||
          (fullName && fullName.includes(search)) ||
          (user.email && user.email.toLowerCase().includes(search)) ||
          (user.companyName && user.companyName.toLowerCase().includes(search)) ||
          (user.uniId && user.uniId.toLowerCase().includes(search))
        );
      });
    }
    
    // Apply role filter
    if (roleFilter !== 'all') {
      filtered = filtered.filter(user => user.role === roleFilter);
    }
    
    // Apply status filter
    if (statusFilter === 'active') {
      filtered = filtered.filter(user => !user.isBlocked);
    } else if (statusFilter === 'blocked') {
      filtered = filtered.filter(user => user.isBlocked);
    }
    
    setFilteredUsers(filtered);
  };

  const loadUsers = async () => {
    setIsLoading(true);
    setError('');
    
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const result = await getJson(`${API}/users`, token);
      
      if (result.status === 200) {
        setUsers(result.body.users || []);
      } else if (result.status === 401 || result.status === 403) {
        setError('Unauthorized. Redirecting to login...');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setError(result.body?.message || 'Failed to load users');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while loading users');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleUserStatus = async (userId, isCurrentlyBlocked) => {
    setError('');
    setSuccessMessage('');
    setProcessingUserId(userId);

    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const endpoint = isCurrentlyBlocked ? 'unblock' : 'block';
      const result = await postJson(`${API}/users/${userId}/${endpoint}`, {}, token);
      
      if (result.status === 200) {
        // Update the user in the local state
        setUsers(prevUsers =>
          prevUsers.map(user =>
            user.id === userId
              ? { ...user, isBlocked: !isCurrentlyBlocked }
              : user
          )
        );
        setSuccessMessage(result.body.message || 'User status updated successfully');
        setTimeout(() => setSuccessMessage(''), 3000);
      } else if (result.status === 401 || result.status === 403) {
        setError('Unauthorized. Redirecting to login...');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setError(result.body?.message || 'Failed to update user status');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while updating user status');
    } finally {
      setProcessingUserId(null);
    }
  };

  const verifyVendor = async (userId) => {
    setError('');
    setSuccessMessage('');
    setProcessingUserId(userId);

    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      const result = await postJson(`${API}/users/${userId}/verify-vendor`, {}, token);
      
      if (result.status === 200) {
        // Update the user in the local state
        setUsers(prevUsers =>
          prevUsers.map(user =>
            user.id === userId
              ? { ...user, isVerified: true }
              : user
          )
        );
        setSuccessMessage('Vendor verified successfully');
        setTimeout(() => setSuccessMessage(''), 3000);
      } else if (result.status === 401 || result.status === 403) {
        setError('Unauthorized. Redirecting to login...');
        setTimeout(() => navigate('/login'), 2000);
      } else {
        setError(result.body?.message || 'Failed to verify vendor');
      }
    } catch (err) {
      setError(err.message || 'An error occurred while verifying vendor');
    } finally {
      setProcessingUserId(null);
    }
  };

  const getRoleBadgeColor = (role) => {
    const colors = {
      admin: 'bg-red-100 text-red-800',
      event_office: 'bg-purple-100 text-purple-800',
      professor: 'bg-blue-100 text-blue-800',
      ta: 'bg-green-100 text-green-800',
      staff: 'bg-yellow-100 text-yellow-800',
      student: 'bg-gray-100 text-gray-800',
      vendor: 'bg-orange-100 text-orange-800',
    };
    return colors[role] || 'bg-gray-100 text-gray-800';
  };

  const getStatusBadge = (user) => {
    if (user.isBlocked) {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
          <FaBan className="mr-1" /> Blocked
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
        <FaCheckCircle className="mr-1" /> Active
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading loading-spinner loading-lg text-primary"></div>
          <p className="mt-4 text-gray-600">Loading users...</p>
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
          <h1 className="text-4xl font-bold text-gray-900">User Management</h1>
          <p className="text-lg text-gray-600 mt-2">
            View and manage all users in the system
          </p>
        </div>

        {/* Messages */}
        {error && (
          <div className="alert alert-error shadow-lg mb-6 animate-pulse">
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

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <FaFilter className="text-primary" />
            <h2 className="text-xl font-semibold">Filters & Search</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-medium">Search</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search by name, email, or ID..."
                  className="input input-bordered w-full pr-10"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <FaSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              </div>
            </div>

            {/* Role Filter */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-medium">Role</span>
              </label>
              <select
                className="select select-bordered w-full"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="all">All Roles</option>
                <option value="student">Student</option>
                <option value="admin">Admin</option>
                <option value="vendor">Vendor</option>
                <option value="event_office">Event Office</option>
                <option value="professor">Professor</option>
                <option value="ta">TA</option>
                <option value="staff">Staff</option>
              </select>
            </div>

            {/* Status Filter */}
            <div className="form-control">
              <label className="label">
                <span className="label-text font-medium">Status</span>
              </label>
              <select
                className="select select-bordered w-full"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="active">Active Only</option>
                <option value="blocked">Blocked Only</option>
              </select>
            </div>
          </div>

          {/* Results count */}
          <div className="mt-4 text-sm text-gray-600">
            Showing {filteredUsers.length} of {users.length} users
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table table-zebra w-full">
              <thead className="bg-primary text-primary-content">
                <tr>
                  <th className="text-center">User</th>
                  <th className="text-center">Email</th>
                  <th className="text-center">Role</th>
                  <th className="text-center">Status</th>
                  <th className="text-center">Verified</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-8 text-gray-500">
                      {users.length === 0 ? 'No users found' : 'No users match the current filters'}
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => (
                    <tr key={user.id} className="hover">
                      <td>
                        <div className="flex items-center space-x-3">
                          <FaUserCircle className="text-3xl text-gray-400" />
                          <div>
                            <div className="font-bold">
                              {user.firstName && user.lastName
                                ? `${user.firstName} ${user.lastName}`
                                : user.companyName || 'N/A'}
                            </div>
                            {user.uniId && (
                              <div className="text-sm text-gray-500">{user.uniId}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="text-center">{user.email}</td>
                      <td className="text-center">
                        <span className={`px-3 py-1 rounded-full text-sm font-medium ${getRoleBadgeColor(user.role)}`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="text-center">{getStatusBadge(user)}</td>
                      <td className="text-center">
                        {user.isVerified ? (
                          <span className="text-green-600">✓</span>
                        ) : (
                          <span className="text-red-600">✗</span>
                        )}
                      </td>
                      <td className="text-center">
                        {user.role === 'admin' ? (
                          <span className="text-gray-400 text-sm">Protected</span>
                        ) : (
                          <div className="flex gap-2 justify-center">
                            {/* Verify Vendor button - only show for unverified vendors */}
                            {user.role === 'vendor' && !user.isVerified && (
                              <button
                                onClick={() => verifyVendor(user.id)}
                                disabled={processingUserId === user.id}
                                className="btn btn-sm btn-info"
                                title="Verify Vendor"
                              >
                                {processingUserId === user.id ? (
                                  <span className="loading loading-spinner loading-sm"></span>
                                ) : (
                                  <>
                                    <FaCheckCircle className="mr-1" /> Verify
                                  </>
                                )}
                              </button>
                            )}
                            {/* Block/Unblock button */}
                            <button
                              onClick={() => toggleUserStatus(user.id, user.isBlocked)}
                              disabled={processingUserId === user.id}
                              className={`btn btn-sm ${
                                !user.isBlocked
                                  ? 'btn-error'
                                  : 'btn-success'
                              }`}
                            >
                              {processingUserId === user.id ? (
                                <span className="loading loading-spinner loading-sm"></span>
                              ) : !user.isBlocked ? (
                                <>
                                  <FaBan className="mr-1" /> Block
                                </>
                              ) : (
                                <>
                                  <FaCheckCircle className="mr-1" /> Unblock
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Summary */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-2xl font-bold text-gray-900">{users.length}</div>
            <div className="text-gray-600">Total Users</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-2xl font-bold text-green-600">
              {users.filter(u => !u.isBlocked).length}
            </div>
            <div className="text-gray-600">Active Users</div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <div className="text-2xl font-bold text-red-600">
              {users.filter(u => u.isBlocked).length}
            </div>
            <div className="text-gray-600">Blocked Users</div>
          </div>
        </div>
      </div>
    </div>
  );
}
