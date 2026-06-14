import { useState, useEffect } from 'react';

export default function TaskForm({ task, users, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    status: 'open',
    priority: 'medium',
    assigneeId: '',
    dueDate: '',
    isRecurring: false,
    recurringFrequency: '',
  });

  useEffect(() => {
    if (task) {
      setForm({
        title: task.title || '',
        description: task.description || '',
        status: task.status || 'open',
        priority: task.priority || 'medium',
        assigneeId: task.assigneeId?._id || task.assigneeId || '',
        dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
        isRecurring: task.isRecurring || false,
        recurringFrequency: task.recurringFrequency || '',
      });
    }
  }, [task]);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    if (type === 'checkbox') {
      setForm({ ...form, [name]: checked });
      if (!checked) setForm(prev => ({ ...prev, [name]: checked, recurringFrequency: '' }));
    } else {
      setForm({ ...form, [name]: value });
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    const data = { ...form };
    if (!data.isRecurring) {
      delete data.recurringFrequency;
    }
    onSubmit(data);
  }

  return (
    <div className="card" style={{ marginBottom: '20px' }}>
      <h3 style={{ marginBottom: '16px' }}>{task ? 'Edit Task' : 'New Task'}</h3>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Title</label>
          <input name="title" value={form.title} onChange={handleChange} required />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea name="description" value={form.description} onChange={handleChange} rows={3} />
        </div>
        <div className="grid-2">
          <div className="form-group">
            <label>Status</label>
            <select name="status" value={form.status} onChange={handleChange}>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="review">Review</option>
              <option value="done">Done</option>
            </select>
          </div>
          <div className="form-group">
            <label>Priority</label>
            <select name="priority" value={form.priority} onChange={handleChange}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
        </div>
        <div className="grid-2">
          <div className="form-group">
            <label>Assignee</label>
            <select name="assigneeId" value={form.assigneeId} onChange={handleChange}>
              <option value="">Unassigned</option>
              {users.map(u => (
                <option key={u._id} value={u._id}>{u.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Due Date</label>
            <input type="date" name="dueDate" value={form.dueDate} onChange={handleChange} />
          </div>
        </div>
        <div className="form-group">
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              name="isRecurring"
              checked={form.isRecurring}
              onChange={handleChange}
              style={{ width: 'auto', marginBottom: 0 }}
            />
            Recurring Task
          </label>
        </div>
        {form.isRecurring && (
          <div className="form-group">
            <label>Frequency</label>
            <select name="recurringFrequency" value={form.recurringFrequency} onChange={handleChange} required>
              <option value="">Select frequency</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
        )}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="submit" className="btn btn-primary">{task ? 'Update' : 'Create'}</button>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  );
}
