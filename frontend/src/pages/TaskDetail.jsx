import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

function formatStatus(status) {
  if (!status) return '';
  return status.replace(/_/g, ' ');
}

function timeAgo(dateStr) {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function renderCommentText(text) {
  const parts = String(text || '').split(/(@[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i);
  return parts.map((part, idx) => {
    if (/^@[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(part)) {
      return (
        <span
          key={idx}
          style={{
            background: '#e0f2fe',
            color: '#075985',
            borderRadius: '4px',
            padding: '1px 4px',
            fontWeight: 600,
          }}
        >
          {part}
        </span>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

const activityTypeIcons = {
  comment: { symbol: '\u{1F4AC}', color: '#3b82f6' },
  status_changed: { symbol: '\u{1F504}', color: '#f59e0b' },
  assigned: { symbol: '\u{1F464}', color: '#10b981' },
  unassigned: { symbol: '\u{1F6AB}', color: '#ef4444' },
};

function ActivityItem({ item, currentUserId, onEdit, onDelete }) {
  const actor = item.actorId?.name || item.actorId?.email || 'Someone';
  const isOwner = item.actorId?._id === currentUserId;
  const icon = activityTypeIcons[item.type] || { symbol: '\u{1F4CB}', color: '#6b7280' };

  let title = '';
  let body = null;

  if (item.type === 'comment') {
    title = `${actor} commented`;
    body = (
      <div style={{ marginTop: '6px', whiteSpace: 'pre-wrap' }}>
        {renderCommentText(item.comment?.body)}
        {item.comment?.editedAt && (
          <span style={{ fontSize: '11px', color: '#9ca3af', marginLeft: '8px', fontStyle: 'italic' }}>
            (edited)
          </span>
        )}
      </div>
    );
  } else if (item.type === 'status_changed') {
    title = `${actor} changed status`;
    body = (
      <div style={{ marginTop: '6px', color: '#6b7280', fontSize: '13px' }}>
        {formatStatus(item.oldStatus)} &rarr; <strong style={{ color: '#111827' }}>{formatStatus(item.newStatus)}</strong>
      </div>
    );
  } else if (item.type === 'assigned') {
    const to = item.toAssigneeId?.name || item.toAssigneeId?.email || 'someone';
    title = `${actor} assigned ${to}`;
  } else if (item.type === 'unassigned') {
    title = `${actor} removed the assignee`;
  } else {
    title = `${actor} updated the task`;
  }

  return (
    <div style={{ padding: '12px 0', borderBottom: '1px solid #f3f4f6', display: 'flex', gap: '10px' }}>
      <div
        style={{
          width: '28px',
          height: '28px',
          borderRadius: '50%',
          backgroundColor: `${icon.color}15`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          fontSize: '14px',
          marginTop: '2px',
        }}
      >
        {icon.symbol}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '12px' }}>
          <div style={{ fontSize: '14px', fontWeight: 600 }}>{title}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ fontSize: '12px', color: '#9ca3af' }}>{timeAgo(item.createdAt)}</div>
            {item.type === 'comment' && isOwner && (
              <div style={{ display: 'flex', gap: '4px' }}>
                <button
                  onClick={() => onEdit(item)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#6b7280',
                    cursor: 'pointer',
                    fontSize: '12px',
                    padding: '2px 4px',
                  }}
                >
                  Edit
                </button>
                <button
                  onClick={() => onDelete(item._id)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#dc2626',
                    cursor: 'pointer',
                    fontSize: '12px',
                    padding: '2px 4px',
                  }}
                >
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
        {body}
      </div>
    </div>
  );
}

export default function TaskDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [task, setTask] = useState(null);
  const [activity, setActivity] = useState([]);
  const [comment, setComment] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');
  const [activityFilter, setActivityFilter] = useState('all');
  const [editingComment, setEditingComment] = useState(null);
  const [editBody, setEditBody] = useState('');

  const activitySorted = useMemo(() => {
    let filtered = [...activity];
    if (activityFilter !== 'all') {
      filtered = filtered.filter(a => a.type === activityFilter);
    }
    return filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [activity, activityFilter]);

  const activityCounts = useMemo(() => {
    const counts = { all: activity.length, comment: 0, status_changed: 0, assigned: 0, unassigned: 0 };
    activity.forEach(a => { if (counts[a.type] !== undefined) counts[a.type] += 1; });
    return counts;
  }, [activity]);

  useEffect(() => {
    load();
  }, [id]);

  async function load() {
    setError('');
    try {
      const [taskRes, activityRes] = await Promise.all([
        api.getTask(id),
        api.getTaskActivity(id, '?limit=100'),
      ]);
      setTask(taskRes.data);
      setActivity(activityRes.data || []);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handlePostComment(e) {
    e.preventDefault();
    if (!comment.trim()) return;
    setPosting(true);
    setError('');
    try {
      const res = await api.addTaskComment(id, { body: comment });
      setActivity(prev => [res.data, ...prev]);
      setComment('');
    } catch (err) {
      setError(err.message);
    }
    setPosting(false);
  }

  async function handleEditComment(e) {
    e.preventDefault();
    if (!editBody.trim() || !editingComment) return;
    setPosting(true);
    setError('');
    try {
      const res = await api.editTaskComment(id, editingComment._id, { body: editBody });
      setActivity(prev => prev.map(a => a._id === editingComment._id ? res.data : a));
      setEditingComment(null);
      setEditBody('');
    } catch (err) {
      setError(err.message);
    }
    setPosting(false);
  }

  async function handleDeleteComment(activityId) {
    if (!confirm('Delete this comment?')) return;
    try {
      await api.deleteTaskComment(id, activityId);
      setActivity(prev => prev.filter(a => a._id !== activityId));
    } catch (err) {
      setError(err.message);
    }
  }

  function startEditing(item) {
    setEditingComment(item);
    setEditBody(item.comment?.body || '');
  }

  function cancelEditing() {
    setEditingComment(null);
    setEditBody('');
  }

  const priorityColors = {
    low: { bg: '#d1fae5', color: '#065f46' },
    medium: { bg: '#dbeafe', color: '#1e40af' },
    high: { bg: '#fed7aa', color: '#9a3412' },
    critical: { bg: '#fecaca', color: '#991b1b' },
  };

  if (!task) {
    return (
      <div>
        <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h1>Task</h1>
          <Link to="/tasks" className="btn btn-secondary">Back</Link>
        </div>
        {error && <div className="error-msg">{error}</div>}
        <p style={{ color: '#9ca3af' }}>Loading...</p>
      </div>
    );
  }

  const pColor = priorityColors[task.priority] || priorityColors.medium;

  return (
    <div>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ marginBottom: '6px' }}>{task.title}</h1>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span className={`badge ${task.status}`}>{task.status}</span>
            {task.priority && (
              <span className="badge" style={{ background: pColor.bg, color: pColor.color }}>
                {task.priority}
              </span>
            )}
          </div>
        </div>
        <Link to="/tasks" className="btn btn-secondary">Back</Link>
      </div>

      {error && <div className="error-msg">{error}</div>}

      <div className="card" style={{ marginBottom: '16px' }}>
        {task.description ? (
          <p style={{ whiteSpace: 'pre-wrap' }}>{task.description}</p>
        ) : (
          <p style={{ color: '#9ca3af' }}>No description.</p>
        )}
        <div style={{ marginTop: '12px', fontSize: '12px', color: '#6b7280', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          {task.assigneeId?.name && <span>Assignee: {task.assigneeId.name}</span>}
          {task.dueDate && <span>Due: {new Date(task.dueDate).toLocaleDateString()}</span>}
          {task.createdBy?.name && <span>Created by: {task.createdBy.name}</span>}
          <span>Created: {new Date(task.createdAt).toLocaleDateString()}</span>
        </div>
      </div>

      {/* Comment form */}
      <div className="card" style={{ marginBottom: '16px' }}>
        <h3 style={{ marginBottom: '10px' }}>
          {editingComment ? 'Edit Comment' : 'Comments'}
        </h3>

        {editingComment ? (
          <form onSubmit={handleEditComment}>
            <textarea
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              rows={3}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #f59e0b',
                borderRadius: '6px',
                fontSize: '14px',
                resize: 'vertical',
              }}
            />
            <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
              <button className="btn btn-primary" disabled={posting}>
                {posting ? 'Saving...' : 'Save Edit'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={cancelEditing}>
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handlePostComment}>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write a comment. Mention someone with @email@example.com"
              rows={3}
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                fontSize: '14px',
                resize: 'vertical',
              }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
              <div style={{ fontSize: '12px', color: '#9ca3af' }}>
                Tip: use @someone@company.com to notify them.
              </div>
              <button className="btn btn-primary" disabled={posting}>
                {posting ? 'Posting...' : 'Post comment'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Activity Timeline */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h3>Activity Timeline</h3>
          <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
            {[
              { key: 'all', label: 'All' },
              { key: 'comment', label: 'Comments' },
              { key: 'status_changed', label: 'Status' },
              { key: 'assigned', label: 'Assignments' },
            ].map(f => (
              <button
                key={f.key}
                onClick={() => setActivityFilter(f.key)}
                style={{
                  padding: '3px 10px',
                  border: '1px solid',
                  borderColor: activityFilter === f.key ? '#2563eb' : '#d1d5db',
                  borderRadius: '12px',
                  background: activityFilter === f.key ? '#eff6ff' : 'white',
                  color: activityFilter === f.key ? '#2563eb' : '#6b7280',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: 500,
                }}
              >
                {f.label} ({activityCounts[f.key] || 0})
              </button>
            ))}
          </div>
        </div>

        {activitySorted.length === 0 ? (
          <p style={{ color: '#9ca3af' }}>No activity yet.</p>
        ) : (
          <div>
            {activitySorted.map(item => (
              <ActivityItem
                key={item._id}
                item={item}
                currentUserId={user?.id}
                onEdit={startEditing}
                onDelete={handleDeleteComment}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
