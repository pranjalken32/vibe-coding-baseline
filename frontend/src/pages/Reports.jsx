import { useState, useEffect, useRef, useCallback } from 'react';
import { api } from '../utils/api';

function CanvasBarChart({ data, labelKey, valueKey, labels, colors }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data || data.length === 0) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    const w = rect.width;
    const h = rect.height;

    ctx.clearRect(0, 0, w, h);

    const maxValue = Math.max(...data.map(d => d[valueKey]), 1);
    const total = data.reduce((sum, d) => sum + d[valueKey], 0);
    const barHeight = 28;
    const gap = 16;
    const labelWidth = 100;
    const valueWidth = 80;
    const barAreaWidth = w - labelWidth - valueWidth - 20;

    data.forEach((item, i) => {
      const y = i * (barHeight + gap) + 10;
      const label = labels[item[labelKey]] || item[labelKey] || 'Unknown';
      const value = item[valueKey];
      const pct = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
      const barW = maxValue > 0 ? (value / maxValue) * barAreaWidth : 0;
      const color = colors[item[labelKey]] || '#3b82f6';

      ctx.fillStyle = '#374151';
      ctx.font = '13px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, labelWidth - 10, y + barHeight / 2);

      ctx.fillStyle = '#f3f4f6';
      ctx.beginPath();
      ctx.roundRect(labelWidth, y, barAreaWidth, barHeight, 4);
      ctx.fill();

      if (barW > 0) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(labelWidth, y, barW, barHeight, 4);
        ctx.fill();
      }

      ctx.fillStyle = '#6b7280';
      ctx.font = '12px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${value} (${pct}%)`, labelWidth + barAreaWidth + 8, y + barHeight / 2);
    });
  }, [data, labelKey, valueKey, labels, colors]);

  if (!data || data.length === 0) {
    return <p style={{ color: '#9ca3af', textAlign: 'center' }}>No data available</p>;
  }

  const height = data.length * 44 + 20;
  return <canvas ref={canvasRef} style={{ width: '100%', height: `${height}px` }} />;
}

function CanvasLineChart({ data, lineColor }) {
  const canvasRef = useRef(null);
  const color = lineColor || '#3b82f6';

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data || data.length === 0) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    const w = rect.width;
    const h = rect.height;

    ctx.clearRect(0, 0, w, h);

    const padTop = 20;
    const padBottom = 40;
    const padLeft = 50;
    const padRight = 20;
    const chartW = w - padLeft - padRight;
    const chartH = h - padTop - padBottom;
    const maxValue = Math.max(...data.map(d => d.count), 1);

    // Grid
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#9ca3af';
    ctx.font = '11px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) {
      const y = padTop + (i / 4) * chartH;
      const val = Math.round(maxValue * (1 - i / 4));
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(w - padRight, y);
      ctx.stroke();
      ctx.fillText(String(val), padLeft - 8, y);
    }

    // Points
    const points = data.map((item, idx) => ({
      x: padLeft + (data.length > 1 ? (idx / (data.length - 1)) * chartW : chartW / 2),
      y: padTop + (1 - item.count / maxValue) * chartH,
      count: item.count,
      date: item.date,
    }));

    // Area fill
    ctx.beginPath();
    ctx.moveTo(points[0].x, padTop + chartH);
    points.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.lineTo(points[points.length - 1].x, padTop + chartH);
    ctx.closePath();
    ctx.fillStyle = color + '20';
    ctx.fill();

    // Line
    ctx.beginPath();
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Dots
    points.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // X labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '11px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const step = Math.max(1, Math.floor(data.length / 6));
    data.forEach((item, idx) => {
      if (idx % step === 0 || idx === data.length - 1) {
        const x = points[idx].x;
        const dateStr = new Date(item.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        ctx.fillText(dateStr, x, padTop + chartH + 10);
      }
    });
  }, [data, color]);

  useEffect(() => { draw(); }, [draw]);

  if (!data || data.length === 0) {
    return <p style={{ color: '#9ca3af', textAlign: 'center' }}>No data in this period</p>;
  }

  return <canvas ref={canvasRef} style={{ width: '100%', height: '280px' }} />;
}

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

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px', marginBottom: '20px' }}>
        <div className="card">
          <h2 style={{ fontSize: '18px', marginBottom: '20px' }}>Task Distribution by Status</h2>
          <CanvasBarChart data={statusData} labelKey="status" valueKey="count" labels={statusLabels} colors={statusColors} />
        </div>
        <div className="card">
          <h2 style={{ fontSize: '18px', marginBottom: '20px' }}>Task Distribution by Priority</h2>
          <CanvasBarChart data={priorityData} labelKey="priority" valueKey="count" labels={priorityLabels} colors={priorityColors} />
        </div>
      </div>

      <div className="card" style={{ marginBottom: '20px' }}>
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
        <CanvasLineChart data={completedData} lineColor="#10b981" />
      </div>

      <div className="card">
        <h2 style={{ fontSize: '18px', marginBottom: '20px' }}>Team Workload</h2>
        {workloadData.length === 0 ? (
          <p style={{ color: '#9ca3af', textAlign: 'center' }}>No assigned tasks</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Team Member</th>
                <th>Open</th>
                <th>In Progress</th>
                <th>Review</th>
                <th>Done</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {workloadData.map((w, idx) => {
                const getCount = (status) => {
                  const s = w.statuses.find(s => s.status === status);
                  return s ? s.count : 0;
                };
                return (
                  <tr key={idx}>
                    <td style={{ fontWeight: 500 }}>{w.assignee.name}</td>
                    <td>{getCount('open')}</td>
                    <td>{getCount('in_progress')}</td>
                    <td>{getCount('review')}</td>
                    <td>{getCount('done')}</td>
                    <td style={{ fontWeight: 600 }}>{w.total}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
