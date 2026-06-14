import { useState, useEffect, useRef, useCallback } from 'react';
import { api } from '../utils/api';

export default function Reports() {
  const [statusData, setStatusData] = useState([]);
  const [priorityData, setPriorityData] = useState([]);
  const [completedData, setCompletedData] = useState([]);
  const [workloadData, setWorkloadData] = useState([]);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadReportData();
  }, [days]);

  async function loadReportData() {
    try {
      setLoading(true);
      const [status, priority, completed, workload] = await Promise.all([
        api.getStatusDistribution(),
        api.getPriorityDistribution(),
        api.getCompletedOverTime(days),
        api.getTeamWorkload(),
      ]);
      setStatusData(status.data);
      setPriorityData(priority.data);
      setCompletedData(completed.data);
      setWorkloadData(workload.data);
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
          <CanvasBarChart data={statusData} labelKey="status" valueKey="count" labels={statusLabels} colors={statusColors} />
        </div>
        <div className="card">
          <h2 style={{ fontSize: '18px', marginBottom: '20px' }}>Task Distribution by Priority</h2>
          <CanvasBarChart data={priorityData} labelKey="priority" valueKey="count" labels={priorityLabels} colors={priorityColors} />
        </div>
      </div>

      <div className="card" style={{ marginBottom: '30px' }}>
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
        <CanvasLineChart data={completedData} />
      </div>

      <div className="card">
        <h2 style={{ fontSize: '18px', marginBottom: '20px' }}>Team Workload</h2>
        {workloadData.length === 0 ? (
          <p style={{ color: '#9ca3af', textAlign: 'center' }}>No assigned tasks</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {workloadData.map((w) => {
              const statusMap = {};
              w.statuses.forEach(s => { statusMap[s.status] = s.count; });
              return (
                <div key={w.userId} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ minWidth: '120px', fontWeight: 500, fontSize: '14px' }}>{w.user.name}</div>
                  <div style={{ flex: 1, display: 'flex', height: '24px', borderRadius: '4px', overflow: 'hidden' }}>
                    {['open', 'in_progress', 'review', 'done'].map(status => {
                      const count = statusMap[status] || 0;
                      if (count === 0) return null;
                      const pct = (count / w.total) * 100;
                      return (
                        <div
                          key={status}
                          title={`${statusLabels[status]}: ${count}`}
                          style={{ width: `${pct}%`, background: statusColors[status], minWidth: count > 0 ? '2px' : 0 }}
                        />
                      );
                    })}
                  </div>
                  <div style={{ minWidth: '40px', textAlign: 'right', fontSize: '14px', fontWeight: 600 }}>{w.total}</div>
                </div>
              );
            })}
            <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', marginTop: '8px', fontSize: '12px', color: '#6b7280' }}>
              {Object.entries(statusLabels).map(([key, label]) => (
                <div key={key} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: statusColors[key], display: 'inline-block' }} />
                  {label}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function CanvasBarChart({ data, labelKey, valueKey, labels, colors }) {
  const canvasRef = useRef(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data || data.length === 0) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const maxValue = Math.max(...data.map(d => d[valueKey]));
    const total = data.reduce((sum, d) => sum + d[valueKey], 0);
    const barHeight = 28;
    const gap = 12;
    const labelWidth = 100;
    const valueWidth = 80;
    const barAreaWidth = rect.width - labelWidth - valueWidth - 20;

    data.forEach((item, i) => {
      const y = i * (barHeight + gap) + 10;
      const label = labels[item[labelKey]] || item[labelKey];
      const value = item[valueKey];
      const barW = maxValue > 0 ? (value / maxValue) * barAreaWidth : 0;
      const color = colors[item[labelKey]] || '#3b82f6';
      const pct = total > 0 ? ((value / total) * 100).toFixed(1) : '0';

      ctx.font = '13px system-ui, sans-serif';
      ctx.fillStyle = '#374151';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, y + barHeight / 2);

      ctx.fillStyle = '#f3f4f6';
      ctx.beginPath();
      ctx.roundRect(labelWidth, y, barAreaWidth, barHeight, 4);
      ctx.fill();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(labelWidth, y, barW, barHeight, 4);
      ctx.fill();

      ctx.fillStyle = '#6b7280';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(`${value} (${pct}%)`, labelWidth + barAreaWidth + 8, y + barHeight / 2);
    });
  }, [data, labelKey, valueKey, labels, colors]);

  useEffect(() => { draw(); }, [draw]);

  if (!data || data.length === 0) {
    return <p style={{ color: '#9ca3af', textAlign: 'center' }}>No data available</p>;
  }

  const height = data.length * 40 + 20;
  return <canvas ref={canvasRef} style={{ width: '100%', height: `${height}px` }} />;
}

function CanvasLineChart({ data }) {
  const canvasRef = useRef(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data || data.length === 0) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const w = rect.width;
    const h = rect.height;
    const pad = { top: 20, right: 20, bottom: 40, left: 40 };
    const chartW = w - pad.left - pad.right;
    const chartH = h - pad.top - pad.bottom;
    const maxVal = Math.max(...data.map(d => d.count), 1);

    // Grid lines
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + (i / 4) * chartH;
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(w - pad.right, y);
      ctx.stroke();

      const val = Math.round(maxVal * (1 - i / 4));
      ctx.fillStyle = '#6b7280';
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(String(val), pad.left - 6, y + 4);
    }

    // Points
    const points = data.map((item, idx) => ({
      x: pad.left + (idx / (data.length - 1 || 1)) * chartW,
      y: pad.top + ((maxVal - item.count) / maxVal) * chartH,
    }));

    // Fill area
    ctx.beginPath();
    ctx.moveTo(points[0].x, pad.top + chartH);
    points.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.lineTo(points[points.length - 1].x, pad.top + chartH);
    ctx.closePath();
    ctx.fillStyle = 'rgba(59,130,246,0.1)';
    ctx.fill();

    // Line
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Dots
    points.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#3b82f6';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // X-axis labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    if (data.length > 0) {
      ctx.fillText(new Date(data[0].date).toLocaleDateString(), points[0].x, h - 8);
    }
    if (data.length > 1) {
      ctx.fillText(new Date(data[data.length - 1].date).toLocaleDateString(), points[points.length - 1].x, h - 8);
    }
  }, [data]);

  useEffect(() => { draw(); }, [draw]);

  if (!data || data.length === 0) {
    return <p style={{ color: '#9ca3af', textAlign: 'center' }}>No completed tasks in this period</p>;
  }

  return <canvas ref={canvasRef} style={{ width: '100%', height: '280px' }} />;
}
