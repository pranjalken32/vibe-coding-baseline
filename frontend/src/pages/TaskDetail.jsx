import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

const priorityColors = {
  low: '#22c55e',
  medium: '#3b82f6',
  high: '#f97316',
  critical: '#ef4444',
};

export default function TaskDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [auditEntries, setAuditEntries] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadTask();
    loadComments();
    loadAuditEntries();
  }, [id]);

  async function loadTask() {
    try {
      const res = await api.getTask(id);
      setTask(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadComments() {
    try {
      const res = await api.getTaskComments(id);
      setComments(res.data);
    } catch {}
  }

  async function loadAuditEntries() {
    try {
      const res = await api.getAuditLogs(`?resource=task&resourceId=${id}`);
      setAuditEntries(res.data || []);
    } catch {}
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      await api.createTaskComment(id, { content: newComment });
      setNewComment('');
      loadComments();
    } catch (err) {
      setError(err.message);
    }
  }

  function buildTimeline() {
    const items = [];

    auditEntries.forEach(entry => {
      const changes = entry.changes || {};
      if (changes.before && changes.after) {
        if (changes.before.status !== changes.after.status) {
          items.push({
            type: 'status_change',
            actor: entry.userId?.name || 'Unknown',
            from: changes.before.status,
            to: changes.after.status,
            timestamp: entry.timestamp || entry.createdAt,
          });
        }
        if (changes.before.assigneeId !== changes.after.assigneeId && changes.after.assigneeId) {
          items.push({
            type: 'assignee_change',
            actor: entry.userId?.name || 'Unknown',
            timestamp: entry.timestamp || entry.createdAt,
          });
        }
      }
    });

    comments.forEach(c => {
      items.push({
        type: 'comment',
        actor: c.userId?.name || 'Unknown',
        content: c.content,
        timestamp: c.createdAt,
      });
    });

    items.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    return items;
  }

  if (!task) {
    return <div>{error ? <div className="error-msg">{error}</div> : <p>Loading...</p>}</div>;
  }

  const timeline = buildTimeline();

  return (
    <div>
      <h1>{task.title}</h1>
      {error && <div className="error-msg">{error}</div>}

      <div className="card" style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
          <span className={`badge ${task.status}`}>{task.status}</span>
          <span style={{
            background: priorityColors[task.priority] || '#3b82f6',
            color: '#fff',
            padding: '2px 8px',
            borderRadius: '12px',
            fontSize: '12px',
            fontWeight: 600,
          }}>
            {task.priority}
          </span>
        </div>
        {task.description && <p style={{ marginBottom: '12px' }}>{task.description}</p>}
        <div style={{ fontSize: '13px', color: '#6b7280' }}>
          {task.assigneeId?.name && <div>Assigned to: {task.assigneeId.name}</div>}
          {task.createdBy?.name && <div>Created by: {task.createdBy.name}</div>}
          {task.dueDate && <div>Due: {new Date(task.dueDate).toLocaleDateString()}</div>}
          <div>Created: {new Date(task.createdAt).toLocaleString()}</div>
        </div>
      </div>

      <h2 style={{ marginBottom: '12px' }}>Activity Timeline</h2>
      <div className="card" style={{ marginBottom: '20px' }}>
        {timeline.length === 0 ? (
          <p style={{ color: '#9ca3af' }}>No activity yet.</p>
        ) : (
          timeline.map((item, i) => (
            <div key={i} style={{ padding: '10px 0', borderBottom: i < timeline.length - 1 ? '1px solid #f3f4f6' : 'none' }}>
              {item.type === 'status_change' && (
                <div>
                  <strong>{item.actor}</strong> changed status from <em>{item.from}</em> to <em>{item.to}</em>
                </div>
              )}
              {item.type === 'assignee_change' && (
                <div><strong>{item.actor}</strong> changed the assignee</div>
              )}
              {item.type === 'comment' && (
                <div>
                  <strong>{item.actor}</strong> commented:
                  <div style={{ marginTop: '4px', padding: '8px', background: '#f9fafb', borderRadius: '6px' }}>{item.content}</div>
                </div>
              )}
              <div style={{ fontSize: '11px', color: '#9ca3af', marginTop: '4px' }}>
                {new Date(item.timestamp).toLocaleString()}
              </div>
            </div>
          ))
        )}
      </div>

      <h2 style={{ marginBottom: '12px' }}>Add Comment</h2>
      <form onSubmit={handleAddComment} className="card">
        <textarea
          value={newComment}
          onChange={e => setNewComment(e.target.value)}
          placeholder="Write a comment..."
          style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px', marginBottom: '8px', minHeight: '80px' }}
        />
        <button type="submit" className="btn btn-primary">Post Comment</button>
      </form>
    </div>
  );
}
