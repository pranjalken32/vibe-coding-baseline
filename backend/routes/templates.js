const express = require('express');
const TaskTemplate = require('../models/TaskTemplate');
const Task = require('../models/Task');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

// Get all templates
router.get('/', async (req, res) => {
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

// Get single template
router.get('/:id', async (req, res) => {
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

// Create template
router.post('/', async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { name, description, defaultStatus, defaultPriority, defaultTags, isRecurring, recurrencePattern } = req.body;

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
      isRecurring,
      recurrencePattern,
      createdBy: userId,
    });

    res.status(201).json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Update template
router.put('/:id', async (req, res) => {
  try {
    const { orgId } = req.user;
    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId });

    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    const updates = req.body;
    Object.assign(template, updates);
    await template.save();

    res.json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Delete template
router.delete('/:id', async (req, res) => {
  try {
    const { orgId } = req.user;
    const template = await TaskTemplate.findOne({ _id: req.params.id, orgId });

    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    await TaskTemplate.deleteOne({ _id: template._id });
    res.json({ success: true, data: { message: 'Template deleted' }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Create task from template
router.post('/:id/create-task', async (req, res) => {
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
      createdBy: userId,
      dueDate,
    });

    res.status(201).json({ success: true, data: task, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
