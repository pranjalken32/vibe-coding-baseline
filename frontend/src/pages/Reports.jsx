import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Reports() {
  const { token } = useAuth();
  const [distribution, setDistribution] = useState([]);
  const [trends, setTrends] = useState([]);
  const [workload, setWorkload] = useState([]);
  const distCanvas = useRef(null);
  const trendCanvas = useRef(null);

  useEffect(() => {
    fetchReports();
  }, []);

  useEffect(() => {
    if (distribution.length > 0) drawDistributionChart();
  }, [distribution]);

  useEffect(() => {
    if (trends.length > 0) drawTrendChart();
  }, [trends]);

  async function fetchReports() {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [distRes, trendRes, workloadRes] = await Promise.all([
        fetch('/api/v1/reports/task-distribution', { headers }),
        fetch('/api/v1/reports/completion-trends', { headers }),
        fetch('/api/v1/reports/team-workload', { headers }),
      ]);
      const distData = await distRes.json();
      const trendData = await trendRes.json();
      const workloadData = await workloadRes.json();
      setDistribution(distData.report || []);
      setTrends(trendData.report || []);
      setWorkload(workloadData.report || []);
    } catch (err) {
      console.error(err);
    }
  }

  function drawDistributionChart() {
    const canvas = distCanvas.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const colors = { open: '#3b82f6', in_progress: '#f59e0b', review: '#8b5cf6', done: '#10b981' };
    const total = distribution.reduce((s, d) => s + d.count, 0);
    const barWidth = canvas.width / distribution.length - 10;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    distribution.forEach((d, i) => {
      const barHeight = (d.count / Math.max(total, 1)) * (canvas.height - 40);
      const x = i * (barWidth + 10) + 5;
      const y = canvas.height - barHeight - 20;
      ctx.fillStyle = colors[d._id] || '#999';
      ctx.fillRect(x, y, barWidth, barHeight);
      ctx.fillStyle = '#333';
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d._id, x + barWidth / 2, canvas.height - 4);
      ctx.fillText(d.count, x + barWidth / 2, y - 4);
    });
  }

  function drawTrendChart() {
    const canvas = trendCanvas.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (trends.length === 0) return;
    const maxCount = Math.max(...trends.map(t => t.count));
    const stepX = canvas.width / (trends.length + 1);
    ctx.beginPath();
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    trends.forEach((t, i) => {
      const x = (i + 1) * stepX;
      const y = canvas.height - 20 - (t.count / Math.max(maxCount, 1)) * (canvas.height - 40);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.stroke();
  }

  return (
    <div>
      <h1>Reports</h1>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
        <div className="card">
          <h3>Task Distribution by Status</h3>
          <canvas ref={distCanvas} width={400} height={200} />
        </div>
        <div className="card">
          <h3>Completion Trends (30 days)</h3>
          <canvas ref={trendCanvas} width={400} height={200} />
        </div>
      </div>
      <div className="card">
        <h3>Team Workload</h3>
        {workload.length === 0 ? (
          <p style={{ color: '#999' }}>No data</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', padding: '8px', borderBottom: '1px solid #ddd' }}>Team Member</th>
                <th style={{ textAlign: 'left', padding: '8px', borderBottom: '1px solid #ddd' }}>Active Tasks</th>
              </tr>
            </thead>
            <tbody>
              {workload.map((w, i) => (
                <tr key={i}>
                  <td style={{ padding: '8px', borderBottom: '1px solid #f0f0f0' }}>{w.userName || 'Unassigned'}</td>
                  <td style={{ padding: '8px', borderBottom: '1px solid #f0f0f0' }}>{w.taskCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
