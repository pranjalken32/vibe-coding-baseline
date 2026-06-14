import { useState, useEffect } from 'react';
import { api } from '../utils/api';

const priorityColors = {
  low: '#10b981',
  medium: '#3b82f6',
  high: '#f59e0b',
  critical: '#ef4444',
};

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [priorityData, setPriorityData] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.getDashboard(),
      api.getPriorityDistribution(),
    ])
      .then(([statsRes, priorityRes]) => {
        setStats(statsRes.data);
        setPriorityData(priorityRes.data || []);
      })
      .catch(err => setError(err.message));
  }, []);

  if (error) return <div className="error-msg">{error}</div>;
  if (!stats) return <div>Loading dashboard...</div>;

  const totalPriority = priorityData.reduce((sum, d) => sum + d.count, 0);

  return (
    <div>
      <div className="page-header">
        <h1>Dashboard</h1>
      </div>
      <div className="grid-4">
        <div className="stat-card">
          <div className="number">{stats.totalTasks}</div>
          <div className="label">Total Tasks</div>
        </div>
        <div className="stat-card">
          <div className="number">{stats.openTasks}</div>
          <div className="label">Open</div>
        </div>
        <div className="stat-card">
          <div className="number">{stats.inProgressTasks}</div>
          <div className="label">In Progress</div>
        </div>
        <div className="stat-card">
          <div className="number">{stats.doneTasks}</div>
          <div className="label">Done</div>
        </div>
      </div>
      <div className="grid-2" style={{ marginTop: '20px' }}>
        <div className="stat-card">
          <div className="number" style={{ color: stats.overdueTasks > 0 ? '#dc2626' : '#2563eb' }}>
            {stats.overdueTasks}
          </div>
          <div className="label">Overdue</div>
        </div>
        <div className="stat-card">
          <div className="number">{stats.completionRate}%</div>
          <div className="label">Completion Rate</div>
        </div>
      </div>

      {/* Priority Breakdown */}
      <div className="card" style={{ marginTop: '20px' }}>
        <h2 style={{ fontSize: '18px', marginBottom: '16px' }}>Priority Breakdown</h2>
        {priorityData.length === 0 ? (
          <p style={{ color: '#9ca3af' }}>No tasks yet.</p>
        ) : (
          <div>
            <div style={{ display: 'flex', height: '32px', borderRadius: '8px', overflow: 'hidden', marginBottom: '16px' }}>
              {priorityData.map(item => {
                const pct = totalPriority > 0 ? (item.count / totalPriority) * 100 : 0;
                if (pct === 0) return null;
                return (
                  <div
                    key={item.priority}
                    style={{
                      width: `${pct}%`,
                      backgroundColor: priorityColors[item.priority] || '#6b7280',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontSize: '12px',
                      fontWeight: 600,
                      minWidth: pct > 8 ? undefined : '24px',
                    }}
                    title={`${item.priority}: ${item.count}`}
                  >
                    {pct > 12 ? `${item.count}` : ''}
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              {priorityData.map(item => (
                <div key={item.priority} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px' }}>
                  <span
                    style={{
                      width: '12px',
                      height: '12px',
                      borderRadius: '3px',
                      backgroundColor: priorityColors[item.priority] || '#6b7280',
                      display: 'inline-block',
                    }}
                  />
                  <span style={{ textTransform: 'capitalize', fontWeight: 500 }}>{item.priority}</span>
                  <span style={{ color: '#6b7280' }}>({item.count})</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
