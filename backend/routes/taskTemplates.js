const express = require('express');
const TaskTemplate = require('../models/TaskTemplate');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');

const router = express.Router();

router.use(authMiddleware);

// List all templates
router.get('/', async (req, res) => {
  try {
    const templates = await TaskTemplate.find()
      .populate('assignee', 'name email')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: templates, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Get template by ID
router.get('/:id', async (req, res) => {
  try {
    const template = await TaskTemplate.findById(req.params.id)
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

// Create template
router.post('/', async (req, res) => {
  try {
    const { name, title, description, priority, assignee, tags, isRecurring, recurringFrequency } = req.body;

    if (!name || !title) {
      return res.status(400).json({ success: false, data: null, error: 'Name and title are required' });
    }

    const template = await TaskTemplate.create({
      name,
      title,
      description,
      priority,
      assignee,
      tags,
      isRecurring,
      recurringFrequency: isRecurring ? recurringFrequency : null,
      createdBy: req.user.id,
    });

    res.status(201).json({ success: true, data: template, error: null });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, data: null, error: 'Template name already exists' });
    }
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Update template
router.put('/:id', async (req, res) => {
  try {
    const { name, title, description, priority, assignee, tags, isRecurring, recurringFrequency } = req.body;

    const template = await TaskTemplate.findById(req.params.id);
    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    if (name !== undefined) template.name = name;
    if (title !== undefined) template.title = title;
    if (description !== undefined) template.description = description;
    if (priority !== undefined) template.priority = priority;
    if (assignee !== undefined) template.assignee = assignee;
    if (tags !== undefined) template.tags = tags;
    if (isRecurring !== undefined) template.isRecurring = isRecurring;
    if (recurringFrequency !== undefined) template.recurringFrequency = recurringFrequency;

    await template.save();

    res.json({ success: true, data: template, error: null });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, data: null, error: 'Template name already exists' });
    }
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Delete template
router.delete('/:id', async (req, res) => {
  try {
    const template = await TaskTemplate.findById(req.params.id);
    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }

    await TaskTemplate.deleteOne({ _id: template._id });
    res.json({ success: true, data: { message: 'Template deleted' }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
