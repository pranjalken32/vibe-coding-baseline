import { useState, useEffect, useRef } from 'react';
import { api } from '../utils/api';

const STATUS_COLORS = { open: '#3b82f6', in_progress: '#f59e0b', review: '#8b5cf6', done: '#10b981' };
const PRIORITY_COLORS = { low: '#10b981', medium: '#3b82f6', high: '#f97316', critical: '#ef4444' };

function drawBarChart(canvas, data, colors, title) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const entries = Object.entries(data);
  if (entries.length === 0) return;

  const maxVal = Math.max(...entries.map(([, v]) => v), 1);
  const barW = Math.min(60, (w - 60) / entries.length - 10);
  const chartH = h - 60;

  ctx.fillStyle = '#374151';
  ctx.font = '14px sans-serif';
  ctx.fillText(title, 10, 20);

  entries.forEach(([label, value], i) => {
    const x = 40 + i * (barW + 10);
    const barH = (value / maxVal) * (chartH - 20);
    const y = chartH - barH + 30;

    ctx.fillStyle = colors[label] || '#6366f1';
    ctx.fillRect(x, y, barW, barH);

    ctx.fillStyle = '#374151';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + barW / 2, h - 5);
    ctx.fillText(String(value), x + barW / 2, y - 5);
  });
}

export default function Reports() {
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const statusCanvas = useRef(null);
  const priorityCanvas = useRef(null);

  useEffect(() => {
    loadReport();
  }, []);

  useEffect(() => {
    if (report) {
      drawBarChart(statusCanvas.current, report.statusBreakdown, STATUS_COLORS, 'Tasks by Status');
      drawBarChart(priorityCanvas.current, report.priorityBreakdown, PRIORITY_COLORS, 'Tasks by Priority');
    }
  }, [report]);

  async function loadReport() {
    try {
      const res = await api.getReportSummary();
      setReport(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleExport() {
    try {
      const res = await api.exportReport();
      const blob = new Blob([res], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'tasks-report.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Reports</h1>
        <button className="btn btn-primary" onClick={handleExport}>Export CSV</button>
      </div>
      {error && <div className="error-msg">{error}</div>}
      {report && (
        <>
          <div className="grid-2" style={{ marginBottom: '20px' }}>
            <div className="card">
              <h3 style={{ fontSize: '14px', color: '#6b7280' }}>Total Tasks</h3>
              <p style={{ fontSize: '28px', fontWeight: 700 }}>{report.totalTasks}</p>
            </div>
            <div className="card">
              <h3 style={{ fontSize: '14px', color: '#6b7280' }}>Completion Rate</h3>
              <p style={{ fontSize: '28px', fontWeight: 700 }}>{report.completionRate}%</p>
            </div>
          </div>
          <div className="grid-2">
            <div className="card">
              <canvas ref={statusCanvas} width={350} height={250} />
            </div>
            <div className="card">
              <canvas ref={priorityCanvas} width={350} height={250} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
