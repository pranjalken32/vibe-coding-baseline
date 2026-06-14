const express = require('express');
const TaskTemplate = require('../models/TaskTemplate');
const Task = require('../models/Task');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

// List all templates
router.get('/', async (req, res) => {
  try {
    const templates = await TaskTemplate.find({ org_id: req.user.orgId });
    res.json({ success: true, data: templates, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Get single template
router.get('/:id', async (req, res) => {
  try {
    const template = await TaskTemplate.findById(req.params.id);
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
    const { name, description, default_status, default_priority, default_tags } = req.body;
    const template = await TaskTemplate.create({
      name,
      description,
      default_status,
      default_priority,
      default_tags,
      created_by: req.user.id,
      org_id: req.user.orgId,
    });
    res.status(201).json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Update template
router.put('/:id', async (req, res) => {
  try {
    const template = await TaskTemplate.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updated_at: new Date() },
      { new: true }
    );
    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }
    res.json({ success: true, data: template, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Delete template
router.delete('/:id', async (req, res) => {
  try {
    const template = await TaskTemplate.findByIdAndDelete(req.params.id);
    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }
    res.json({ success: true, data: { message: 'Template deleted' }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Create task from template
router.post('/:id/create-task', async (req, res) => {
  try {
    const template = await TaskTemplate.findById(req.params.id);
    if (!template) {
      return res.status(404).json({ success: false, data: null, error: 'Template not found' });
    }
    const { title, assigneeId, dueDate } = req.body;
    const task = await Task.create({
      orgId: req.user.orgId,
      title: title || template.name,
      description: template.description,
      status: template.default_status,
      priority: template.default_priority,
      tags: template.default_tags,
      assigneeId,
      createdBy: req.user.id,
      dueDate,
    });
    res.status(201).json({ success: true, data: task, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
