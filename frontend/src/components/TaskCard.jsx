import { Link } from 'react-router-dom';

const priorityConfig = {
  low: { bg: '#d1fae5', color: '#065f46', border: '#10b981', dot: '#10b981' },
  medium: { bg: '#dbeafe', color: '#1e40af', border: '#3b82f6', dot: '#3b82f6' },
  high: { bg: '#fed7aa', color: '#9a3412', border: '#f59e0b', dot: '#f59e0b' },
  critical: { bg: '#fecaca', color: '#991b1b', border: '#ef4444', dot: '#ef4444' },
};

const formatPriority = (priority) => {
  const key = priority?.toLowerCase();
  const config = priorityConfig[key] || priorityConfig.medium;
  const label = key ? key.charAt(0).toUpperCase() + key.slice(1) : 'Medium';
  return { config, label };
};

export default function TaskCard({ task, onEdit, onDelete, canEdit, canDelete }) {
  const { config: pConfig, label: priorityLabel } = formatPriority(task.priority);

  return (
    <div
      className="card"
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        borderLeft: `4px solid ${pConfig.border}`,
      }}
    >
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600 }}>
            <Link to={`/tasks/${task._id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
              {task.title}
            </Link>
          </h3>
          <span className={`badge ${task.status}`}>{task.status.replace(/_/g, ' ')}</span>
          <span
            className="badge"
            style={{
              background: pConfig.bg,
              color: pConfig.color,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: pConfig.dot,
                display: 'inline-block',
              }}
            />
            {priorityLabel}
          </span>
        </div>
        {task.description && (
          <p style={{ fontSize: '14px', color: '#666', marginBottom: '8px' }}>{task.description}</p>
        )}
        <div style={{ fontSize: '12px', color: '#9ca3af' }}>
          {task.assigneeId?.name && <span>Assigned to: {task.assigneeId.name}</span>}
          {task.dueDate && <span style={{ marginLeft: '12px' }}>Due: {new Date(task.dueDate).toLocaleDateString()}</span>}
          {task.isRecurring && (
            <span style={{ marginLeft: '12px', color: '#7c3aed' }}>
              Recurring ({task.recurringFrequency})
            </span>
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
