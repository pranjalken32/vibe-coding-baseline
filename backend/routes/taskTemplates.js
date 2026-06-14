const express = require('express');
const TaskTemplate = require('../models/TaskTemplate');
const Task = require('../models/Task');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditHelper');

const router = express.Router({ mergeParams: true });

router.use(authMiddleware);

router.get('/', checkPermission('read', 'tasks'), async (req, res) => {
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

router.get('/:id', checkPermission('read', 'tasks'), async (req, res) => {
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

router.post('/', checkPermission('create', 'tasks'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { name, title, description, priority, tags, assigneeId, isRecurring, recurringFrequency } = req.body;

    if (!name || !title) {
      return res.status(400).json({ success: false, data: null, error: 'Name and title are required' });
    }

    const template = await TaskTemplate.create({
      orgId,
      name,
      title,
      description,
      priority,
      tags,
      assigneeId,
      createdBy: userId,
      isRecurring,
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

    res.status(201).json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.put('/:id', checkPermission('update', 'tasks'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const updates = req.body;

    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId });
    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    const oldValues = { name: template.name, title: template.title };
    Object.assign(template, updates);
    if (!template.isRecurring) {
      template.recurringFrequency = null;
    }
    await template.save();

    await logAudit({
      orgId,
      userId,
      action: 'update',
      resource: 'task_template',
      resourceId: template._id,
      changes: { before: oldValues, after: updates },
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

router.post('/:id/create-task', checkPermission('create', 'tasks'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId });

    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    let nextRecurringDate = null;
    if (template.isRecurring && template.recurringFrequency) {
      const now = new Date();
      if (template.recurringFrequency === 'daily') {
        nextRecurringDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      } else if (template.recurringFrequency === 'weekly') {
        nextRecurringDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      } else if (template.recurringFrequency === 'monthly') {
        nextRecurringDate = new Date(now);
        nextRecurringDate.setMonth(nextRecurringDate.getMonth() + 1);
      }
    }

    const task = await Task.create({
      orgId,
      title: template.title,
      description: template.description,
      priority: template.priority,
      tags: template.tags,
      assigneeId: template.assigneeId,
      createdBy: userId,
      templateId: template._id,
      isRecurring: template.isRecurring,
      recurringFrequency: template.recurringFrequency,
      nextRecurringDate,
    });

    await logAudit({
      orgId,
      userId,
      action: 'create_from_template',
      resource: 'task',
      resourceId: task._id,
      changes: { templateId: template._id, templateName: template.name },
      ipAddress: req.ip,
    });

    res.status(201).json({ success: true, data: task, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
