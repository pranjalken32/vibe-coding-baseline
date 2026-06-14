import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';

const typeIcons = {
  task_assigned: { symbol: '\u{1F464}', color: '#3b82f6' },
  task_status_changed: { symbol: '\u{1F504}', color: '#f59e0b' },
  task_mentioned: { symbol: '\u{1F4AC}', color: '#8b5cf6' },
  task_due_soon: { symbol: '\u{23F0}', color: '#f97316' },
  task_overdue: { symbol: '\u{26A0}', color: '#ef4444' },
  task_comment: { symbol: '\u{1F4DD}', color: '#10b981' },
};

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  async function fetchUnreadCount() {
    try {
      const res = await api.getUnreadCount();
      setUnreadCount(res.data.unreadCount);
    } catch {
      // silent
    }
  }

  async function fetchNotifications() {
    setLoading(true);
    try {
      const res = await api.getNotifications('?limit=10');
      setNotifications(res.data);
      setUnreadCount(res.meta.unreadCount);
    } catch {
      // silent
    }
    setLoading(false);
  }

  function handleToggle() {
    if (!open) fetchNotifications();
    setOpen(!open);
  }

  async function handleMarkRead(id) {
    try {
      await api.markNotificationRead(id);
      setNotifications(prev =>
        prev.map(n => (n._id === id ? { ...n, read: true } : n))
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch {
      // silent
    }
  }

  async function handleMarkAllRead() {
    try {
      await api.markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {
      // silent
    }
  }

  function timeAgo(dateStr) {
    const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  }

  return (
    <div className="notification-bell-wrapper" ref={dropdownRef}>
      <button className="notification-bell-btn" onClick={handleToggle} aria-label="Notifications">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="notification-badge-count">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="notification-dropdown">
          <div className="notification-dropdown-header">
            <span className="notification-dropdown-title">Notifications</span>
            {unreadCount > 0 && (
              <button className="notification-mark-all-btn" onClick={handleMarkAllRead}>
                Mark all read
              </button>
            )}
          </div>
          <div className="notification-dropdown-list">
            {loading ? (
              <div className="notification-empty">Loading...</div>
            ) : notifications.length === 0 ? (
              <div className="notification-empty">No notifications</div>
            ) : (
              notifications.map(n => {
                const icon = typeIcons[n.type] || { symbol: '\u{1F514}', color: '#6b7280' };
                return (
                  <div
                    key={n._id}
                    className={`notification-item ${n.read ? '' : 'notification-unread'}`}
                    onClick={() => !n.read && handleMarkRead(n._id)}
                  >
                    <div
                      className="notification-item-icon"
                      style={{ fontSize: '14px' }}
                    >
                      {icon.symbol}
                    </div>
                    <div className="notification-item-content">
                      <div className="notification-item-message">{n.message}</div>
                      <div className="notification-item-time">{timeAgo(n.createdAt)}</div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          <div className="notification-dropdown-footer">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              style={{
                display: 'block',
                textAlign: 'center',
                padding: '8px',
                color: '#2563eb',
                fontSize: '13px',
                textDecoration: 'none',
                borderTop: '1px solid #e5e7eb',
              }}
            >
              View all notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
