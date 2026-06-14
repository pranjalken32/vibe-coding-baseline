import { Link } from 'react-router-dom';

const priorityConfig = {
  low: { bg: '#d1fae5', color: '#065f46', border: '#6ee7b7', icon: '▽', label: 'Low' },
  medium: { bg: '#dbeafe', color: '#1e40af', border: '#93c5fd', icon: '◆', label: 'Medium' },
  high: { bg: '#fed7aa', color: '#9a3412', border: '#fdba74', icon: '▲', label: 'High' },
  critical: { bg: '#fecaca', color: '#991b1b', border: '#f87171', icon: '⬆', label: 'Critical' },
};

function getPriorityStyle(priority) {
  const key = priority?.toLowerCase();
  return priorityConfig[key] || priorityConfig.medium;
}

export default function TaskCard({ task, onEdit, onDelete, canEdit, canDelete }) {
  const prio = getPriorityStyle(task.priority);
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';
  const isCritical = task.priority === 'critical';

  return (
    <div
      className="card"
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        borderLeft: `4px solid ${prio.border}`,
        ...(isCritical ? { boxShadow: '0 1px 3px rgba(239, 68, 68, 0.3)' } : {}),
      }}
    >
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600 }}>
            <Link to={`/tasks/${task._id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
              {task.title}
            </Link>
          </h3>
          <span className={`badge ${task.status}`}>{task.status}</span>
          <span
            className="badge"
            style={{
              background: prio.bg,
              color: prio.color,
              border: `1px solid ${prio.border}`,
              fontWeight: 700,
            }}
          >
            {prio.icon} {prio.label}
          </span>
          {isOverdue && (
            <span
              className="badge"
              style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fca5a5' }}
            >
              Overdue
            </span>
          )}
        </div>
        {task.description && (
          <p style={{ fontSize: '14px', color: '#666', marginBottom: '8px' }}>{task.description}</p>
        )}
        <div style={{ fontSize: '12px', color: '#9ca3af', display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          {task.assigneeId?.name && <span>Assigned to: {task.assigneeId.name}</span>}
          {task.dueDate && (
            <span style={isOverdue ? { color: '#dc2626', fontWeight: 600 } : {}}>
              Due: {new Date(task.dueDate).toLocaleDateString()}
            </span>
          )}
          {task.tags && task.tags.length > 0 && (
            <span>Tags: {task.tags.join(', ')}</span>
          )}
        </div>
      </div>
      <div style={{ display: 'flex', gap: '6px' }}>
        {canEdit && <button className="btn btn-primary" onClick={() => onEdit(task)} style={{ padding: '4px 10px', fontSize: '12px' }}>Edit</button>}
        {canDelete && <button className="btn btn-danger" onClick={() => onDelete(task._id)} style={{ padding: '4px 10px', fontSize: '12px' }}>Delete</button>}
      </div>
    </div>
  );
}
