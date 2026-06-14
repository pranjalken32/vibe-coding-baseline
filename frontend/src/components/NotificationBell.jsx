import { useState, useEffect, useRef } from 'react';
import { api } from '../utils/api';

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  async function loadNotifications() {
    try {
      const res = await api.getNotifications();
      setNotifications(res.data);
      setUnreadCount(res.meta?.unreadCount || 0);
    } catch {
      // silent
    }
  }

  async function handleMarkAllRead() {
    try {
      await api.markAllNotificationsRead();
      loadNotifications();
    } catch {
      // silent
    }
  }

  async function handleMarkRead(id) {
    try {
      await api.markNotificationRead(id);
      loadNotifications();
    } catch {
      // silent
    }
  }

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setOpen(!open)}
        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px', position: 'relative', color: '#e5e7eb' }}
        aria-label="Notifications"
      >
        🔔
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute', top: '-4px', right: '-6px',
            background: '#ef4444', color: '#fff', borderRadius: '50%',
            fontSize: '11px', width: '18px', height: '18px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>
      {open && (
        <div style={{
          position: 'absolute', right: 0, top: '32px', width: '320px',
          background: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 100, maxHeight: '400px', overflow: 'auto',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', borderBottom: '1px solid #e5e7eb' }}>
            <strong style={{ fontSize: '14px' }}>Notifications</strong>
            {unreadCount > 0 && (
              <button onClick={handleMarkAllRead} style={{ fontSize: '12px', color: '#6366f1', background: 'none', border: 'none', cursor: 'pointer' }}>
                Mark all read
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <p style={{ padding: '16px', color: '#9ca3af', fontSize: '13px', textAlign: 'center' }}>No notifications</p>
          ) : (
            notifications.map((n) => (
              <div
                key={n._id}
                onClick={() => !n.read && handleMarkRead(n._id)}
                style={{
                  padding: '10px 12px', borderBottom: '1px solid #f3f4f6', cursor: 'pointer',
                  background: n.read ? '#fff' : '#f0f4ff',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: n.read ? 400 : 600 }}>{n.title}</div>
                <div style={{ fontSize: '12px', color: '#6b7280' }}>{n.message}</div>
                <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '4px' }}>{new Date(n.createdAt).toLocaleString()}</div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
