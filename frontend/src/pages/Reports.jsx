import { useState, useEffect } from 'react';
import { api } from '../utils/api';

export default function Reports() {
  const [statusData, setStatusData] = useState([]);
  const [priorityData, setPriorityData] = useState([]);
  const [completedData, setCompletedData] = useState([]);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadReportData();
  }, [days]);

  async function loadReportData() {
    try {
      setLoading(true);
      const [status, priority, completed] = await Promise.all([
        api.getStatusDistribution(),
        api.getPriorityDistribution(),
        api.getCompletedOverTime(days),
      ]);
      setStatusData(status.data);
      setPriorityData(priority.data);
      setCompletedData(completed.data);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleExport() {
    try {
      const blob = await api.exportTasksCSV();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tasks-export-${Date.now()}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Export failed: ' + err.message);
    }
  }

  const statusLabels = { open: 'Open', in_progress: 'In Progress', review: 'Review', done: 'Done' };
  const priorityLabels = { low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical' };
  const statusColors = { open: '#3b82f6', in_progress: '#f59e0b', review: '#8b5cf6', done: '#10b981' };
  const priorityColors = { low: '#6b7280', medium: '#3b82f6', high: '#f59e0b', critical: '#ef4444' };

  if (loading) return <div>Loading reports...</div>;

  return (
    <div>
      <div className="page-header">
        <h1>Reports</h1>
        <button className="btn btn-primary" onClick={handleExport}>Export CSV</button>
      </div>
      {error && <div className="error-msg">{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px', marginBottom: '30px' }}>
        <div className="card">
          <h2 style={{ fontSize: '18px', marginBottom: '20px' }}>Task Distribution by Status</h2>
          <BarChart data={statusData} labelKey="status" valueKey="count" labels={statusLabels} colors={statusColors} />
        </div>
        <div className="card">
          <h2 style={{ fontSize: '18px', marginBottom: '20px' }}>Task Distribution by Priority</h2>
          <BarChart data={priorityData} labelKey="priority" valueKey="count" labels={priorityLabels} colors={priorityColors} />
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '18px' }}>Tasks Completed Over Time</h2>
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            style={{ padding: '6px 12px', border: '1px solid #d1d5db', borderRadius: '4px', fontSize: '14px' }}
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
            <option value={60}>Last 60 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </div>
        <LineChart data={completedData} />
      </div>
    </div>
  );
}

function BarChart({ data, labelKey, valueKey, labels, colors }) {
  if (!data || data.length === 0) {
    return <p style={{ color: '#9ca3af', textAlign: 'center' }}>No data available</p>;
  }

  const maxValue = Math.max(...data.map(d => d[valueKey]));
  const total = data.reduce((sum, d) => sum + d[valueKey], 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {data.map((item) => {
        const label = labels[item[labelKey]] || item[labelKey];
        const value = item[valueKey];
        const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
        const barWidth = maxValue > 0 ? (value / maxValue) * 100 : 0;
        const color = colors[item[labelKey]] || '#3b82f6';

        return (
          <div key={item[labelKey]} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
              <span style={{ fontWeight: '500' }}>{label}</span>
              <span style={{ color: '#6b7280' }}>{value} ({percentage}%)</span>
            </div>
            <div style={{ background: '#f3f4f6', borderRadius: '4px', height: '24px', overflow: 'hidden' }}>
              <div style={{ background: color, height: '100%', width: `${barWidth}%`, borderRadius: '4px', transition: 'width 0.3s' }} />
            </div>
          </div>
        );
      })}
      <div style={{ textAlign: 'right', fontSize: '13px', color: '#9ca3af', marginTop: '4px' }}>
        Total: {total}
      </div>
    </div>
  );
}

function LineChart({ data }) {
  if (!data || data.length === 0) {
    return <p style={{ color: '#9ca3af', textAlign: 'center' }}>No completed tasks in this period</p>;
  }

  const maxCount = Math.max(...data.map(d => d.count), 1);
  const chartHeight = 200;
  const chartWidth = 600;
  const padding = 40;

  const points = data.map((d, i) => {
    const x = padding + (i / Math.max(data.length - 1, 1)) * (chartWidth - padding * 2);
    const y = chartHeight - padding - ((d.count / maxCount) * (chartHeight - padding * 2));
    return { x, y, ...d };
  });

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  return (
    <div style={{ overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} style={{ width: '100%', maxWidth: `${chartWidth}px`, height: 'auto' }}>
        {[0, 0.25, 0.5, 0.75, 1].map(frac => {
          const y = chartHeight - padding - frac * (chartHeight - padding * 2);
          const val = Math.round(frac * maxCount);
          return (
            <g key={frac}>
              <line x1={padding} y1={y} x2={chartWidth - padding} y2={y} stroke="#e5e7eb" strokeWidth="1" />
              <text x={padding - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#9ca3af">{val}</text>
            </g>
          );
        })}
        <path d={pathD} fill="none" stroke="#2563eb" strokeWidth="2" />
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="4" fill="#2563eb" />
            <title>{p.date}: {p.count}</title>
          </g>
        ))}
        {points.filter((_, i) => data.length <= 10 || i % Math.ceil(data.length / 10) === 0).map((p, i) => (
          <text key={i} x={p.x} y={chartHeight - 10} textAnchor="middle" fontSize="9" fill="#9ca3af">
            {p.date.slice(5)}
          </text>
        ))}
      </svg>
    </div>
  );
}
