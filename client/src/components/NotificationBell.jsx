import React, { useEffect, useState, useRef } from 'react';
import { FaBell } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [currentUser, setCurrentUser] = useState(null);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  const getToken = () => localStorage.getItem('token') || sessionStorage.getItem('token');
  const API_BASE = '/api';

  async function fetchCurrentUser() {
    const token = getToken();
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data.user);
      }
    } catch (err) {
      console.warn('Failed to fetch current user', err);
    }
  }

  async function fetchNotifications() {
    const token = getToken();
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/notifications`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) return;
      const data = await res.json();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (err) {
      // silent
      console.warn('Notifications fetch error', err);
    }
  }

  useEffect(() => {
    fetchCurrentUser();
    fetchNotifications();
    const id = setInterval(fetchNotifications, 30000); // 30s
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    function onDoc(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  async function markRead(notification) {
    const token = getToken();
    if (!token) return;
    try {
      await fetch(`${API_BASE}/notifications/mark-read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id: notification._id })
      });
      // optimistic update
      setNotifications(prev => prev.map(n => n._id === notification._id ? { ...n, read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - (notification.read ? 0 : 1)));
    } catch (err) {
      console.warn('markRead error', err);
    }
  }

  function onNotificationClick(n) {
    if (!n.read) markRead(n);
    setOpen(false);
    
    // Handle different notification types with smart routing
    if (n.type === 'loyalty_program_approved' || n.type === 'loyalty_program_application') {
      navigate('/loyalty-programs');
    } else if (n.eventId) {
      const eventId = n.eventId;
      
      // Smart routing based on user role and notification type
      if (currentUser?.role === 'professor' && 
          (n.type === 'workshop_rejected' || 
           n.type === 'workshop_edit_requested' || 
           n.type === 'workshop_status_update')) {
        // Professor receiving rejection/edit request -> go to edit page to resubmit
        navigate(`/events/${eventId}/edit`);
      } else if (currentUser?.role === 'professor' && n.type === 'workshop_accepted') {
        // Professor receiving acceptance -> go to detail page to view
        navigate(`/events/${eventId}`);
      } else if ((currentUser?.role === 'event_office' || currentUser?.role === 'admin') &&
                 (n.type === 'workshop_submitted' || n.type === 'workshop_resubmitted')) {
        // Event office receiving submission -> go to pending workshops page
        navigate('/events-office/pending-workshops');
      } else {
        // Default -> go to detail page
        navigate(`/events/${eventId}`);
      }
    }
  }

  const timeAgo = (iso) => {
    if (!iso) return '';
    const s = Math.floor((Date.now() - new Date(iso)) / 1000);
    if (s < 60) return 'Just now';
    if (s < 3600) return `${Math.floor(s/60)}m ago`;
    if (s < 86400) return `${Math.floor(s/3600)}h ago`;
    return new Date(iso).toLocaleDateString();
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => { setOpen(!open); if (!open) fetchNotifications(); }}
        aria-label="Notifications"
        className="btn btn-ghost btn-circle relative"
      >
        <FaBell className="text-xl" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 badge badge-sm badge-error text-white">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border z-50 max-h-96 overflow-hidden flex flex-col">
          <div className="p-3 border-b flex justify-between items-center bg-gray-50">
            <strong>Notifications</strong>
            <button
              onClick={() => {
                (async () => {
                  const token = getToken();
                  if (!token) return;
                  await fetch(`${API_BASE}/notifications/mark-all`, {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${token}` }
                  });
                  fetchNotifications();
                })();
              }}
              className="text-sm text-blue-600"
            >
              Mark all read
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-gray-500">No notifications</div>
            ) : notifications.map(n => (
              <div
                key={n._id}
                onClick={() => onNotificationClick(n)}
                className={`p-3 border-b cursor-pointer hover:bg-gray-50 ${!n.read ? 'bg-blue-50' : ''}`}
              >
                <div className="text-sm font-medium">{n.message}</div>
                <div className="text-xs text-gray-500 mt-1">{timeAgo(n.createdAt)}</div>
              </div>
            ))}
          </div>

          <div className="p-2 border-t bg-gray-50 text-center">
            <button 
              onClick={(e) => { 
                e.preventDefault();
                e.stopPropagation();
                setOpen(false); 
                navigate('/notifications'); 
              }} 
              className="text-sm text-blue-600 hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
