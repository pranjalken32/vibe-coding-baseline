const priorityBadgeStyles = {
  low: { background: '#22c55e', color: '#ffffff' },
  medium: { background: '#3b82f6', color: '#ffffff' },
  high: { background: '#f97316', color: '#ffffff' },
  critical: { background: '#ef4444', color: '#ffffff' },
};

export default function TaskCard({ task, onEdit, onDelete, canEdit, canDelete }) {
  const badgeStyle = priorityBadgeStyles[task.priority] || priorityBadgeStyles.medium;

  return (
    <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600 }}>{task.title}</h3>
          <span className={`badge ${task.status}`}>{task.status}</span>
          <span style={{
            ...badgeStyle,
            padding: '2px 8px',
            borderRadius: '12px',
            fontSize: '12px',
            fontWeight: 600,
            display: 'inline-block',
          }}>
            {task.priority}
          </span>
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
