import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

const priorityColors = {
  low: { bg: '#d1fae5', color: '#065f46' },
  medium: { bg: '#dbeafe', color: '#1e40af' },
  high: { bg: '#fed7aa', color: '#9a3412' },
  critical: { bg: '#fecaca', color: '#991b1b' },
};

export default function TaskDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadTask();
    loadComments();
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
      const res = await api.getComments(id);
      setComments(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      await api.createComment(id, { content: newComment });
      setNewComment('');
      loadComments();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!task) return <p style={{ color: '#9ca3af' }}>Loading...</p>;

  const pColor = priorityColors[task.priority] || priorityColors.medium;

  return (
    <div>
      <Link to="/tasks" style={{ color: '#6366f1', fontSize: '14px' }}>&larr; Back to Tasks</Link>
      <div className="card" style={{ marginTop: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: 600 }}>{task.title}</h2>
          <span className={`badge ${task.status}`}>{task.status}</span>
          <span className="badge" style={{ background: pColor.bg, color: pColor.color }}>{task.priority}</span>
        </div>
        {task.description && <p style={{ color: '#666', marginBottom: '12px' }}>{task.description}</p>}
        <div style={{ fontSize: '13px', color: '#9ca3af' }}>
          {task.assigneeId?.name && <span>Assigned to: {task.assigneeId.name}</span>}
          {task.dueDate && <span style={{ marginLeft: '12px' }}>Due: {new Date(task.dueDate).toLocaleDateString()}</span>}
          <span style={{ marginLeft: '12px' }}>Created: {new Date(task.createdAt).toLocaleDateString()}</span>
        </div>
      </div>

      <div className="card" style={{ marginTop: '16px' }}>
        <h3 style={{ marginBottom: '12px' }}>Activity Timeline</h3>
        {error && <div className="error-msg">{error}</div>}
        <form onSubmit={handleAddComment} style={{ marginBottom: '16px' }}>
          <div className="form-group">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add a comment..."
              rows={2}
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ fontSize: '13px' }}>
            Add Comment
          </button>
        </form>
        {comments.length === 0 ? (
          <p style={{ color: '#9ca3af', fontSize: '14px' }}>No activity yet.</p>
        ) : (
          <div>
            {comments.map((c) => (
              <div key={c._id} style={{ borderLeft: '3px solid #e5e7eb', paddingLeft: '12px', marginBottom: '12px' }}>
                <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '4px' }}>
                  <strong>{c.userId?.name || 'Unknown'}</strong>
                  {' · '}
                  {c.type !== 'comment' && <span className="badge" style={{ fontSize: '11px', marginRight: '4px' }}>{c.type}</span>}
                  {new Date(c.createdAt).toLocaleString()}
                </div>
                <p style={{ fontSize: '14px', margin: 0 }}>{c.content}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
