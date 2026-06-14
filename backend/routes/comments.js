const express = require('express');
const TaskComment = require('../models/TaskComment');
const Task = require('../models/Task');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditHelper');

const router = express.Router();

router.use(authMiddleware);

router.get('/:taskId/comments', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const task = await Task.findOne({ _id: req.params.taskId, orgId });
    if (!task) {
      return res.status(404).json({ success: false, data: null, error: 'Task not found' });
    }

    const comments = await TaskComment.find({ orgId, taskId: req.params.taskId })
      .populate('userId', 'name email')
      .sort({ createdAt: 1 });
    res.json({ success: true, data: comments, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.post('/:taskId/comments', checkPermission('create', 'tasks'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({ success: false, data: null, error: 'Content is required' });
    }

    const task = await Task.findOne({ _id: req.params.taskId, orgId });
    if (!task) {
      return res.status(404).json({ success: false, data: null, error: 'Task not found' });
    }

    const comment = await TaskComment.create({
      orgId,
      taskId: req.params.taskId,
      userId,
      content,
    });

    await logAudit({
      orgId,
      userId,
      action: 'create',
      resource: 'comment',
      resourceId: comment._id,
      changes: { taskId: req.params.taskId, content },
      ipAddress: req.ip,
    });

    const populated = await TaskComment.findById(comment._id).populate('userId', 'name email');
    res.status(201).json({ success: true, data: populated, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
