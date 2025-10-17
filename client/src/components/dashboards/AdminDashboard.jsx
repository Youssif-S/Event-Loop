import { useState, useEffect } from 'react';
import AdminPanel from '../AdminPanel';
import { postJson, getJson, API } from '../../utils/api';
import { sendMail } from '../../utils/email';

const getToken = () => localStorage.getItem('token') || sessionStorage.getItem('token');

export default function AdminDashboard({ user, onLogout, showAlert }) {
  const [adminData, setAdminData] = useState({ users: [], requests: [] });

  useEffect(() => {
    fetchAdminData();
  }, []);

  const safeRedirectLogin = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('user');
    window.location.href = '/login';
  };

  const fetchAdminData = async () => {
    await Promise.all([fetchAdmins(), fetchRoleRequests()]);
  };

  const fetchAdmins = async () => {
    const currentToken = getToken();
    const r = await getJson(API + '/admins', currentToken);
    if (r.status === 200) {
      setAdminData(prev => ({ ...prev, users: r.body.users || [] }));
    } else if (r.status === 401 || r.status === 403) {
      safeRedirectLogin();
    }
  };

  const fetchRoleRequests = async () => {
    const currentToken = getToken();
    const r = await getJson(API + '/role-requests', currentToken);
    if (r.status === 200) {
      setAdminData(prev => ({ ...prev, requests: r.body.requests || [] }));
    } else if (r.status === 401 || r.status === 403) {
      safeRedirectLogin();
    }
  };

  const handleLogout = async () => {
    try {
      const currentToken = getToken();
      if (currentToken) {
        await fetch(API + '/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${currentToken}` }
        });
      }
    } catch (_) {
      // ignore errors on logout
    } finally {
      safeRedirectLogin();
    }
  };

  const handleAdminAction = async (action, data) => {
    const currentToken = getToken();
    
    switch (action) {
      case 'refreshAdmins':
        await fetchAdmins();
        return true;
        
      case 'refreshRequests':
        await fetchRoleRequests();
        return true;
        
      case 'createAdmin':
        const r = await postJson(API + '/admins', data, currentToken);
        if (r.status === 201) {
          showAlert('success', 'Admin created');
          await fetchAdmins();
          return true;
        } else {
          showAlert('error', `Create failed: ${r.body?.message || JSON.stringify(r.body)}`);
          return false;
        }
        
      case 'deleteAdmin':
        if (!confirm('Delete this user?')) return false;
        const delR = await fetch(API + '/admins/' + data, { 
          method: 'DELETE', 
          headers: { 'Authorization': 'Bearer ' + currentToken } 
        });
        if (delR.status === 200) {
          showAlert('success', 'Deleted');
          await fetchAdmins();
          return true;
        } else {
          showAlert('error', 'Delete failed');
          return false;
        }
        
      case 'sendEmail':
        const role = data.selectedRole || data.requestedRole;
        if (!confirm(`Send verification email for role '${role}'?`)) return false;
        const emailR = await postJson(API + `/role-requests/${data.id}/send`, { role }, currentToken);
        if (emailR.status === 200) {
          const result = await sendMail(
            emailR.body.recipient.name,
            emailR.body.recipient.email,
            emailR.body.verificationLink
          );
          if (result.success) {
            showAlert('success', 'Verification email sent successfully!');
          } else {
            showAlert('error', `Failed to send email: ${result.error}`);
          }
          await fetchRoleRequests();
          return true;
        } else {
          showAlert('error', `Send failed: ${emailR.body?.message}`);
          return false;
        }

      case 'denyRequest':
        if (!confirm('Deny this role request?')) return false;
        const denyR = await postJson(API + `/role-requests/${data}/deny`, {}, currentToken);
        if (denyR.status === 200) {
          showAlert('success', 'Denied');
          await fetchRoleRequests();
          return true;
        } else {
          showAlert('error', `Deny failed: ${denyR.body?.message}`);
          return false;
        }

      case 'resendEmail':
        if (!confirm('Resend verification email?')) return false;
        const resendR = await postJson(API + `/role-requests/${data}/resend`, {}, currentToken);
        if (resendR.status === 200) {
          const result = await sendMail(
            resendR.body.recipient.name,
            resendR.body.recipient.email,
            resendR.body.verificationLink
          );
          if (result.success) {
            showAlert('success', 'Verification email resent successfully!');
          } else {
            showAlert('error', `Failed to resend email: ${result.error}`);
          }
          await fetchRoleRequests();
          return true;
        } else {
          showAlert('error', `Resend failed: ${resendR.body?.message}`);
          return false;
        }

      case 'deleteRequest':
        if (!confirm('Delete this role request permanently?')) return false;
        const delReqR = await fetch(API + `/role-requests/${data}`, { 
          method: 'DELETE', 
          headers: { 'Authorization': 'Bearer ' + currentToken } 
        });
        if (delReqR.status === 200) {
          showAlert('success', 'Deleted');
          await fetchRoleRequests();
          return true;
        } else {
          showAlert('error', 'Delete failed');
          return false;
        }
        
      default:
        return false;
    }
  };

  return (
    <div className="container">
      <div className="header">
        <h1>Admin Dashboard</h1>
        <div className="user-info">
          <span>Welcome, {user.firstName} {user.lastName}</span>
          <span className="role-badge">{user.role}</span>
          <button onClick={handleLogout} className="logout-btn">Logout</button>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="user-panel">
          <h3>Admin Profile</h3>
          <div className="profile-info">
            <p><strong>Name:</strong> {user.firstName} {user.lastName}</p>
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>Role:</strong> {user.role}</p>
          </div>
        </div>

        <AdminPanel
          adminData={adminData}
          onAdminAction={handleAdminAction}
        />
      </div>
    </div>
  );
}