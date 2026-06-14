const express = require('express');
const TaskTemplate = require('../models/TaskTemplate');
const Task = require('../models/Task');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditHelper');

const router = express.Router();

router.use(authMiddleware);

router.get('/', checkPermission('read', 'templates'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const { recurring, isActive } = req.query;
    const filter = { orgId };
    if (recurring !== undefined) filter.recurring = recurring === 'true';
    if (isActive !== undefined) filter.isActive = isActive === 'true';

    const templates = await TaskTemplate.find(filter)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: templates, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/:id', checkPermission('read', 'templates'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId })
      .populate('createdBy', 'name email');

    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    res.json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.post('/', checkPermission('create', 'templates'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { name, description, title, defaultStatus, defaultPriority, defaultTags, recurring, recurrencePattern } = req.body;

    if (!name || !title) {
      return res.status(400).json({ success: false, data: null, error: 'Name and title are required' });
    }

    const templateData = {
      orgId,
      name,
      description,
      title,
      defaultStatus,
      defaultPriority,
      defaultTags,
      recurring: recurring || false,
      recurrencePattern: recurrencePattern || 'none',
      createdBy: userId,
    };

    if (recurring && recurrencePattern && recurrencePattern !== 'none') {
      templateData.nextRunAt = calculateNextRun(recurrencePattern);
    }

    const template = await TaskTemplate.create(templateData);

    await logAudit({
      orgId,
      userId,
      action: 'create',
      resource: 'template',
      resourceId: template._id,
      changes: { name, title, recurring },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.put('/:id', checkPermission('update', 'templates'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId });

    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    const oldValues = { name: template.name, recurring: template.recurring };
    const updates = req.body;

    if (updates.recurring && updates.recurrencePattern && updates.recurrencePattern !== 'none') {
      updates.nextRunAt = calculateNextRun(updates.recurrencePattern);
    }

    Object.assign(template, updates);
    await template.save();

    await logAudit({
      orgId,
      userId,
      action: 'update',
      resource: 'template',
      resourceId: template._id,
      changes: { before: oldValues, after: updates },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.delete('/:id', checkPermission('delete', 'templates'), async (req, res) => {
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

    const { assigneeId, dueDate } = req.body;

    const task = await Task.create({
      orgId,
      title: template.title,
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
      changes: { fromTemplate: template.name, title: task.title },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: task, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

function calculateNextRun(pattern) {
  const now = new Date();
  switch (pattern) {
    case 'daily': return new Date(now.getTime() + 24 * 60 * 60 * 1000);
    case 'weekly': return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    case 'biweekly': return new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    case 'monthly': return new Date(now.setMonth(now.getMonth() + 1));
    default: return null;
  }
}

module.exports = router;
