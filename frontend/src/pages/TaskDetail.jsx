import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

export default function TaskDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [activity, setActivity] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('comments');

  useEffect(() => {
    loadTask();
    loadComments();
    loadActivity();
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
    } catch {
      // silent
    }
  }

  async function loadActivity() {
    try {
      const res = await api.getTaskActivity(id);
      setActivity(res.data);
    } catch {
      // silent
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      await api.createTaskComment(id, { content: newComment });
      setNewComment('');
      loadComments();
      loadActivity();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDeleteComment(commentId) {
    if (!confirm('Delete this comment?')) return;
    try {
      await api.deleteTaskComment(id, commentId);
      loadComments();
      loadActivity();
    } catch (err) {
      setError(err.message);
    }
  }

  if (error && !task) return <div className="error-msg">{error}</div>;
  if (!task) return <div>Loading...</div>;

  return (
    <div>
      <div style={{ marginBottom: '16px' }}>
        <Link to="/tasks" style={{ color: '#3b82f6', textDecoration: 'none' }}>&larr; Back to Tasks</Link>
      </div>
      <div className="card" style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', marginBottom: '8px' }}>{task.title}</h1>
        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
          <span className={`badge ${task.status}`}>{task.status}</span>
          <span className="badge" style={{ background: '#dbeafe', color: '#1e40af' }}>{task.priority}</span>
        </div>
        {task.description && <p style={{ color: '#4b5563', marginBottom: '12px' }}>{task.description}</p>}
        <div style={{ fontSize: '13px', color: '#6b7280' }}>
          {task.assigneeId?.name && <div>Assigned to: {task.assigneeId.name}</div>}
          {task.createdBy?.name && <div>Created by: {task.createdBy.name}</div>}
          {task.dueDate && <div>Due: {new Date(task.dueDate).toLocaleDateString()}</div>}
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
        <button
          className={`btn ${activeTab === 'comments' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('comments')}
        >
          Comments ({comments.length})
        </button>
        <button
          className={`btn ${activeTab === 'activity' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('activity')}
        >
          Activity Timeline
        </button>
      </div>

      {activeTab === 'comments' && (
        <div>
          <form onSubmit={handleAddComment} style={{ marginBottom: '16px', display: 'flex', gap: '8px' }}>
            <input
              type="text"
              value={newComment}
              onChange={e => setNewComment(e.target.value)}
              placeholder="Add a comment..."
              style={{ flex: 1, padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: '6px' }}
            />
            <button type="submit" className="btn btn-primary">Post</button>
          </form>
          {comments.length === 0 ? (
            <p style={{ color: '#9ca3af' }}>No comments yet.</p>
          ) : (
            comments.map(c => (
              <div key={c._id} style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '12px', marginBottom: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <strong style={{ fontSize: '13px' }}>{c.userId?.name || 'Unknown'}</strong>
                  <span style={{ fontSize: '11px', color: '#9ca3af' }}>{new Date(c.createdAt).toLocaleString()}</span>
                </div>
                <p style={{ margin: 0, fontSize: '14px' }}>{c.content}</p>
                {(user?.role === 'admin' || user?.id === c.userId?._id) && (
                  <button onClick={() => handleDeleteComment(c._id)} style={{ fontSize: '11px', color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', marginTop: '4px' }}>
                    Delete
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'activity' && (
        <div>
          {activity.length === 0 ? (
            <p style={{ color: '#9ca3af' }}>No activity yet.</p>
          ) : (
            <div style={{ borderLeft: '2px solid #e5e7eb', paddingLeft: '16px' }}>
              {activity.map((item, i) => (
                <div key={i} style={{ marginBottom: '16px', position: 'relative' }}>
                  <div style={{ position: 'absolute', left: '-22px', top: '4px', width: '10px', height: '10px', borderRadius: '50%', background: item.type === 'comment' ? '#3b82f6' : '#10b981' }} />
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>
                    {new Date(item.timestamp).toLocaleString()}
                  </div>
                  {item.type === 'comment' ? (
                    <div style={{ fontSize: '14px' }}>
                      <strong>{item.userName || 'User'}</strong> commented: {item.content}
                    </div>
                  ) : (
                    <div style={{ fontSize: '14px' }}>
                      Task <strong>{item.action}</strong>
                      {item.changes && typeof item.changes === 'object' && (
                        <span style={{ color: '#6b7280' }}> — {JSON.stringify(item.changes)}</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
