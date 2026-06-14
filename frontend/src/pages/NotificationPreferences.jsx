import { useState, useEffect } from 'react';
import { api } from '../utils/api';

export default function NotificationPreferences() {
  const [prefs, setPrefs] = useState({ email: true, inApp: true });
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadPrefs();
  }, []);

  async function loadPrefs() {
    try {
      const res = await api.getNotificationPreferences();
      setPrefs(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSave() {
    try {
      await api.updateNotificationPreferences(prefs);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <h1>Notification Preferences</h1>
      {error && <div className="error-msg">{error}</div>}
      {saved && <div style={{ color: '#10b981', marginBottom: '12px' }}>Preferences saved!</div>}
      <div className="card">
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input type="checkbox" checked={prefs.email} onChange={e => setPrefs({ ...prefs, email: e.target.checked })} />
            Email Notifications
          </label>
        </div>
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input type="checkbox" checked={prefs.inApp} onChange={e => setPrefs({ ...prefs, inApp: e.target.checked })} />
            In-App Notifications
          </label>
        </div>
        <button className="btn btn-primary" onClick={handleSave}>Save Preferences</button>
      </div>
    </div>
  );
}
