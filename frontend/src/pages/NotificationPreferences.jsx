import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function NotificationPreferences() {
  const { token } = useAuth();
  const [prefs, setPrefs] = useState({
    task_assigned: true,
    task_updated: true,
    comment_added: true,
    status_change: true,
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetchPrefs();
  }, []);

  async function fetchPrefs() {
    try {
      const res = await fetch('/api/v1/notifications/preferences', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success && data.data && Object.keys(data.data).length > 0) {
        setPrefs(data.data);
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function savePrefs() {
    try {
      await fetch('/api/v1/notifications/preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(prefs),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error(err);
    }
  }

  function togglePref(key) {
    setPrefs(prev => ({ ...prev, [key]: !prev[key] }));
  }

  return (
    <div>
      <h1>Notification Preferences</h1>
      <div className="card" style={{ maxWidth: '500px' }}>
        {Object.entries(prefs).map(([key, value]) => (
          <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0' }}>
            <label>{key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</label>
            <input type="checkbox" checked={value} onChange={() => togglePref(key)} />
          </div>
        ))}
        <button className="btn btn-primary" onClick={savePrefs} style={{ marginTop: '12px' }}>
          Save Preferences
        </button>
        {saved && <span style={{ color: 'green', marginLeft: '12px' }}>Saved!</span>}
      </div>
    </div>
  );
}
