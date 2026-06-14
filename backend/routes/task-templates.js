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
    const { name, description, defaultStatus, defaultPriority, defaultTags, isRecurring, recurrencePattern } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, data: null, error: 'Template name is required' });
    }

    let nextRunAt = null;
    if (isRecurring && recurrencePattern && recurrencePattern !== 'none') {
      nextRunAt = computeNextRun(recurrencePattern);
    }

    const template = await TaskTemplate.create({
      orgId,
      name,
      description,
      defaultStatus,
      defaultPriority,
      defaultTags,
      isRecurring: isRecurring || false,
      recurrencePattern: recurrencePattern || 'none',
      nextRunAt,
      createdBy: userId,
    });

    await logAudit({
      orgId,
      userId,
      action: 'create',
      resource: 'taskTemplate',
      resourceId: template._id,
      changes: { name, isRecurring, recurrencePattern },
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

    const updates = req.body;
    if (updates.isRecurring && updates.recurrencePattern && updates.recurrencePattern !== 'none') {
      updates.nextRunAt = computeNextRun(updates.recurrencePattern);
    }

    Object.assign(template, updates);
    await template.save();

    await logAudit({
      orgId,
      userId,
      action: 'update',
      resource: 'taskTemplate',
      resourceId: template._id,
      changes: updates,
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
      resource: 'taskTemplate',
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

    const task = await Task.create({
      orgId,
      title: template.name,
      description: template.description,
      status: template.defaultStatus,
      priority: template.defaultPriority,
      tags: template.defaultTags,
      createdBy: userId,
    });

    await logAudit({
      orgId,
      userId,
      action: 'create',
      resource: 'task',
      resourceId: task._id,
      changes: { title: task.title, fromTemplate: template._id },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: task, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

function computeNextRun(pattern) {
  const now = new Date();
  switch (pattern) {
    case 'daily':
      return new Date(now.getTime() + 24 * 60 * 60 * 1000);
    case 'weekly':
      return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    case 'monthly':
      const next = new Date(now);
      next.setMonth(next.getMonth() + 1);
      return next;
    default:
      return null;
  }
}

module.exports = router;
