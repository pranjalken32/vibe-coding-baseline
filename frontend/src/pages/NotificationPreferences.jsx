import { useState, useEffect } from 'react';
import { api } from '../utils/api';

const prefItems = [
  {
    key: 'inApp',
    label: 'In-App Notifications',
    description: 'Receive notifications within the application when tasks are assigned, status changes, or you are mentioned.',
  },
  {
    key: 'email',
    label: 'Email Notifications',
    description: 'Receive email notifications for task assignments, status changes, and mentions.',
  },
];

export default function NotificationPreferences() {
  const [prefs, setPrefs] = useState({ email: true, inApp: true });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    loadPrefs();
  }, []);

  async function loadPrefs() {
    try {
      const res = await api.getNotificationPrefs();
      setPrefs(res.data);
    } catch {}
    setLoading(false);
  }

  async function handleToggle(key) {
    const updated = { ...prefs, [key]: !prefs[key] };
    setPrefs(updated);
    setSaving(true);
    setMessage('');
    try {
      await api.updateNotificationPrefs(updated);
      setMessage('Preferences saved');
      setTimeout(() => setMessage(''), 2000);
    } catch {
      setPrefs(prefs);
      setMessage('Failed to save preferences');
    }
    setSaving(false);
  }

  if (loading) return <p>Loading preferences...</p>;

  return (
    <div>
      <div className="page-header">
        <h1>Notification Preferences</h1>
      </div>
      {message && (
        <div style={{
          padding: '8px 12px',
          borderRadius: '6px',
          marginBottom: '16px',
          background: message.includes('Failed') ? '#fee2e2' : '#d1fae5',
          color: message.includes('Failed') ? '#991b1b' : '#065f46',
          fontSize: '14px',
        }}>
          {message}
        </div>
      )}
      <div className="card">
        {prefItems.map((item, idx) => (
          <div key={item.key}>
            {idx > 0 && <div className="notification-pref-divider" />}
            <div className="notification-pref-row">
              <div className="notification-pref-info">
                <div className="notification-pref-label">{item.label}</div>
                <div className="notification-pref-desc">{item.description}</div>
              </div>
              <button
                className={`toggle-switch ${prefs[item.key] ? 'toggle-on' : 'toggle-off'}`}
                onClick={() => handleToggle(item.key)}
                disabled={saving}
                aria-label={`Toggle ${item.label}`}
              >
                <span className="toggle-knob" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="card" style={{ marginTop: '20px' }}>
        <h3 style={{ fontSize: '16px', marginBottom: '12px' }}>Notification Types</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '14px', color: '#4b5563' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#2563eb', display: 'inline-block' }} />
            <strong>Task Assigned</strong> — when a task is assigned to you
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#f59e0b', display: 'inline-block' }} />
            <strong>Status Changed</strong> — when a task you created changes status
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#8b5cf6', display: 'inline-block' }} />
            <strong>Mentioned</strong> — when someone mentions you in a comment
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
            <strong>Comment</strong> — when someone comments on your task
          </div>
        </div>
      </div>
    </div>
  );
}
