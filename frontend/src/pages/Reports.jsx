import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

function drawBarChart(canvas, data, title) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (!data || data.length === 0) {
    ctx.fillStyle = '#999';
    ctx.fillText('No data', w / 2 - 20, h / 2);
    return;
  }

  const maxVal = Math.max(...data.map(d => d.count), 1);
  const barW = Math.floor((w - 80) / data.length);
  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  ctx.fillStyle = '#1f2937';
  ctx.font = '14px sans-serif';
  ctx.fillText(title, 10, 20);

  data.forEach((d, i) => {
    const barH = ((d.count / maxVal) * (h - 60));
    const x = 40 + i * barW;
    const y = h - 30 - barH;
    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(x, y, barW - 8, barH);
    ctx.fillStyle = '#374151';
    ctx.font = '11px sans-serif';
    ctx.fillText(d._id || 'N/A', x, h - 10);
    ctx.fillText(d.count, x, y - 5);
  });
}

function drawPieChart(canvas, data, title) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (!data || data.length === 0) {
    ctx.fillStyle = '#999';
    ctx.fillText('No data', w / 2 - 20, h / 2);
    return;
  }

  const total = data.reduce((s, d) => s + d.count, 0);
  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'];
  const cx = w / 2;
  const cy = h / 2 + 10;
  const r = Math.min(w, h) / 2 - 40;
  let startAngle = 0;

  ctx.fillStyle = '#1f2937';
  ctx.font = '14px sans-serif';
  ctx.fillText(title, 10, 20);

  data.forEach((d, i) => {
    const sliceAngle = (d.count / total) * 2 * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, startAngle, startAngle + sliceAngle);
    ctx.closePath();
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();

    const midAngle = startAngle + sliceAngle / 2;
    const lx = cx + (r + 20) * Math.cos(midAngle);
    const ly = cy + (r + 20) * Math.sin(midAngle);
    ctx.fillStyle = '#374151';
    ctx.font = '11px sans-serif';
    ctx.fillText(`${d._id} (${d.count})`, lx - 20, ly);

    startAngle += sliceAngle;
  });
}

function drawLineChart(canvas, data, title) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = '#1f2937';
  ctx.font = '14px sans-serif';
  ctx.fillText(title, 10, 20);

  if (!data || data.length === 0) {
    ctx.fillStyle = '#999';
    ctx.fillText('No data', w / 2 - 20, h / 2);
    return;
  }

  const maxVal = Math.max(...data.map(d => d.count), 1);
  const stepX = (w - 80) / Math.max(data.length - 1, 1);

  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 2;
  ctx.beginPath();
  data.forEach((d, i) => {
    const x = 50 + i * stepX;
    const y = h - 30 - (d.count / maxVal) * (h - 60);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();

  data.forEach((d, i) => {
    const x = 50 + i * stepX;
    const y = h - 30 - (d.count / maxVal) * (h - 60);
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, 2 * Math.PI);
    ctx.fillStyle = '#3b82f6';
    ctx.fill();
  });
}

export default function Reports() {
  const { user } = useAuth();
  const [statusData, setStatusData] = useState([]);
  const [priorityData, setPriorityData] = useState([]);
  const [completionData, setCompletionData] = useState([]);
  const [workloadData, setWorkloadData] = useState([]);
  const [error, setError] = useState('');

  const statusRef = useRef(null);
  const priorityRef = useRef(null);
  const completionRef = useRef(null);

  useEffect(() => {
    loadReports();
  }, []);

  useEffect(() => {
    if (statusRef.current) drawBarChart(statusRef.current, statusData, 'Tasks by Status');
  }, [statusData]);

  useEffect(() => {
    if (priorityRef.current) drawPieChart(priorityRef.current, priorityData, 'Tasks by Priority');
  }, [priorityData]);

  useEffect(() => {
    if (completionRef.current) drawLineChart(completionRef.current, completionData, 'Completions (30 days)');
  }, [completionData]);

  async function loadReports() {
    try {
      const [s, p, c, w] = await Promise.all([
        api.getReportByStatus(),
        api.getReportByPriority(),
        api.getReportCompletionOverTime(),
        api.getReportTeamWorkload(),
      ]);
      setStatusData(s.data);
      setPriorityData(p.data);
      setCompletionData(c.data);
      setWorkloadData(w.data);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <h1>Reports</h1>
      {error && <div className="error-msg">{error}</div>}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '20px' }}>
        <div className="card">
          <canvas ref={statusRef} width={400} height={300} />
        </div>
        <div className="card">
          <canvas ref={priorityRef} width={400} height={300} />
        </div>
        <div className="card">
          <canvas ref={completionRef} width={400} height={300} />
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '10px' }}>Team Workload</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                <th style={{ textAlign: 'left', padding: '8px' }}>Name</th>
                <th style={{ textAlign: 'right', padding: '8px' }}>Total</th>
                <th style={{ textAlign: 'right', padding: '8px' }}>Open</th>
                <th style={{ textAlign: 'right', padding: '8px' }}>Done</th>
              </tr>
            </thead>
            <tbody>
              {workloadData.map((w, i) => (
                <tr key={i} style={{ borderBottom: '1px solid #e5e7eb' }}>
                  <td style={{ padding: '8px' }}>{w.user?.name || 'Unknown'}</td>
                  <td style={{ textAlign: 'right', padding: '8px' }}>{w.total}</td>
                  <td style={{ textAlign: 'right', padding: '8px' }}>{w.open}</td>
                  <td style={{ textAlign: 'right', padding: '8px' }}>{w.done}</td>
                </tr>
              ))}
              {workloadData.length === 0 && (
                <tr><td colSpan={4} style={{ padding: '8px', color: '#999' }}>No data</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
