const express = require('express');
const TaskTemplate = require('../models/TaskTemplate');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditHelper');

const router = express.Router();

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const { orgId } = req.user;
    const { category } = req.query;

    const filter = { orgId };
    if (category) filter.category = category;

    const templates = await TaskTemplate.find(filter)
      .populate('assignee', 'name email')
      .populate('createdBy', 'name email')
      .sort({ usageCount: -1, createdAt: -1 });

    res.json({ success: true, data: templates, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/categories', async (req, res) => {
  try {
    const { orgId } = req.user;
    const categories = await TaskTemplate.distinct('category', { orgId });
    res.json({ success: true, data: categories, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const { orgId } = req.user;
    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId })
      .populate('assignee', 'name email')
      .populate('createdBy', 'name email');

    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }
    res.json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { orgId, id: userId, role } = req.user;

    if (role !== 'admin' && role !== 'manager') {
      return res.status(403).json({ success: false, data: null, error: 'Only admins and managers can create templates' });
    }

    const { name, title, description, priority, category, tags, assignee, isRecurring, recurringFrequency } = req.body;

    if (!name || !title) {
      return res.status(400).json({ success: false, data: null, error: 'Name and title are required' });
    }

    const template = await TaskTemplate.create({
      name,
      title,
      description,
      priority: priority || 'medium',
      category: category || 'general',
      tags: tags || [],
      assignee,
      orgId,
      createdBy: userId,
      isRecurring: isRecurring || false,
      recurringFrequency: isRecurring ? recurringFrequency : null,
    });

    await logAudit({
      orgId,
      userId,
      action: 'create',
      resource: 'task_template',
      resourceId: template._id,
      changes: { name, title },
      ipAddress: req.ip,
    });

    const populated = await TaskTemplate.findById(template._id)
      .populate('assignee', 'name email')
      .populate('createdBy', 'name email');

    res.status(201).json({ success: true, data: populated, error: null });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, data: null, error: 'A template with this name already exists in this organization' });
    }
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { orgId, id: userId, role } = req.user;

    if (role !== 'admin' && role !== 'manager') {
      return res.status(403).json({ success: false, data: null, error: 'Only admins and managers can update templates' });
    }

    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId });
    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    const { name, title, description, priority, category, tags, assignee, isRecurring, recurringFrequency } = req.body;

    if (name !== undefined) template.name = name;
    if (title !== undefined) template.title = title;
    if (description !== undefined) template.description = description;
    if (priority !== undefined) template.priority = priority;
    if (category !== undefined) template.category = category;
    if (tags !== undefined) template.tags = tags;
    if (assignee !== undefined) template.assignee = assignee || null;
    if (isRecurring !== undefined) {
      template.isRecurring = isRecurring;
      template.recurringFrequency = isRecurring ? (recurringFrequency || template.recurringFrequency) : null;
    }

    await template.save();

    await logAudit({
      orgId,
      userId,
      action: 'update',
      resource: 'task_template',
      resourceId: template._id,
      changes: req.body,
      ipAddress: req.ip,
    });

    const populated = await TaskTemplate.findById(template._id)
      .populate('assignee', 'name email')
      .populate('createdBy', 'name email');

    res.json({ success: true, data: populated, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.post('/:id/duplicate', async (req, res) => {
  try {
    const { orgId, id: userId, role } = req.user;

    if (role !== 'admin' && role !== 'manager') {
      return res.status(403).json({ success: false, data: null, error: 'Only admins and managers can duplicate templates' });
    }

    const source = await TaskTemplate.findOne({ _id: req.params.id, orgId });
    if (!source) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    const duplicate = await TaskTemplate.create({
      name: `${source.name} (copy)`,
      title: source.title,
      description: source.description,
      priority: source.priority,
      category: source.category,
      tags: source.tags,
      assignee: source.assignee,
      orgId,
      createdBy: userId,
      isRecurring: source.isRecurring,
      recurringFrequency: source.recurringFrequency,
    });

    const populated = await TaskTemplate.findById(duplicate._id)
      .populate('assignee', 'name email')
      .populate('createdBy', 'name email');

    res.status(201).json({ success: true, data: populated, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { orgId, id: userId, role } = req.user;

    if (role !== 'admin') {
      return res.status(403).json({ success: false, data: null, error: 'Only admins can delete templates' });
    }

    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId });
    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    await TaskTemplate.deleteOne({ _id: template._id });

    await logAudit({
      orgId,
      userId,
      action: 'delete',
      resource: 'task_template',
      resourceId: template._id,
      changes: { name: template.name },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: { message: 'Template deleted' }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
