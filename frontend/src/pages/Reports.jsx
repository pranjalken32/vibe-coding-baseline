import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Reports() {
  const { token, user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [productivity, setProductivity] = useState([]);
  const statusCanvasRef = useRef(null);
  const priorityCanvasRef = useRef(null);
  const productivityCanvasRef = useRef(null);

  useEffect(() => {
    if (token && user?.orgId) {
      fetchSummary();
      fetchProductivity();
    }
  }, [token, user]);

  useEffect(() => {
    if (summary) {
      drawBarChart(statusCanvasRef.current, summary.byStatus, 'Tasks by Status');
      drawBarChart(priorityCanvasRef.current, summary.byPriority, 'Tasks by Priority');
    }
  }, [summary]);

  useEffect(() => {
    if (productivity.length > 0) {
      drawLineChart(productivityCanvasRef.current, productivity);
    }
  }, [productivity]);

  const fetchSummary = async () => {
    try {
      const res = await fetch(`/api/v1/orgs/${user.orgId}/reports/task-summary`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) setSummary(data.data);
    } catch (err) {
      console.error('Failed to fetch summary:', err);
    }
  };

  const fetchProductivity = async () => {
    try {
      const res = await fetch(`/api/v1/orgs/${user.orgId}/reports/productivity?days=30`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) setProductivity(data.data);
    } catch (err) {
      console.error('Failed to fetch productivity:', err);
    }
  };

  const drawBarChart = (canvas, data, title) => {
    if (!canvas || !data || data.length === 0) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const colors = ['#4CAF50', '#2196F3', '#FF9800', '#f44336', '#9C27B0'];
    const barWidth = Math.min(60, (width - 80) / data.length);
    const maxCount = Math.max(...data.map(d => d.count), 1);

    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#333';
    ctx.fillText(title, 10, 20);

    data.forEach((item, i) => {
      const barHeight = (item.count / maxCount) * (height - 60);
      const x = 40 + i * (barWidth + 10);
      const y = height - 30 - barHeight;

      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(x, y, barWidth, barHeight);

      ctx.fillStyle = '#333';
      ctx.font = '10px sans-serif';
      ctx.fillText(item._id || 'N/A', x, height - 10);
      ctx.fillText(item.count, x + barWidth / 2 - 5, y - 5);
    });
  };

  const drawLineChart = (canvas, data) => {
    if (!canvas || data.length === 0) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const maxCount = Math.max(...data.map(d => d.count), 1);
    const stepX = (width - 80) / Math.max(data.length - 1, 1);

    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#333';
    ctx.fillText('Tasks Completed (30 days)', 10, 20);

    ctx.beginPath();
    ctx.strokeStyle = '#2196F3';
    ctx.lineWidth = 2;

    data.forEach((item, i) => {
      const x = 40 + i * stepX;
      const y = height - 30 - (item.count / maxCount) * (height - 60);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  };

  const handleExportCSV = async () => {
    try {
      const res = await fetch(`/api/v1/orgs/${user.orgId}/reports/export/csv`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'tasks-report.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export CSV:', err);
    }
  };

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2>Reports</h2>
        <button onClick={handleExportCSV} className="btn btn-primary">Export CSV</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        <div className="card">
          <canvas ref={statusCanvasRef} width={400} height={250} />
        </div>
        <div className="card">
          <canvas ref={priorityCanvasRef} width={400} height={250} />
        </div>
      </div>
      <div className="card" style={{ marginTop: '24px' }}>
        <canvas ref={productivityCanvasRef} width={800} height={250} />
      </div>
    </div>
  );
}
