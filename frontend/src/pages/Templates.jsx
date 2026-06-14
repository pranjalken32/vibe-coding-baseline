import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

export default function Templates() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState([]);
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState({
    name: '', title: '', description: '', priority: 'medium',
    assigneeId: '', isRecurring: false, recurringFrequency: 'daily',
  });

  const canManage = ['admin', 'manager'].includes(user?.role);

  useEffect(() => {
    loadTemplates();
    api.getUsers().then(res => setUsers(res.data)).catch(() => {});
  }, []);

  async function loadTemplates() {
    try {
      const res = await api.getTemplates();
      setTemplates(res.data);
    } catch (err) {
      setError(err.message);
    }
  }

  function resetForm() {
    setForm({ name: '', title: '', description: '', priority: 'medium', assigneeId: '', isRecurring: false, recurringFrequency: 'daily' });
    setEditing(null);
    setShowForm(false);
  }

  function handleEdit(t) {
    setForm({
      name: t.name, title: t.title, description: t.description || '',
      priority: t.priority, assigneeId: t.assigneeId?._id || t.assigneeId || '',
      isRecurring: t.isRecurring || false, recurringFrequency: t.recurringFrequency || 'daily',
    });
    setEditing(t);
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    try {
      if (editing) {
        await api.updateTemplate(editing._id, form);
      } else {
        await api.createTemplate(form);
      }
      resetForm();
      loadTemplates();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this template?')) return;
    try {
      await api.deleteTemplate(id);
      loadTemplates();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateTask(id) {
    setError('');
    setSuccess('');
    try {
      await api.createTaskFromTemplate(id);
      setSuccess('Task created from template');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Task Templates</h1>
        {canManage && !showForm && (
          <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>
            New Template
          </button>
        )}
      </div>

      {error && <div className="error-msg">{error}</div>}
      {success && <div style={{ background: '#d1fae5', color: '#065f46', padding: '8px 12px', borderRadius: '6px', marginBottom: '12px', fontSize: '14px' }}>{success}</div>}

      {showForm && (
        <div className="card" style={{ marginBottom: '20px' }}>
          <h3 style={{ marginBottom: '16px' }}>{editing ? 'Edit Template' : 'New Template'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="grid-2">
              <div className="form-group">
                <label>Template Name</label>
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Task Title</label>
                <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required />
              </div>
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={3} />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label>Priority</label>
                <select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div className="form-group">
                <label>Default Assignee</label>
                <select value={form.assigneeId} onChange={e => setForm({ ...form, assigneeId: e.target.value })}>
                  <option value="">Unassigned</option>
                  {users.map(u => <option key={u._id} value={u._id}>{u.name}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input type="checkbox" checked={form.isRecurring} onChange={e => setForm({ ...form, isRecurring: e.target.checked })} style={{ width: 'auto', marginBottom: 0 }} />
                Recurring Task
              </label>
            </div>
            {form.isRecurring && (
              <div className="form-group">
                <label>Frequency</label>
                <select value={form.recurringFrequency} onChange={e => setForm({ ...form, recurringFrequency: e.target.value })}>
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
            )}
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="submit" className="btn btn-primary">{editing ? 'Update' : 'Create'}</button>
              <button type="button" className="btn btn-secondary" onClick={resetForm}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {templates.length === 0 ? (
        <p style={{ color: '#9ca3af' }}>No templates yet.</p>
      ) : (
        templates.map(t => (
          <div key={t._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: 600 }}>{t.name}</h3>
                <span className="badge" style={{ background: '#dbeafe', color: '#1e40af' }}>{t.priority}</span>
                {t.isRecurring && (
                  <span className="badge" style={{ background: '#fef3c7', color: '#92400e' }}>
                    {t.recurringFrequency}
                  </span>
                )}
              </div>
              <p style={{ fontSize: '14px', color: '#666', marginBottom: '4px' }}>{t.title}</p>
              {t.description && <p style={{ fontSize: '13px', color: '#9ca3af' }}>{t.description}</p>}
              {t.assigneeId?.name && (
                <p style={{ fontSize: '12px', color: '#9ca3af', marginTop: '4px' }}>Assignee: {t.assigneeId.name}</p>
              )}
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button className="btn btn-primary" onClick={() => handleCreateTask(t._id)} style={{ padding: '4px 10px', fontSize: '12px' }}>
                Create Task
              </button>
              {canManage && (
                <>
                  <button className="btn btn-secondary" onClick={() => handleEdit(t)} style={{ padding: '4px 10px', fontSize: '12px' }}>Edit</button>
                  <button className="btn btn-danger" onClick={() => handleDelete(t._id)} style={{ padding: '4px 10px', fontSize: '12px' }}>Delete</button>
                </>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
