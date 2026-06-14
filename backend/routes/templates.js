const express = require('express');
const TaskTemplate = require('../models/TaskTemplate');
const Task = require('../models/Task');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditHelper');

const router = express.Router();

router.use(authMiddleware);

router.get('/', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const templates = await TaskTemplate.find({ orgId })
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: templates, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/:id', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId: req.user.orgId })
      .populate('createdBy', 'name email');
    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }
    res.json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.post('/', checkPermission('create', 'tasks'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { name, description, defaultStatus, defaultPriority, defaultTags } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, data: null, error: 'Name is required' });
    }

    const template = await TaskTemplate.create({
      orgId,
      name,
      description,
      defaultStatus,
      defaultPriority,
      defaultTags,
      createdBy: userId,
    });

    await logAudit({
      orgId,
      userId,
      action: 'create',
      resource: 'template',
      resourceId: template._id,
      changes: { name },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.put('/:id', checkPermission('update', 'tasks'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId });
    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    Object.assign(template, req.body);
    await template.save();

    await logAudit({
      orgId,
      userId,
      action: 'update',
      resource: 'template',
      resourceId: template._id,
      changes: req.body,
      ipAddress: req.ip,
    });

    res.json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.delete('/:id', checkPermission('delete', 'tasks'), async (req, res) => {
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
      resource: 'template',
      resourceId: template._id,
      changes: { name: template.name },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: { message: 'Template deleted' }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.post('/:id/create-task', checkPermission('create', 'tasks'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId });
    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    const { title, assigneeId, dueDate } = req.body;

    const task = await Task.create({
      orgId,
      title: title || template.name,
      description: template.description,
      status: template.defaultStatus,
      priority: template.defaultPriority,
      tags: template.defaultTags,
      assigneeId,
      dueDate,
      createdBy: userId,
    });

    await logAudit({
      orgId,
      userId,
      action: 'create',
      resource: 'task',
      resourceId: task._id,
      changes: { title: task.title, fromTemplate: template.name },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: task, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
