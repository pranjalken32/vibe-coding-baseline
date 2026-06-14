import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

export default function TaskTemplates() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', description: '', defaultPriority: 'medium', defaultStatus: 'open', isRecurring: false, recurrencePattern: 'none', defaultTags: '' });

  const canCreate = ['admin', 'manager', 'member'].includes(user?.role);
  const canDelete = user?.role === 'admin';

  useEffect(() => { loadTemplates(); }, []);

  async function loadTemplates() {
    try {
      const res = await api.getTaskTemplates();
      setTemplates(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  function openForm(template) {
    if (template) {
      setEditing(template);
      setForm({
        name: template.name,
        description: template.description || '',
        defaultPriority: template.defaultPriority,
        defaultStatus: template.defaultStatus,
        isRecurring: template.isRecurring,
        recurrencePattern: template.recurrencePattern,
        defaultTags: (template.defaultTags || []).join(', '),
      });
    } else {
      setEditing(null);
      setForm({ name: '', description: '', defaultPriority: 'medium', defaultStatus: 'open', isRecurring: false, recurrencePattern: 'none', defaultTags: '' });
    }
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        defaultTags: form.defaultTags ? form.defaultTags.split(',').map(t => t.trim()).filter(Boolean) : [],
      };
      if (editing) {
        await api.updateTaskTemplate(editing._id, payload);
      } else {
        await api.createTaskTemplate(payload);
      }
      setShowForm(false);
      setEditing(null);
      loadTemplates();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this template?')) return;
    try {
      await api.deleteTaskTemplate(id);
      loadTemplates();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateTask(id) {
    try {
      await api.createTaskFromTemplate(id);
      setError('');
      alert('Task created from template!');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Task Templates</h1>
        {canCreate && !showForm && (
          <button className="btn btn-primary" onClick={() => openForm(null)}>New Template</button>
        )}
      </div>
      {error && <div className="error-msg">{error}</div>}

      {showForm && (
        <form onSubmit={handleSubmit} style={{ background: '#f9fafb', padding: '16px', borderRadius: '8px', marginBottom: '16px' }}>
          <div style={{ marginBottom: '12px' }}>
            <label>Name *</label>
            <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #d1d5db' }} />
          </div>
          <div style={{ marginBottom: '12px' }}>
            <label>Description</label>
            <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #d1d5db' }} />
          </div>
          <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
            <div>
              <label>Priority</label>
              <select value={form.defaultPriority} onChange={e => setForm({ ...form, defaultPriority: e.target.value })} style={{ padding: '8px', borderRadius: '4px', border: '1px solid #d1d5db' }}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label>Status</label>
              <select value={form.defaultStatus} onChange={e => setForm({ ...form, defaultStatus: e.target.value })} style={{ padding: '8px', borderRadius: '4px', border: '1px solid #d1d5db' }}>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="review">Review</option>
              </select>
            </div>
          </div>
          <div style={{ marginBottom: '12px' }}>
            <label>Tags (comma-separated)</label>
            <input type="text" value={form.defaultTags} onChange={e => setForm({ ...form, defaultTags: e.target.value })} style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #d1d5db' }} />
          </div>
          <div style={{ marginBottom: '12px' }}>
            <label>
              <input type="checkbox" checked={form.isRecurring} onChange={e => setForm({ ...form, isRecurring: e.target.checked })} /> Recurring Task
            </label>
            {form.isRecurring && (
              <select value={form.recurrencePattern} onChange={e => setForm({ ...form, recurrencePattern: e.target.value })} style={{ marginLeft: '12px', padding: '8px', borderRadius: '4px', border: '1px solid #d1d5db' }}>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            )}
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="submit" className="btn btn-primary">{editing ? 'Update' : 'Create'} Template</button>
            <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      {templates.length === 0 ? (
        <p style={{ color: '#9ca3af' }}>No templates yet.</p>
      ) : (
        templates.map(t => (
          <div key={t._id} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '16px', marginBottom: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0 }}>{t.name}</h3>
                <p style={{ margin: '4px 0', color: '#6b7280', fontSize: '14px' }}>{t.description}</p>
                <span style={{ fontSize: '12px', color: '#9ca3af' }}>
                  Priority: {t.defaultPriority} | {t.isRecurring ? `Recurring: ${t.recurrencePattern}` : 'One-time'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="btn btn-primary" onClick={() => handleCreateTask(t._id)} style={{ fontSize: '12px', padding: '4px 10px' }}>Create Task</button>
                <button className="btn btn-secondary" onClick={() => openForm(t)} style={{ fontSize: '12px', padding: '4px 10px' }}>Edit</button>
                {canDelete && <button className="btn btn-secondary" onClick={() => handleDelete(t._id)} style={{ fontSize: '12px', padding: '4px 10px', color: '#ef4444' }}>Delete</button>}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
