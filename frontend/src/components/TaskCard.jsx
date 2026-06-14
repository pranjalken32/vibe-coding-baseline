import { Link } from 'react-router-dom';

const priorityConfig = {
  low: { bg: '#dcfce7', color: '#166534', border: '#86efac', label: 'Low' },
  medium: { bg: '#dbeafe', color: '#1e40af', border: '#93c5fd', label: 'Medium' },
  high: { bg: '#ffedd5', color: '#9a3412', border: '#fdba74', label: 'High' },
  critical: { bg: '#fee2e2', color: '#991b1b', border: '#fca5a5', label: 'Critical' },
};

function PriorityBadge({ priority }) {
  const key = priority?.toLowerCase();
  const config = priorityConfig[key] || priorityConfig.medium;

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '2px 8px',
        borderRadius: '9999px',
        fontSize: '12px',
        fontWeight: 600,
        background: config.bg,
        color: config.color,
        border: `1px solid ${config.border}`,
      }}
    >
      <span
        style={{
          width: '6px',
          height: '6px',
          borderRadius: '50%',
          background: config.color,
          display: 'inline-block',
        }}
      />
      {config.label}
    </span>
  );
}

export default function TaskCard({ task, onEdit, onDelete, canEdit, canDelete }) {
  return (
    <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600 }}>
            <Link to={`/tasks/${task._id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
              {task.title}
            </Link>
          </h3>
          <span className={`badge ${task.status}`}>{task.status}</span>
          <PriorityBadge priority={task.priority} />
        </div>
        {task.description && (
          <p style={{ fontSize: '14px', color: '#666', marginBottom: '8px' }}>{task.description}</p>
        )}
        <div style={{ fontSize: '12px', color: '#9ca3af' }}>
          {task.assigneeId?.name && <span>Assigned to: {task.assigneeId.name}</span>}
          {task.dueDate && <span style={{ marginLeft: '12px' }}>Due: {new Date(task.dueDate).toLocaleDateString()}</span>}
        </div>
      </div>
      <div style={{ display: 'flex', gap: '6px' }}>
        {canEdit && <button className="btn btn-primary" onClick={() => onEdit(task)} style={{ padding: '4px 10px', fontSize: '12px' }}>Edit</button>}
        {canDelete && <button className="btn btn-danger" onClick={() => onDelete(task._id)} style={{ padding: '4px 10px', fontSize: '12px' }}>Delete</button>}
      </div>
    </div>
  );
}
