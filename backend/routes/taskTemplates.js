const express = require('express');
const TaskTemplate = require('../models/TaskTemplate');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditHelper');

const router = express.Router();

router.use(authMiddleware);

// List all templates for the org
router.get('/', async (req, res) => {
  try {
    const { orgId } = req.user;
    const templates = await TaskTemplate.find({ orgId })
      .populate('assigneeId', 'name email')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: templates, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Create a template
router.post('/', async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { name, title, description, priority, assigneeId } = req.body;

    if (!name || !title) {
      return res.status(400).json({ success: false, data: null, error: 'Name and title are required' });
    }

    const template = await TaskTemplate.create({
      orgId,
      name,
      title,
      description,
      priority,
      assigneeId,
      createdBy: userId,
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
      .populate('assigneeId', 'name email')
      .populate('createdBy', 'name email');

    res.status(201).json({ success: true, data: populated, error: null });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, data: null, error: 'A template with that name already exists in this organization' });
    }
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Get a single template
router.get('/:id', async (req, res) => {
  try {
    const { orgId } = req.user;
    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId })
      .populate('assigneeId', 'name email')
      .populate('createdBy', 'name email');

    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }
    res.json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Update a template
router.put('/:id', async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { name, title, description, priority, assigneeId } = req.body;

    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId });
    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    if (name !== undefined) template.name = name;
    if (title !== undefined) template.title = title;
    if (description !== undefined) template.description = description;
    if (priority !== undefined) template.priority = priority;
    if (assigneeId !== undefined) template.assigneeId = assigneeId || null;

    await template.save();

    await logAudit({
      orgId,
      userId,
      action: 'update',
      resource: 'task_template',
      resourceId: template._id,
      changes: { name, title, priority },
      ipAddress: req.ip,
    });

    const populated = await TaskTemplate.findById(template._id)
      .populate('assigneeId', 'name email')
      .populate('createdBy', 'name email');

    res.json({ success: true, data: populated, error: null });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, data: null, error: 'A template with that name already exists' });
    }
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Delete a template
router.delete('/:id', async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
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
