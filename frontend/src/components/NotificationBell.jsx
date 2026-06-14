import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function NotificationBell() {
  const { token, user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);

  const fetchUnreadCount = async () => {
    try {
      const res = await fetch(`/api/v1/orgs/${user.orgId}/notifications/unread-count`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) setUnreadCount(data.data.count);
    } catch (err) {
      console.error('Failed to fetch unread count:', err);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch(`/api/v1/orgs/${user.orgId}/notifications?limit=10`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) setNotifications(data.data);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  };

  const markAsRead = async (id) => {
    try {
      await fetch(`/api/v1/orgs/${user.orgId}/notifications/${id}/read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark as read:', err);
    }
  };

  useEffect(() => {
    if (token && user?.orgId) {
      fetchUnreadCount();
      const interval = setInterval(fetchUnreadCount, 30000);
      return () => clearInterval(interval);
    }
  }, [token, user]);

  const handleBellClick = () => {
    setShowDropdown(!showDropdown);
    if (!showDropdown) fetchNotifications();
  };

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button onClick={handleBellClick} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem', position: 'relative' }}>
        🔔
        {unreadCount > 0 && (
          <span style={{ position: 'absolute', top: '-5px', right: '-5px', background: 'red', color: 'white', borderRadius: '50%', padding: '2px 6px', fontSize: '0.7rem' }}>
            {unreadCount}
          </span>
        )}
      </button>
      {showDropdown && (
        <div style={{ position: 'absolute', right: 0, top: '100%', width: '300px', background: 'white', border: '1px solid #ddd', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', zIndex: 1000, maxHeight: '400px', overflowY: 'auto' }}>
          <div style={{ padding: '12px', borderBottom: '1px solid #eee', fontWeight: 'bold' }}>Notifications</div>
          {notifications.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#888' }}>No notifications</div>
          ) : (
            notifications.map(n => (
              <div key={n._id} onClick={() => !n.read && markAsRead(n._id)} style={{ padding: '10px 12px', borderBottom: '1px solid #f0f0f0', background: n.read ? 'white' : '#f0f7ff', cursor: 'pointer' }}>
                <div style={{ fontWeight: n.read ? 'normal' : 'bold', fontSize: '0.85rem' }}>{n.title}</div>
                <div style={{ fontSize: '0.75rem', color: '#666', marginTop: '4px' }}>{n.message}</div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
