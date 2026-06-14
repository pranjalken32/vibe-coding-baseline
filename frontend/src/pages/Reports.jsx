import { useState, useEffect, useRef } from 'react';
import { api } from '../utils/api';

function drawBarChart(canvas, labels, values, colors, title) {
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);

  const padding = 50;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  const maxVal = Math.max(...values, 1);
  const barWidth = chartWidth / labels.length * 0.7;
  const gap = chartWidth / labels.length * 0.3;

  ctx.fillStyle = '#1f2937';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, width / 2, 20);

  labels.forEach((label, i) => {
    const x = padding + i * (barWidth + gap) + gap / 2;
    const barHeight = (values[i] / maxVal) * chartHeight;
    const y = padding + chartHeight - barHeight;

    ctx.fillStyle = colors[i % colors.length];
    ctx.fillRect(x, y, barWidth, barHeight);

    ctx.fillStyle = '#374151';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + barWidth / 2, height - 10);
    ctx.fillText(values[i].toString(), x + barWidth / 2, y - 5);
  });
}

function drawPieChart(canvas, labels, values, colors, title) {
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  ctx.clearRect(0, 0, width, height);

  const centerX = width / 2;
  const centerY = height / 2 + 10;
  const radius = Math.min(width, height) / 2 - 40;
  const total = values.reduce((a, b) => a + b, 0) || 1;

  ctx.fillStyle = '#1f2937';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, width / 2, 20);

  let startAngle = -Math.PI / 2;
  labels.forEach((label, i) => {
    const sliceAngle = (values[i] / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
    ctx.closePath();
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();

    const midAngle = startAngle + sliceAngle / 2;
    const labelX = centerX + (radius * 0.7) * Math.cos(midAngle);
    const labelY = centerY + (radius * 0.7) * Math.sin(midAngle);
    ctx.fillStyle = '#fff';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    if (values[i] > 0) {
      ctx.fillText(`${label} (${values[i]})`, labelX, labelY);
    }

    startAngle += sliceAngle;
  });
}

export default function Reports() {
  const [statusData, setStatusData] = useState(null);
  const [priorityData, setPriorityData] = useState(null);
  const [completionData, setCompletionData] = useState(null);
  const [workloadData, setWorkloadData] = useState(null);
  const [error, setError] = useState('');

  const statusCanvas = useRef(null);
  const priorityCanvas = useRef(null);
  const completionCanvas = useRef(null);
  const workloadCanvas = useRef(null);

  useEffect(() => {
    Promise.all([
      api.getReportStatus(),
      api.getReportPriority(),
      api.getReportCompletion(),
      api.getReportWorkload(),
    ])
      .then(([s, p, c, w]) => {
        setStatusData(s.data);
        setPriorityData(p.data);
        setCompletionData(c.data);
        setWorkloadData(w.data);
      })
      .catch(err => setError(err.message));
  }, []);

  useEffect(() => {
    if (statusData && statusCanvas.current) {
      const labels = Object.keys(statusData);
      const values = Object.values(statusData);
      const colors = ['#3b82f6', '#f59e0b', '#8b5cf6', '#10b981'];
      drawPieChart(statusCanvas.current, labels, values, colors, 'Tasks by Status');
    }
  }, [statusData]);

  useEffect(() => {
    if (priorityData && priorityCanvas.current) {
      const labels = Object.keys(priorityData);
      const values = Object.values(priorityData);
      const colors = ['#6ee7b7', '#fbbf24', '#f87171', '#dc2626'];
      drawBarChart(priorityCanvas.current, labels, values, colors, 'Tasks by Priority');
    }
  }, [priorityData]);

  useEffect(() => {
    if (completionData && completionCanvas.current) {
      const labels = ['Completed', 'Remaining'];
      const values = [completionData.completed, completionData.total - completionData.completed];
      const colors = ['#10b981', '#e5e7eb'];
      drawPieChart(completionCanvas.current, labels, values, colors, `Completion Rate: ${completionData.rate}%`);
    }
  }, [completionData]);

  useEffect(() => {
    if (workloadData && workloadCanvas.current) {
      const labels = workloadData.map(w => w.name.split(' ')[0]);
      const values = workloadData.map(w => w.assigned);
      const colors = ['#6366f1', '#8b5cf6', '#a78bfa', '#c4b5fd', '#ddd6fe'];
      drawBarChart(workloadCanvas.current, labels, values, colors, 'Workload Distribution');
    }
  }, [workloadData]);

  if (error) return <div className="error-msg">{error}</div>;

  return (
    <div>
      <div className="page-header">
        <h1>Reports</h1>
      </div>
      <div className="grid-2">
        <div className="stat-card">
          <canvas ref={statusCanvas} width={400} height={300}></canvas>
        </div>
        <div className="stat-card">
          <canvas ref={priorityCanvas} width={400} height={300}></canvas>
        </div>
        <div className="stat-card">
          <canvas ref={completionCanvas} width={400} height={300}></canvas>
        </div>
        <div className="stat-card">
          <canvas ref={workloadCanvas} width={400} height={300}></canvas>
        </div>
      </div>
    </div>
  );
}
