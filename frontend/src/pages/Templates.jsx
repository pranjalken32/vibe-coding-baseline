import { useState, useEffect } from 'react';
import { api } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const priorityColors = {
  low: { bg: '#d1fae5', color: '#065f46' },
  medium: { bg: '#dbeafe', color: '#1e40af' },
  high: { bg: '#fed7aa', color: '#9a3412' },
  critical: { bg: '#fecaca', color: '#991b1b' },
};

function TemplateForm({ template, users, onSubmit, onCancel }) {
  const [form, setForm] = useState({
    name: '',
    title: '',
    description: '',
    priority: 'medium',
    category: 'general',
    tags: '',
    assignee: '',
    isRecurring: false,
    recurringFrequency: 'daily',
  });

  useEffect(() => {
    if (template) {
      setForm({
        name: template.name || '',
        title: template.title || '',
        description: template.description || '',
        priority: template.priority || 'medium',
        category: template.category || 'general',
        tags: (template.tags || []).join(', '),
        assignee: template.assignee?._id || template.assignee || '',
        isRecurring: template.isRecurring || false,
        recurringFrequency: template.recurringFrequency || 'daily',
      });
    }
  }, [template]);

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  }

  function handleSubmit(e) {
    e.preventDefault();
    const tags = form.tags.split(',').map(t => t.trim()).filter(Boolean);
    onSubmit({
      ...form,
      tags,
      assignee: form.assignee || null,
      recurringFrequency: form.isRecurring ? form.recurringFrequency : null,
    });
  }

  return (
    <div className="card" style={{ marginBottom: '20px' }}>
      <h3 style={{ marginBottom: '16px' }}>{template ? 'Edit Template' : 'New Template'}</h3>
      <form onSubmit={handleSubmit}>
        <div className="grid-2">
          <div className="form-group">
            <label>Template Name</label>
            <input name="name" value={form.name} onChange={handleChange} placeholder="e.g. Bug Report" required />
          </div>
          <div className="form-group">
            <label>Task Title</label>
            <input name="title" value={form.title} onChange={handleChange} required />
          </div>
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea name="description" value={form.description} onChange={handleChange} rows={3} />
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
            <label>Category</label>
            <input name="category" value={form.category} onChange={handleChange} placeholder="e.g. engineering, design" />
          </div>
        </div>
        <div className="grid-2">
          <div className="form-group">
            <label>Tags (comma separated)</label>
            <input name="tags" value={form.tags} onChange={handleChange} placeholder="bug, frontend, urgent" />
          </div>
          <div className="form-group">
            <label>Default Assignee</label>
            <select name="assignee" value={form.assignee} onChange={handleChange}>
              <option value="">Unassigned</option>
              {users.map(u => (
                <option key={u._id} value={u._id}>{u.name}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="form-group">
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <input type="checkbox" name="isRecurring" checked={form.isRecurring} onChange={handleChange} style={{ width: 'auto', margin: 0 }} />
            <span>Recurring Task</span>
          </label>
          {form.isRecurring && (
            <select name="recurringFrequency" value={form.recurringFrequency} onChange={handleChange} style={{ marginTop: '8px' }}>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          )}
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="submit" className="btn btn-primary">{template ? 'Update' : 'Create'}</button>
          <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

export default function Templates() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('');

  const canManage = user?.role === 'admin' || user?.role === 'manager';
  const canDelete = user?.role === 'admin';

  useEffect(() => {
    loadTemplates();
    api.getUsers().then(res => setUsers(res.data)).catch(() => {});
  }, []);

  async function loadTemplates() {
    try {
      setLoading(true);
      const query = categoryFilter ? `?category=${categoryFilter}` : '';
      const res = await api.getTaskTemplates(query);
      setTemplates(res.data || []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTemplates();
  }, [categoryFilter]);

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

  async function handleCreateTask(templateId) {
    try {
      await api.createTaskFromTemplate({ templateId });
      alert('Task created from template!');
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDuplicate(templateId) {
    try {
      await api.duplicateTaskTemplate(templateId);
      loadTemplates();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(templateId) {
    if (!confirm('Delete this template?')) return;
    try {
      await api.deleteTaskTemplate(templateId);
      loadTemplates();
    } catch (err) {
      setError(err.message);
    }
  }

  const categories = [...new Set(templates.map(t => t.category).filter(Boolean))];

  if (loading) return <div>Loading templates...</div>;

  return (
    <div>
      <div className="page-header">
        <h1>Task Templates</h1>
        {canManage && !showForm && (
          <button className="btn btn-primary" onClick={() => { setEditingTemplate(null); setShowForm(true); }}>
            New Template
          </button>
        )}
      </div>
      {error && <div className="error-msg">{error}</div>}

      {/* Category filter */}
      {categories.length > 0 && (
        <div style={{ display: 'flex', gap: '6px', marginBottom: '16px', flexWrap: 'wrap' }}>
          <button
            onClick={() => setCategoryFilter('')}
            style={{
              padding: '4px 12px',
              border: '1px solid',
              borderColor: !categoryFilter ? '#2563eb' : '#d1d5db',
              borderRadius: '16px',
              background: !categoryFilter ? '#eff6ff' : 'white',
              color: !categoryFilter ? '#2563eb' : '#6b7280',
              cursor: 'pointer',
              fontSize: '13px',
            }}
          >
            All
          </button>
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              style={{
                padding: '4px 12px',
                border: '1px solid',
                borderColor: categoryFilter === cat ? '#2563eb' : '#d1d5db',
                borderRadius: '16px',
                background: categoryFilter === cat ? '#eff6ff' : 'white',
                color: categoryFilter === cat ? '#2563eb' : '#6b7280',
                cursor: 'pointer',
                fontSize: '13px',
                textTransform: 'capitalize',
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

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
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '12px' }}>
          {templates.map(template => {
            const pColor = priorityColors[template.priority] || priorityColors.medium;
            return (
              <div key={template._id} className="card" style={{ borderLeft: `3px solid ${pColor.color}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div>
                    <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '4px' }}>{template.name}</h3>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <span className="badge" style={{ background: pColor.bg, color: pColor.color, textTransform: 'capitalize' }}>
                        {template.priority}
                      </span>
                      {template.category && (
                        <span className="badge" style={{ background: '#f3f4f6', color: '#374151', textTransform: 'capitalize' }}>
                          {template.category}
                        </span>
                      )}
                      {template.isRecurring && (
                        <span className="badge" style={{ background: '#e0f2fe', color: '#075985' }}>
                          {template.recurringFrequency}
                        </span>
                      )}
                    </div>
                  </div>
                  {template.usageCount > 0 && (
                    <span style={{ fontSize: '12px', color: '#6b7280' }}>Used {template.usageCount}x</span>
                  )}
                </div>
                <p style={{ fontSize: '14px', fontWeight: 500, marginBottom: '4px' }}>{template.title}</p>
                {template.description && (
                  <p style={{ fontSize: '13px', color: '#6b7280', marginBottom: '8px' }}>{template.description}</p>
                )}
                {template.tags && template.tags.length > 0 && (
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginBottom: '8px' }}>
                    {template.tags.map(tag => (
                      <span key={tag} style={{ fontSize: '11px', background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '4px', padding: '1px 6px', color: '#6b7280' }}>
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '8px' }}>
                  <button className="btn btn-primary" onClick={() => handleCreateTask(template._id)} style={{ padding: '4px 10px', fontSize: '12px' }}>
                    Create Task
                  </button>
                  {canManage && (
                    <>
                      <button className="btn btn-secondary" onClick={() => { setEditingTemplate(template); setShowForm(true); }} style={{ padding: '4px 10px', fontSize: '12px' }}>
                        Edit
                      </button>
                      <button className="btn btn-secondary" onClick={() => handleDuplicate(template._id)} style={{ padding: '4px 10px', fontSize: '12px' }}>
                        Duplicate
                      </button>
                    </>
                  )}
                  {canDelete && (
                    <button className="btn btn-danger" onClick={() => handleDelete(template._id)} style={{ padding: '4px 10px', fontSize: '12px' }}>
                      Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
