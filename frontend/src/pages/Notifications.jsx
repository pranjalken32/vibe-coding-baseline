import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../utils/api';

const typeConfig = {
  task_assigned: { icon: '\u{1F464}', color: '#3b82f6', label: 'Assignment' },
  task_status_changed: { icon: '\u{1F504}', color: '#f59e0b', label: 'Status Change' },
  task_mentioned: { icon: '\u{1F4AC}', color: '#8b5cf6', label: 'Mention' },
  task_due_soon: { icon: '\u{23F0}', color: '#f97316', label: 'Due Soon' },
  task_overdue: { icon: '\u{26A0}', color: '#ef4444', label: 'Overdue' },
  task_comment: { icon: '\u{1F4DD}', color: '#10b981', label: 'Comment' },
};

function timeAgo(dateStr) {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

function groupByDate(notifications) {
  const groups = {};
  notifications.forEach(n => {
    const date = new Date(n.createdAt);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    let label;
    if (date.toDateString() === today.toDateString()) {
      label = 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      label = 'Yesterday';
    } else {
      label = date.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
    }

    if (!groups[label]) groups[label] = [];
    groups[label].push(n);
  });
  return groups;
}

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [showPrefs, setShowPrefs] = useState(false);
  const [prefs, setPrefs] = useState({ email: true, inApp: true });

  const loadNotifications = useCallback(async () => {
    try {
      const res = await api.getNotifications('?limit=100');
      setNotifications(res.data || []);
      setUnreadCount(res.meta?.unreadCount || 0);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, [loadNotifications]);

  useEffect(() => {
    api.getNotificationPrefs()
      .then(res => setPrefs(res.data || { email: true, inApp: true }))
      .catch(() => {});
  }, []);

  async function handleMarkRead(id) {
    try {
      await api.markNotificationRead(id);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleMarkAllRead() {
    try {
      await api.markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteNotification(id);
      setNotifications(prev => prev.filter(n => n._id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSavePrefs() {
    try {
      await api.updateNotificationPrefs(prefs);
      setShowPrefs(false);
    } catch (err) {
      setError(err.message);
    }
  }

  const filtered = filter === 'all'
    ? notifications
    : filter === 'unread'
      ? notifications.filter(n => !n.read)
      : notifications.filter(n => n.type === filter);

  const grouped = groupByDate(filtered);

  if (loading) return <div>Loading notifications...</div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>
            Notifications
            {unreadCount > 0 && (
              <span
                style={{
                  background: '#ef4444',
                  color: 'white',
                  borderRadius: '12px',
                  padding: '2px 8px',
                  fontSize: '14px',
                  marginLeft: '8px',
                  fontWeight: 600,
                  verticalAlign: 'middle',
                }}
              >
                {unreadCount}
              </span>
            )}
          </h1>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {unreadCount > 0 && (
            <button className="btn btn-secondary" onClick={handleMarkAllRead}>
              Mark all read
            </button>
          )}
          <button
            className="btn btn-secondary"
            onClick={() => setShowPrefs(!showPrefs)}
          >
            Preferences
          </button>
        </div>
      </div>
      {error && <div className="error-msg">{error}</div>}

      {/* Preferences Panel */}
      {showPrefs && (
        <div className="card" style={{ marginBottom: '20px' }}>
          <h3 style={{ marginBottom: '12px' }}>Notification Preferences</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={prefs.inApp}
                onChange={(e) => setPrefs({ ...prefs, inApp: e.target.checked })}
                style={{ width: 'auto', margin: 0 }}
              />
              <span>In-app notifications</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={prefs.email}
                onChange={(e) => setPrefs({ ...prefs, email: e.target.checked })}
                style={{ width: 'auto', margin: 0 }}
              />
              <span>Email notifications</span>
            </label>
          </div>
          <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
            <button className="btn btn-primary" onClick={handleSavePrefs}>Save</button>
            <button className="btn btn-secondary" onClick={() => setShowPrefs(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '16px', flexWrap: 'wrap' }}>
        {[
          { key: 'all', label: 'All' },
          { key: 'unread', label: `Unread (${unreadCount})` },
          { key: 'task_assigned', label: 'Assignments' },
          { key: 'task_status_changed', label: 'Status' },
          { key: 'task_mentioned', label: 'Mentions' },
          { key: 'task_due_soon', label: 'Due Soon' },
          { key: 'task_overdue', label: 'Overdue' },
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            style={{
              padding: '4px 12px',
              border: '1px solid',
              borderColor: filter === f.key ? '#2563eb' : '#d1d5db',
              borderRadius: '16px',
              background: filter === f.key ? '#eff6ff' : 'white',
              color: filter === f.key ? '#2563eb' : '#6b7280',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: 500,
            }}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Notification List */}
      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', color: '#9ca3af', padding: '40px' }}>
          <div style={{ fontSize: '32px', marginBottom: '8px' }}>{'\u{1F514}'}</div>
          <p>No notifications</p>
        </div>
      ) : (
        Object.entries(grouped).map(([dateLabel, items]) => (
          <div key={dateLabel} style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '13px', color: '#6b7280', fontWeight: 600, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              {dateLabel}
            </h3>
            {items.map(notification => {
              const config = typeConfig[notification.type] || { icon: '\u{1F514}', color: '#6b7280', label: 'Notification' };
              return (
                <div
                  key={notification._id}
                  style={{
                    display: 'flex',
                    gap: '12px',
                    padding: '12px 16px',
                    marginBottom: '4px',
                    borderRadius: '8px',
                    backgroundColor: notification.read ? 'white' : '#f0f7ff',
                    border: '1px solid',
                    borderColor: notification.read ? '#f3f4f6' : '#bfdbfe',
                    transition: 'background-color 0.15s',
                  }}
                >
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      backgroundColor: `${config.color}15`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      fontSize: '18px',
                    }}
                  >
                    {config.icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px' }}>
                      <div style={{ fontSize: '14px', fontWeight: notification.read ? 400 : 600 }}>
                        {notification.title}
                      </div>
                      <div style={{ fontSize: '12px', color: '#9ca3af', flexShrink: 0 }}>
                        {timeAgo(notification.createdAt)}
                      </div>
                    </div>
                    <div style={{ fontSize: '13px', color: '#6b7280', marginTop: '2px' }}>
                      {notification.message}
                    </div>
                    <div style={{ display: 'flex', gap: '8px', marginTop: '6px', alignItems: 'center' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          background: `${config.color}15`,
                          color: config.color,
                          padding: '1px 6px',
                          borderRadius: '4px',
                          fontWeight: 500,
                        }}
                      >
                        {config.label}
                      </span>
                      {notification.taskId && (
                        <Link
                          to={`/tasks/${notification.taskId._id || notification.taskId}`}
                          style={{ fontSize: '12px', color: '#2563eb', textDecoration: 'none' }}
                        >
                          View Task
                        </Link>
                      )}
                      {notification.triggeredBy?.name && (
                        <span style={{ fontSize: '11px', color: '#9ca3af' }}>
                          by {notification.triggeredBy.name}
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flexShrink: 0 }}>
                    {!notification.read && (
                      <button
                        onClick={() => handleMarkRead(notification._id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#2563eb',
                          cursor: 'pointer',
                          fontSize: '11px',
                          padding: '2px 4px',
                        }}
                      >
                        Mark read
                      </button>
                    )}
                    <button
                      onClick={() => handleDelete(notification._id)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#dc2626',
                        cursor: 'pointer',
                        fontSize: '11px',
                        padding: '2px 4px',
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ))
      )}
    </div>
  );
}
