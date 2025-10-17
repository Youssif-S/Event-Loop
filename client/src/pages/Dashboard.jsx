import React, { useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import DashboardComponent from '../components/Dashboard';
import { API } from '../utils/api'; // + use auth API base

export default function Dashboard() {
  const navigate = useNavigate();
  const user = useMemo(() => {
    const s = localStorage.getItem('user') || sessionStorage.getItem('user');
    try { return s ? JSON.parse(s) : null; } catch { return null; }
  }, []);

  const handleLogout = async () => {
    // + call backend logout then clear storages
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      if (token) {
        await fetch(`${API}/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        });
      }
    } catch (_) {
      // ignore
    } finally {
      localStorage.removeItem('token'); localStorage.removeItem('user');
      sessionStorage.removeItem('token'); sessionStorage.removeItem('user');
      navigate('/login');
    }
  };

  const showAlert = (type, msg) => {
    // minimal inline alert fallback
    // replace with your toast system if available
    alert(`${type.toUpperCase()}: ${msg}`);
  };

  if (!user) {
    return (
      <div className="container mx-auto py-20">
        <h2 className="text-2xl font-semibold mb-4">Not logged in</h2>
        <p>Please <Link to="/login" className="text-blue-600 underline">log in</Link> to view your dashboard.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-20">
      <DashboardComponent user={user} onLogout={handleLogout} showAlert={showAlert} />
    </div>
  );
}