import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import PriorityBadge from '../components/PriorityBadge';

export default function TaskDetail({ taskId, onBack }) {
  const { token, user } = useAuth();
  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [auditLog, setAuditLog] = useState([]);

  useEffect(() => {
    if (token && user?.orgId && taskId) {
      fetchTask();
      fetchComments();
      fetchAuditLog();
    }
  }, [token, user, taskId]);

  const fetchTask = async () => {
    try {
      const res = await fetch(`/api/v1/orgs/${user.orgId}/tasks/${taskId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) setTask(data.data);
    } catch (err) {
      console.error('Failed to fetch task:', err);
    }
  };

  const fetchComments = async () => {
    try {
      const res = await fetch(`/api/v1/orgs/${user.orgId}/tasks/${taskId}/comments`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) setComments(data.data);
    } catch (err) {
      console.error('Failed to fetch comments:', err);
    }
  };

  const fetchAuditLog = async () => {
    try {
      const res = await fetch(`/api/v1/orgs/${user.orgId}/audit-logs?resourceId=${taskId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) setAuditLog(data.data || []);
    } catch (err) {
      console.error('Failed to fetch audit log:', err);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      const res = await fetch(`/api/v1/orgs/${user.orgId}/tasks/${taskId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content: newComment }),
      });
      const data = await res.json();
      if (data.success) {
        setComments(prev => [...prev, data.data]);
        setNewComment('');
      }
    } catch (err) {
      console.error('Failed to add comment:', err);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await fetch(`/api/v1/orgs/${user.orgId}/tasks/${taskId}/comments/${commentId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      setComments(prev => prev.filter(c => c._id !== commentId));
    } catch (err) {
      console.error('Failed to delete comment:', err);
    }
  };

  if (!task) return <div style={{ padding: '24px' }}>Loading...</div>;

  const timeline = [
    ...comments.map(c => ({ type: 'comment', date: c.createdAt, data: c })),
    ...auditLog.map(a => ({ type: 'audit', date: a.timestamp, data: a })),
  ].sort((a, b) => new Date(a.date) - new Date(b.date));

  return (
    <div style={{ padding: '24px', maxWidth: '800px' }}>
      <button onClick={onBack} style={{ marginBottom: '16px', cursor: 'pointer', background: 'none', border: 'none', color: '#1976d2' }}>
        &larr; Back to Tasks
      </button>

      <div className="card" style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
          <h2 style={{ margin: 0 }}>{task.title}</h2>
          <span className={`badge ${task.status}`}>{task.status}</span>
          <PriorityBadge priority={task.priority} />
        </div>
        {task.description && <p style={{ color: '#555' }}>{task.description}</p>}
        <div style={{ fontSize: '0.85rem', color: '#888', marginTop: '12px' }}>
          <span>Assigned to: {task.assigneeId?.name || 'Unassigned'}</span>
          {task.dueDate && <span style={{ marginLeft: '16px' }}>Due: {new Date(task.dueDate).toLocaleDateString()}</span>}
        </div>
      </div>

      <h3>Activity Timeline</h3>
      <div style={{ borderLeft: '2px solid #e0e0e0', paddingLeft: '20px', marginBottom: '24px' }}>
        {timeline.length === 0 ? (
          <p style={{ color: '#888' }}>No activity yet</p>
        ) : (
          timeline.map((item, idx) => (
            <div key={idx} style={{ marginBottom: '16px', position: 'relative' }}>
              <div style={{ position: 'absolute', left: '-26px', top: '4px', width: '10px', height: '10px', borderRadius: '50%', background: item.type === 'comment' ? '#1976d2' : '#ff9800' }} />
              <div style={{ fontSize: '0.75rem', color: '#888' }}>{new Date(item.date).toLocaleString()}</div>
              {item.type === 'comment' ? (
                <div style={{ background: '#f5f5f5', padding: '8px 12px', borderRadius: '6px', marginTop: '4px' }}>
                  <strong>{item.data.userId?.name || 'User'}</strong>
                  <p style={{ margin: '4px 0 0' }}>{item.data.content}</p>
                  {item.data.userId?._id === user.id && (
                    <button onClick={() => handleDeleteComment(item.data._id)} style={{ fontSize: '0.7rem', color: '#c62828', border: 'none', background: 'none', cursor: 'pointer', marginTop: '4px' }}>Delete</button>
                  )}
                </div>
              ) : (
                <div style={{ fontSize: '0.85rem', color: '#555', marginTop: '4px' }}>
                  <em>{item.data.action}</em> on {item.data.resource}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      <h3>Add Comment</h3>
      <form onSubmit={handleAddComment} style={{ display: 'flex', gap: '8px' }}>
        <input
          type="text"
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Write a comment..."
          style={{ flex: 1, padding: '8px 12px', border: '1px solid #ddd', borderRadius: '4px' }}
        />
        <button type="submit" className="btn btn-primary">Post</button>
      </form>
    </div>
  );
}
