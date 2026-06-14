import { useState, useEffect, useRef } from 'react';
import { api } from '../utils/api';

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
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

  async function markAsRead(id) {
    try {
      await api.markNotificationRead(id);
      loadNotifications();
    } catch {
      // silent
    }
  }

  async function markAllRead() {
    try {
      await api.markAllNotificationsRead();
      loadNotifications();
    } catch {
      // silent
    }
  }

  return (
    <div ref={dropdownRef} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px', position: 'relative', padding: '4px 8px' }}
        aria-label="Notifications"
      >
        🔔
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute', top: '-2px', right: '0', background: '#ef4444',
            color: '#fff', borderRadius: '50%', fontSize: '10px', width: '16px',
            height: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {showDropdown && (
        <div style={{
          position: 'absolute', right: 0, top: '100%', width: '320px', maxHeight: '400px',
          overflowY: 'auto', background: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 1000,
        }}>
          <div style={{ padding: '12px 16px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>Notifications</strong>
            {unreadCount > 0 && (
              <button onClick={markAllRead} style={{ fontSize: '12px', color: '#3b82f6', background: 'none', border: 'none', cursor: 'pointer' }}>
                Mark all read
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: '#9ca3af' }}>No notifications</div>
          ) : (
            notifications.slice(0, 10).map(n => (
              <div
                key={n._id}
                onClick={() => !n.read && markAsRead(n._id)}
                style={{
                  padding: '10px 16px', borderBottom: '1px solid #f3f4f6', cursor: 'pointer',
                  background: n.read ? '#fff' : '#eff6ff',
                }}
              >
                <div style={{ fontSize: '13px', fontWeight: n.read ? 'normal' : 'bold' }}>{n.title}</div>
                <div style={{ fontSize: '11px', color: '#6b7280', marginTop: '2px' }}>{n.message}</div>
                <div style={{ fontSize: '10px', color: '#9ca3af', marginTop: '4px' }}>
                  {new Date(n.createdAt).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
