import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';

export default function Templates() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', description: '', defaultPriority: 'medium', defaultTags: '' });

  useEffect(() => {
    loadTemplates();
  }, []);

  async function loadTemplates() {
    try {
      const res = await api.getTemplates();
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
        defaultPriority: template.defaultPriority || 'medium',
        defaultTags: (template.defaultTags || []).join(', '),
      });
    } else {
      setEditing(null);
      setForm({ name: '', description: '', defaultPriority: 'medium', defaultTags: '' });
    }
    setShowForm(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const body = {
        name: form.name,
        description: form.description,
        defaultPriority: form.defaultPriority,
        defaultTags: form.defaultTags.split(',').map(t => t.trim()).filter(Boolean),
      };
      if (editing) {
        await api.updateTemplate(editing._id, body);
      } else {
        await api.createTemplate(body);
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
      await api.deleteTemplate(id);
      loadTemplates();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateTask(templateId) {
    try {
      await api.createTaskFromTemplate(templateId, {});
      alert('Task created from template');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <h1>Task Templates</h1>
        <button className="btn btn-primary" onClick={() => openForm(null)}>New Template</button>
      </div>
      {error && <div className="error-msg">{error}</div>}
      {showForm && (
        <form className="card" onSubmit={handleSubmit} style={{ marginBottom: '16px' }}>
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', marginBottom: '4px', fontWeight: 600 }}>Name</label>
            <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px' }} />
          </div>
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', marginBottom: '4px', fontWeight: 600 }}>Description</label>
            <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px' }} />
          </div>
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', marginBottom: '4px', fontWeight: 600 }}>Default Priority</label>
            <select value={form.defaultPriority} onChange={e => setForm({ ...form, defaultPriority: e.target.value })} style={{ padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px' }}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', marginBottom: '4px', fontWeight: 600 }}>Tags (comma separated)</label>
            <input type="text" value={form.defaultTags} onChange={e => setForm({ ...form, defaultTags: e.target.value })} style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px' }} />
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button type="submit" className="btn btn-primary">{editing ? 'Update' : 'Create'}</button>
            <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </form>
      )}
      {templates.length === 0 ? (
        <p style={{ color: '#9ca3af' }}>No templates yet.</p>
      ) : (
        templates.map(t => (
          <div key={t._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 600 }}>{t.name}</h3>
              {t.description && <p style={{ fontSize: '14px', color: '#666' }}>{t.description}</p>}
              <div style={{ fontSize: '12px', color: '#9ca3af' }}>
                Priority: {t.defaultPriority} | Tags: {(t.defaultTags || []).join(', ') || 'none'}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button className="btn btn-primary" onClick={() => handleCreateTask(t._id)} style={{ padding: '4px 10px', fontSize: '12px' }}>Use</button>
              <button className="btn btn-secondary" onClick={() => openForm(t)} style={{ padding: '4px 10px', fontSize: '12px' }}>Edit</button>
              <button className="btn btn-danger" onClick={() => handleDelete(t._id)} style={{ padding: '4px 10px', fontSize: '12px' }}>Delete</button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
