import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../utils/api';

const priorityColors = {
  low: { bg: '#d1fae5', color: '#065f46' },
  medium: { bg: '#dbeafe', color: '#1e40af' },
  high: { bg: '#fed7aa', color: '#9a3412' },
  critical: { bg: '#fecaca', color: '#991b1b' },
};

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

function ActivityIcon({ type }) {
  const iconStyle = { width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 };
  if (type === 'comment') {
    return (
      <div style={{ ...iconStyle, background: '#dbeafe' }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      </div>
    );
  }
  if (type === 'status_changed') {
    return (
      <div style={{ ...iconStyle, background: '#fef3c7' }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </svg>
      </div>
    );
  }
  if (type === 'assigned' || type === 'unassigned') {
    return (
      <div style={{ ...iconStyle, background: '#d1fae5' }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="8.5" cy="7" r="4" />
        </svg>
      </div>
    );
  }
  return <div style={{ ...iconStyle, background: '#f3f4f6' }} />;
}

function ActivityItem({ item, isLast }) {
  const actor = item.actorId?.name || item.actorId?.email || 'Someone';

  let title = '';
  let body = null;

  if (item.type === 'comment') {
    title = `${actor} commented`;
    body = (
      <div style={{ marginTop: '6px', whiteSpace: 'pre-wrap', fontSize: '14px', lineHeight: 1.5, color: '#374151' }}>
        {renderCommentText(item.comment?.body)}
      </div>
    );
  } else if (item.type === 'status_changed') {
    title = `${actor} changed status`;
    body = (
      <div style={{ marginTop: '4px', color: '#6b7280', fontSize: '13px' }}>
        <span className="badge" style={{ fontSize: '11px', marginRight: '4px' }}>{formatStatus(item.oldStatus)}</span>
        →
        <span className="badge" style={{ fontSize: '11px', marginLeft: '4px', fontWeight: 700 }}>{formatStatus(item.newStatus)}</span>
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
    <div style={{ display: 'flex', gap: '12px', position: 'relative' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <ActivityIcon type={item.type} />
        {!isLast && <div style={{ width: '2px', flex: 1, background: '#e5e7eb', marginTop: '4px' }} />}
      </div>
      <div style={{ flex: 1, paddingBottom: isLast ? '0' : '16px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '12px' }}>
          <div style={{ fontSize: '14px', fontWeight: 600, color: '#111827' }}>{title}</div>
          <div style={{ fontSize: '12px', color: '#9ca3af', whiteSpace: 'nowrap' }}>{timeAgo(item.createdAt)}</div>
        </div>
        {body}
      </div>
    </div>
  );
}

export default function TaskDetail() {
  const { id } = useParams();
  const [task, setTask] = useState(null);
  const [activity, setActivity] = useState([]);
  const [comment, setComment] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');

  const activitySorted = useMemo(() => {
    return [...activity].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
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
            <span className={`badge ${task.status}`}>{formatStatus(task.status)}</span>
            {task.priority && (
              <span className="badge" style={{ background: pColor.bg, color: pColor.color }}>
                {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
              </span>
            )}
          </div>
        </div>
        <Link to="/tasks" className="btn btn-secondary">Back</Link>
      </div>

      {error && <div className="error-msg">{error}</div>}

      <div className="card" style={{ marginBottom: '16px' }}>
        <h3 style={{ marginBottom: '10px', fontSize: '15px' }}>Details</h3>
        {task.description ? (
          <p style={{ whiteSpace: 'pre-wrap', marginBottom: '12px' }}>{task.description}</p>
        ) : (
          <p style={{ color: '#9ca3af', marginBottom: '12px' }}>No description.</p>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '13px', color: '#6b7280' }}>
          <div>
            <strong>Assignee:</strong> {task.assigneeId?.name || 'Unassigned'}
          </div>
          <div>
            <strong>Created by:</strong> {task.createdBy?.name || 'Unknown'}
          </div>
          {task.dueDate && (
            <div>
              <strong>Due:</strong> {new Date(task.dueDate).toLocaleDateString()}
            </div>
          )}
          <div>
            <strong>Created:</strong> {new Date(task.createdAt).toLocaleDateString()}
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '16px' }}>
        <h3 style={{ marginBottom: '10px', fontSize: '15px' }}>Add Comment</h3>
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
            <button className="btn btn-primary" disabled={posting || !comment.trim()}>
              {posting ? 'Posting...' : 'Post Comment'}
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <h3 style={{ marginBottom: '16px', fontSize: '15px' }}>Activity Timeline</h3>
        {activitySorted.length === 0 ? (
          <p style={{ color: '#9ca3af' }}>No activity yet.</p>
        ) : (
          <div>
            {activitySorted.map((item, idx) => (
              <ActivityItem key={item._id} item={item} isLast={idx === activitySorted.length - 1} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
