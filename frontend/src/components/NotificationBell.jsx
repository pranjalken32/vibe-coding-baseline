import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function NotificationBell() {
  const { token } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  async function fetchUnreadCount() {
    try {
      const res = await fetch('/api/v1/notifications/unread-count', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) setUnreadCount(data.data.count);
    } catch (err) {
      console.error(err);
    }
  }

  async function fetchNotifications() {
    try {
      const res = await fetch('/api/v1/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) setNotifications(data.data);
    } catch (err) {
      console.error(err);
    }
  }

  async function markAsRead(id) {
    try {
      await fetch(`/api/v1/notifications/${id}/read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchNotifications();
      fetchUnreadCount();
    } catch (err) {
      console.error(err);
    }
  }

  function handleBellClick() {
    if (!showDropdown) fetchNotifications();
    setShowDropdown(!showDropdown);
  }

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button onClick={handleBellClick} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '20px', position: 'relative' }}>
        🔔
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute', top: '-5px', right: '-5px',
            background: 'red', color: 'white', borderRadius: '50%',
            width: '18px', height: '18px', fontSize: '11px',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {unreadCount}
          </span>
        )}
      </button>
      {showDropdown && (
        <div style={{
          position: 'absolute', right: 0, top: '30px',
          background: 'white', border: '1px solid #ddd', borderRadius: '8px',
          width: '300px', maxHeight: '400px', overflowY: 'auto',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 1000,
        }}>
          <div style={{ padding: '12px', borderBottom: '1px solid #eee', fontWeight: 'bold' }}>
            Notifications
          </div>
          {notifications.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#999' }}>
              No notifications
            </div>
          ) : (
            notifications.map(n => (
              <div
                key={n._id}
                onClick={() => !n.read && markAsRead(n._id)}
                style={{
                  padding: '10px 12px', borderBottom: '1px solid #f0f0f0',
                  background: n.read ? 'white' : '#f0f7ff', cursor: 'pointer',
                }}
              >
                <div style={{ fontSize: '13px' }}>{n.message}</div>
                <div style={{ fontSize: '11px', color: '#999', marginTop: '4px' }}>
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
