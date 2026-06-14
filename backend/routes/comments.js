const express = require('express');
const TaskComment = require('../models/TaskComment');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

// Get comments for a task
router.get('/tasks/:taskId/comments', async (req, res) => {
  try {
    const { orgId } = req.user;
    const { taskId } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const total = await TaskComment.countDocuments({ orgId, taskId });
    const comments = await TaskComment.find({ orgId, taskId })
      .populate('userId', 'name email')
      .sort({ createdAt: 1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      success: true,
      data: comments,
      error: null,
      meta: { page: Number(page), limit: Number(limit), total },
    });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Add a comment
router.post('/tasks/:taskId/comments', async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { taskId } = req.params;
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({ success: false, data: null, error: 'Content is required' });
    }

    const comment = await TaskComment.create({
      orgId,
      taskId,
      userId,
      content,
    });

    const populated = await TaskComment.findById(comment._id).populate('userId', 'name email');

    res.status(201).json({ success: true, data: populated, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Update a comment
router.put('/tasks/:taskId/comments/:commentId', async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { commentId } = req.params;
    const { content } = req.body;

    const comment = await TaskComment.findOne({ _id: commentId, orgId, userId });
    if (!comment) {
      return res.status(404).json({ success: false, data: null, error: 'Comment not found or not authorized' });
    }

    comment.content = content;
    comment.edited = true;
    await comment.save();

    res.json({ success: true, data: comment, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Delete a comment
router.delete('/tasks/:taskId/comments/:commentId', async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { commentId } = req.params;

    const comment = await TaskComment.findOne({ _id: commentId, orgId, userId });
    if (!comment) {
      return res.status(404).json({ success: false, data: null, error: 'Comment not found or not authorized' });
    }

    await TaskComment.deleteOne({ _id: comment._id });
    res.json({ success: true, data: { message: 'Comment deleted' }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
