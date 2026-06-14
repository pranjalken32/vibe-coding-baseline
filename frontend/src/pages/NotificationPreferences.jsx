import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function NotificationPreferences() {
  const { token, user } = useAuth();
  const [prefs, setPrefs] = useState({
    taskAssigned: true,
    taskUpdated: true,
    taskCompleted: true,
    mentions: true,
    systemAlerts: true,
  });
  const [saved, setSaved] = useState(false);

  const handleToggle = (key) => {
    setPrefs(prev => ({ ...prev, [key]: !prev[key] }));
    setSaved(false);
  };

  const handleSave = async () => {
    try {
      await fetch(`/api/v1/orgs/${user.orgId}/notifications/preferences`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ preferences: prefs }),
      });
      setSaved(true);
    } catch (err) {
      console.error('Failed to save preferences:', err);
    }
  };

  return (
    <div style={{ padding: '24px', maxWidth: '600px' }}>
      <h2>Notification Preferences</h2>
      <div style={{ marginTop: '20px' }}>
        {Object.entries(prefs).map(([key, value]) => (
          <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid #eee' }}>
            <span style={{ textTransform: 'capitalize' }}>{key.replace(/([A-Z])/g, ' $1')}</span>
            <label style={{ position: 'relative', display: 'inline-block', width: '48px', height: '24px' }}>
              <input type="checkbox" checked={value} onChange={() => handleToggle(key)} style={{ opacity: 0, width: 0, height: 0 }} />
              <span style={{ position: 'absolute', cursor: 'pointer', top: 0, left: 0, right: 0, bottom: 0, background: value ? '#4CAF50' : '#ccc', borderRadius: '24px', transition: '0.3s' }}>
                <span style={{ position: 'absolute', height: '18px', width: '18px', left: value ? '26px' : '4px', bottom: '3px', background: 'white', borderRadius: '50%', transition: '0.3s' }} />
              </span>
            </label>
          </div>
        ))}
      </div>
      <button onClick={handleSave} style={{ marginTop: '20px', padding: '10px 24px', background: '#1976d2', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
        Save Preferences
      </button>
      {saved && <p style={{ color: 'green', marginTop: '10px' }}>Preferences saved!</p>}
    </div>
  );
}
