import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function NotificationsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');
  const API_BASE = '/api';

  async function load() {
    if (!token) {
      navigate('/login');
      return;
    }
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/notifications`, { 
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        if (res.status === 401) navigate('/login');
        return;
      }
      const data = await res.json();
      setItems(data.notifications || []);
    } catch (err) {
      console.error('Load notifications error', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function markAll() {
    if (!token) return;
    try {
      await fetch(`${API_BASE}/notifications/mark-all`, { 
        method: 'POST', 
        headers: { Authorization: `Bearer ${token}` }
      });
      load();
    } catch (err) {
      console.error('Mark all error', err);
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-center">
          <div className="loading loading-spinner loading-lg"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Notifications</h1>
        <div className="flex gap-2">
          <button onClick={() => navigate(-1)} className="btn btn-sm btn-ghost">Back</button>
          <button onClick={markAll} className="btn btn-sm btn-primary">Mark all as read</button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="text-gray-600 text-center py-8">No notifications</div>
      ) : (
        <div className="space-y-3">
          {items.map(n => (
            <div key={n._id} className={`p-4 rounded shadow-sm ${n.read ? 'bg-white' : 'bg-blue-50'} border`}>
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="font-medium">{n.message}</div>
                  <div className="text-xs text-gray-500 mt-1">
                    {new Date(n.createdAt).toLocaleString()}
                  </div>
                </div>
                {!n.read && <span className="badge badge-primary">New</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
