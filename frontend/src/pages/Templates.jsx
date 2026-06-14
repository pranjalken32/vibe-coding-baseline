import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Templates() {
  const { token } = useAuth();
  const [templates, setTemplates] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', default_status: 'open', default_priority: 'medium', default_tags: '' });
  const [error, setError] = useState('');

  useEffect(() => { fetchTemplates(); }, []);

  async function fetchTemplates() {
    try {
      const res = await fetch('/api/v1/templates', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) setTemplates(data.data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const body = { ...form, default_tags: form.default_tags.split(',').map(t => t.trim()).filter(Boolean) };
      const url = editingTemplate ? `/api/v1/templates/${editingTemplate._id}` : '/api/v1/templates';
      const method = editingTemplate ? 'PUT' : 'POST';
      await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      setShowForm(false);
      setEditingTemplate(null);
      setForm({ name: '', description: '', default_status: 'open', default_priority: 'medium', default_tags: '' });
      fetchTemplates();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this template?')) return;
    try {
      await fetch(`/api/v1/templates/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchTemplates();
    } catch (err) {
      setError(err.message);
    }
  }

  function startEdit(template) {
    setEditingTemplate(template);
    setForm({
      name: template.name,
      description: template.description,
      default_status: template.default_status,
      default_priority: template.default_priority,
      default_tags: (template.default_tags || []).join(', '),
    });
    setShowForm(true);
  }

  async function createTaskFromTemplate(templateId) {
    const title = prompt('Task title (leave empty for template name):');
    try {
      await fetch(`/api/v1/templates/${templateId}/create-task`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ title }),
      });
      alert('Task created from template!');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Task Templates</h1>
        <button className="btn btn-primary" onClick={() => { setEditingTemplate(null); setForm({ name: '', description: '', default_status: 'open', default_priority: 'medium', default_tags: '' }); setShowForm(true); }}>
          New Template
        </button>
      </div>

      {error && <div className="error-msg">{error}</div>}

      {showForm && (
        <div className="card" style={{ marginBottom: '20px' }}>
          <h3>{editingTemplate ? 'Edit Template' : 'Create Template'}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Name</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label>Default Status</label>
              <select value={form.default_status} onChange={e => setForm({ ...form, default_status: e.target.value })}>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="review">Review</option>
              </select>
            </div>
            <div className="form-group">
              <label>Default Priority</label>
              <select value={form.default_priority} onChange={e => setForm({ ...form, default_priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div className="form-group">
              <label>Tags (comma separated)</label>
              <input value={form.default_tags} onChange={e => setForm({ ...form, default_tags: e.target.value })} />
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button type="submit" className="btn btn-primary">Save</button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      {templates.length === 0 ? (
        <p style={{ color: '#999' }}>No templates yet.</p>
      ) : (
        templates.map(t => (
          <div key={t._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3>{t.name}</h3>
              <p style={{ color: '#666', fontSize: '14px' }}>{t.description}</p>
              <span className="badge">{t.default_priority}</span>
              <span className="badge" style={{ marginLeft: '4px' }}>{t.default_status}</span>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button className="btn btn-primary" onClick={() => createTaskFromTemplate(t._id)} style={{ fontSize: '12px' }}>Use</button>
              <button className="btn btn-secondary" onClick={() => startEdit(t)} style={{ fontSize: '12px' }}>Edit</button>
              <button className="btn btn-danger" onClick={() => handleDelete(t._id)} style={{ fontSize: '12px' }}>Delete</button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
