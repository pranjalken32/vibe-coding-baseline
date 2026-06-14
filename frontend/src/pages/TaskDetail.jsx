import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API = '/api';

export default function TaskDetail() {
  const { taskId } = useParams();
  const { user, token } = useAuth();
  const [task, setTask] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTask();
    fetchTimeline();
  }, [taskId]);

  async function fetchTask() {
    try {
      const res = await fetch(`/api/v1/orgs/${user.orgId}/tasks/${taskId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      setTask(data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchTimeline() {
    try {
      const res = await fetch(`${API}/activity/${taskId}`);
      const data = await res.json();
      setTimeline(data.timeline || []);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!commentText.trim()) return;
    try {
      await fetch(`${API}/comments/${taskId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: commentText, userId: user.id }),
      });
      setCommentText('');
      fetchTimeline();
    } catch (err) {
      console.error(err);
    }
  }

  if (loading) return <p>Loading...</p>;
  if (!task) return <p>Task not found</p>;

  return (
    <div>
      <Link to="/tasks">&larr; Back to Tasks</Link>
      <h1>{task.title}</h1>
      <p>{task.description}</p>
      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
        <span className={`badge ${task.status}`}>{task.status}</span>
        <span className="badge">{task.priority}</span>
        {task.assigneeId?.name && <span>Assigned to: {task.assigneeId.name}</span>}
      </div>

      <h2>Activity Timeline</h2>
      <form onSubmit={handleAddComment} style={{ marginBottom: '20px' }}>
        <textarea
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder="Add a comment..."
          style={{ width: '100%', minHeight: '60px', marginBottom: '8px' }}
        />
        <button type="submit" className="btn btn-primary">Add Comment</button>
      </form>

      <div>
        {timeline.length === 0 ? (
          <p style={{ color: '#999' }}>No activity yet.</p>
        ) : (
          timeline.map((item, idx) => (
            <div key={idx} style={{ borderLeft: '2px solid #ddd', paddingLeft: '16px', marginBottom: '12px' }}>
              {item.type === 'comment' ? (
                <div>
                  <strong>{item.user?.name || 'Unknown'}</strong> commented:
                  <p>{item.text}</p>
                </div>
              ) : (
                <div>
                  <strong>{item.user?.name || 'System'}</strong> {item.action}d the task
                  {item.changes && (
                    <pre style={{ fontSize: '12px', color: '#666' }}>
                      {JSON.stringify(item.changes, null, 2)}
                    </pre>
                  )}
                </div>
              )}
              <small style={{ color: '#999' }}>{new Date(item.timestamp).toLocaleString()}</small>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
