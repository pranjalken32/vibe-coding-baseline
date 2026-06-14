function getPriorityBadgeStyle(priority) {
  switch (priority) {
    case 'low':
      return { backgroundColor: '#22c55e', color: '#ffffff', padding: '2px 8px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' };
    case 'medium':
      return { backgroundColor: '#3b82f6', color: '#ffffff', padding: '2px 8px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' };
    case 'high':
      return { backgroundColor: '#f97316', color: '#ffffff', padding: '2px 8px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' };
    case 'critical':
      return { backgroundColor: '#ef4444', color: '#ffffff', padding: '2px 8px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold', animation: 'pulse 1s infinite' };
    default:
      return { backgroundColor: '#6b7280', color: '#ffffff', padding: '2px 8px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' };
  }
}

export default function TaskCard({ task, onEdit, onDelete, canEdit, canDelete }) {
  return (
    <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600 }}>{task.title}</h3>
          <span className={`badge ${task.status}`}>{task.status}</span>
          <span style={getPriorityBadgeStyle(task.priority)}>{task.priority.toUpperCase()}</span>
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
