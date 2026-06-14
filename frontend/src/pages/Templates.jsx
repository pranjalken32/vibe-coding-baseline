import { useState, useEffect } from 'react';
import { api } from '../utils/api';
import { useAuth } from '../context/AuthContext';

function TemplateForm({ template, users, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    name: '',
    title: '',
    description: '',
    priority: 'medium',
    assigneeId: '',
  });

  useEffect(() => {
    if (template) {
      setForm({
        name: template.name || '',
        title: template.title || '',
        description: template.description || '',
        priority: template.priority || 'medium',
        assigneeId: template.assigneeId?._id || template.assigneeId || '',
      });
    }
  }, [template]);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleSubmit(e) {
    e.preventDefault();
    onSubmit(form);
  }

  return (
    <div className="card" style={{ marginBottom: '20px' }}>
      <h3 style={{ marginBottom: '16px' }}>{template ? 'Edit Template' : 'New Template'}</h3>
      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Template Name</label>
          <input name="name" value={form.name} onChange={handleChange} required placeholder="e.g. Bug Report" />
        </div>
        <div className="form-group">
          <label>Task Title</label>
          <input name="title" value={form.title} onChange={handleChange} required placeholder="Default task title" />
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea name="description" value={form.description} onChange={handleChange} rows={3} placeholder="Default task description" />
        </div>
        <div className="grid-2">
          <div className="form-group">
            <label>Priority</label>
            <select name="priority" value={form.priority} onChange={handleChange}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
          <div className="form-group">
            <label>Default Assignee</label>
            <select name="assigneeId" value={form.assigneeId} onChange={handleChange}>
              <option value="">Unassigned</option>
              {users.map(u => (
                <option key={u._id} value={u._id}>{u.name}</option>
              ))}
            </select>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="submit" className="btn btn-primary">{template ? 'Update' : 'Create'}</button>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

const priorityColors = {
  low: { bg: '#d1fae5', color: '#065f46' },
  medium: { bg: '#dbeafe', color: '#1e40af' },
  high: { bg: '#fed7aa', color: '#9a3412' },
  critical: { bg: '#fecaca', color: '#991b1b' },
};

export default function Templates() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);

  useEffect(() => {
    loadTemplates();
    api.getUsers().then(res => setUsers(res.data)).catch(() => {});
  }, []);

  async function loadTemplates() {
    try {
      const res = await api.getTaskTemplates();
      setTemplates(res.data);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(formData) {
    try {
      if (editingTemplate) {
        await api.updateTaskTemplate(editingTemplate._id, formData);
      } else {
        await api.createTaskTemplate(formData);
      }
      setShowForm(false);
      setEditingTemplate(null);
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

  async function handleCreateTask(templateId) {
    try {
      await api.createTaskFromTemplate({ templateId });
      alert('Task created from template!');
    } catch (err) {
      setError(err.message);
    }
  }

  function handleEdit(template) {
    setEditingTemplate(template);
    setShowForm(true);
  }

  const isAdmin = user?.role === 'admin';

  if (loading) return <div>Loading templates...</div>;

  return (
    <div>
      <div className="page-header">
        <h1>Task Templates</h1>
        {isAdmin && !showForm && (
          <button className="btn btn-primary" onClick={() => { setEditingTemplate(null); setShowForm(true); }}>
            New Template
          </button>
        )}
      </div>

      {error && <div className="error-msg">{error}</div>}

      {showForm && (
        <TemplateForm
          template={editingTemplate}
          users={users}
          onSubmit={handleSubmit}
          onCancel={() => { setShowForm(false); setEditingTemplate(null); }}
        />
      )}

      {templates.length === 0 ? (
        <p style={{ color: '#9ca3af' }}>No templates found.</p>
      ) : (
        templates.map(t => {
          const pColor = priorityColors[t.priority] || priorityColors.medium;
          return (
            <div key={t._id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 600 }}>{t.name}</h3>
                  <span className="badge" style={{ background: pColor.bg, color: pColor.color }}>
                    {t.priority ? t.priority.charAt(0).toUpperCase() + t.priority.slice(1) : 'Medium'}
                  </span>
                </div>
                <p style={{ fontSize: '14px', color: '#374151', marginBottom: '4px' }}>
                  <strong>Title:</strong> {t.title}
                </p>
                {t.description && (
                  <p style={{ fontSize: '14px', color: '#666', marginBottom: '4px' }}>{t.description}</p>
                )}
                <div style={{ fontSize: '12px', color: '#9ca3af' }}>
                  {t.assigneeId?.name && <span>Assignee: {t.assigneeId.name}</span>}
                  {t.createdBy?.name && <span style={{ marginLeft: '12px' }}>Created by: {t.createdBy.name}</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button className="btn btn-primary" onClick={() => handleCreateTask(t._id)} style={{ padding: '4px 10px', fontSize: '12px' }}>
                  Use
                </button>
                {isAdmin && (
                  <>
                    <button className="btn btn-secondary" onClick={() => handleEdit(t)} style={{ padding: '4px 10px', fontSize: '12px' }}>
                      Edit
                    </button>
                    <button className="btn btn-danger" onClick={() => handleDelete(t._id)} style={{ padding: '4px 10px', fontSize: '12px' }}>
                      Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
