import { useState, useEffect } from 'react';
import { api } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const priorityOptions = ['low', 'medium', 'high', 'critical'];
const frequencyOptions = ['daily', 'weekly', 'monthly'];

const inputStyle = {
  width: '100%',
  padding: '8px 12px',
  border: '1px solid #d1d5db',
  borderRadius: '6px',
  fontSize: '14px',
};

function TemplateForm({ template, onSubmit, onCancel }) {
  const [name, setName] = useState(template?.name || '');
  const [title, setTitle] = useState(template?.title || '');
  const [description, setDescription] = useState(template?.description || '');
  const [priority, setPriority] = useState(template?.priority || 'medium');
  const [tags, setTags] = useState(template?.tags?.join(', ') || '');
  const [isRecurring, setIsRecurring] = useState(template?.isRecurring || false);
  const [recurringFrequency, setRecurringFrequency] = useState(template?.recurringFrequency || 'daily');
  const [error, setError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim() || !title.trim()) {
      setError('Name and title are required');
      return;
    }
    const data = {
      name: name.trim(),
      title: title.trim(),
      description: description.trim(),
      priority,
      tags: tags.split(',').map(t => t.trim()).filter(Boolean),
      isRecurring,
      recurringFrequency: isRecurring ? recurringFrequency : null,
    };
    onSubmit(data);
  }

  return (
    <div className="card" style={{ marginBottom: '20px' }}>
      <h3 style={{ marginBottom: '16px' }}>{template ? 'Edit Template' : 'Create Template'}</h3>
      {error && <div className="error-msg">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
          <div>
            <label style={{ fontSize: '13px', fontWeight: 500, display: 'block', marginBottom: '4px' }}>Template Name</label>
            <input style={inputStyle} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Bug Report" />
          </div>
          <div>
            <label style={{ fontSize: '13px', fontWeight: 500, display: 'block', marginBottom: '4px' }}>Task Title</label>
            <input style={inputStyle} value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Fix: ..." />
          </div>
        </div>
        <div style={{ marginBottom: '12px' }}>
          <label style={{ fontSize: '13px', fontWeight: 500, display: 'block', marginBottom: '4px' }}>Description</label>
          <textarea style={{ ...inputStyle, resize: 'vertical' }} rows={3} value={description} onChange={e => setDescription(e.target.value)} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
          <div>
            <label style={{ fontSize: '13px', fontWeight: 500, display: 'block', marginBottom: '4px' }}>Priority</label>
            <select style={inputStyle} value={priority} onChange={e => setPriority(e.target.value)}>
              {priorityOptions.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
            </select>
          </div>
          <div>
            <label style={{ fontSize: '13px', fontWeight: 500, display: 'block', marginBottom: '4px' }}>Tags (comma-separated)</label>
            <input style={inputStyle} value={tags} onChange={e => setTags(e.target.value)} placeholder="bug, frontend" />
          </div>
        </div>
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', cursor: 'pointer' }}>
            <input type="checkbox" checked={isRecurring} onChange={e => setIsRecurring(e.target.checked)} />
            Recurring Task
          </label>
          {isRecurring && (
            <div style={{ marginTop: '8px', marginLeft: '24px' }}>
              <select style={{ ...inputStyle, width: 'auto' }} value={recurringFrequency} onChange={e => setRecurringFrequency(e.target.value)}>
                {frequencyOptions.map(f => <option key={f} value={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</option>)}
              </select>
            </div>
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

const priorityBadgeColors = {
  low: { bg: '#dcfce7', color: '#166534' },
  medium: { bg: '#dbeafe', color: '#1e40af' },
  high: { bg: '#ffedd5', color: '#9a3412' },
  critical: { bg: '#fee2e2', color: '#991b1b' },
};

export default function Templates() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);

  useEffect(() => { loadTemplates(); }, []);

  async function loadTemplates() {
    try {
      const res = await api.getTaskTemplates();
      setTemplates(res.data || []);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  async function handleCreate(data) {
    try {
      await api.createTaskTemplate(data);
      setShowForm(false);
      loadTemplates();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUpdate(data) {
    try {
      await api.updateTaskTemplate(editingTemplate._id, data);
      setEditingTemplate(null);
      setShowForm(false);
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

  if (loading) return <div>Loading templates...</div>;

  return (
    <div>
      <div className="page-header">
        <h1>Task Templates</h1>
        {!showForm && (
          <button className="btn btn-primary" onClick={() => { setEditingTemplate(null); setShowForm(true); }}>
            New Template
          </button>
        )}
      </div>
      {error && <div className="error-msg">{error}</div>}

      {showForm && (
        <TemplateForm
          template={editingTemplate}
          onSubmit={editingTemplate ? handleUpdate : handleCreate}
          onCancel={() => { setShowForm(false); setEditingTemplate(null); }}
        />
      )}

      {templates.length === 0 ? (
        <p style={{ color: '#9ca3af' }}>No templates yet. Create one to get started.</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
          {templates.map(t => {
            const pColors = priorityBadgeColors[t.priority] || priorityBadgeColors.medium;
            return (
              <div key={t._id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 600 }}>{t.name}</h3>
                    <span style={{
                      padding: '2px 8px',
                      borderRadius: '9999px',
                      fontSize: '11px',
                      fontWeight: 600,
                      background: pColors.bg,
                      color: pColors.color,
                    }}>
                      {t.priority}
                    </span>
                  </div>
                  <p style={{ fontSize: '14px', color: '#374151', marginBottom: '4px' }}><strong>Title:</strong> {t.title}</p>
                  {t.description && <p style={{ fontSize: '13px', color: '#6b7280', marginBottom: '6px' }}>{t.description}</p>}
                  {t.tags && t.tags.length > 0 && (
                    <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginBottom: '6px' }}>
                      {t.tags.map((tag, i) => (
                        <span key={i} style={{ fontSize: '11px', background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px', color: '#4b5563' }}>{tag}</span>
                      ))}
                    </div>
                  )}
                  {t.isRecurring && (
                    <div style={{ fontSize: '12px', color: '#7c3aed', marginBottom: '4px' }}>
                      Recurring: {t.recurringFrequency}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '6px', marginTop: '12px' }}>
                  <button className="btn btn-primary" style={{ fontSize: '12px', padding: '4px 10px' }} onClick={() => handleCreateTask(t._id)}>
                    Create Task
                  </button>
                  <button className="btn btn-secondary" style={{ fontSize: '12px', padding: '4px 10px' }} onClick={() => { setEditingTemplate(t); setShowForm(true); }}>
                    Edit
                  </button>
                  <button className="btn btn-danger" style={{ fontSize: '12px', padding: '4px 10px' }} onClick={() => handleDelete(t._id)}>
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
