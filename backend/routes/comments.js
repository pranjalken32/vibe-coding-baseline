const express = require('express');
const TaskComment = require('../models/TaskComment');
const Task = require('../models/Task');

const router = express.Router();

// Get comments for a task
router.get('/:taskId', async (req, res) => {
  try {
    const comments = await TaskComment.find({ task_id: req.params.taskId })
      .populate('user_id', 'name email')
      .sort({ created_at: -1 });
    res.json({ comments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add a comment to a task
router.post('/:taskId', async (req, res) => {
  try {
    const { text, userId } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Comment text is required' });
    }
    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    const comment = await TaskComment.create({
      task_id: req.params.taskId,
      user_id: userId,
      text,
    });
    const populated = await comment.populate('user_id', 'name email');
    res.status(201).json({ comment: populated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
