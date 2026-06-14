const express = require('express');
const TaskComment = require('../models/TaskComment');
const Task = require('../models/Task');
const AuditLog = require('../models/AuditLog');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditHelper');

const router = express.Router();

router.use(authMiddleware);

router.get('/:taskId/comments', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const { taskId } = req.params;

    const task = await Task.findOne({ _id: taskId, orgId });
    if (!task) {
      return res.status(404).json({ success: false, data: null, error: 'Task not found' });
    }

    const comments = await TaskComment.find({ orgId, taskId })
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
    const { taskId } = req.params;
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({ success: false, data: null, error: 'Comment content is required' });
    }

    const task = await Task.findOne({ _id: taskId, orgId });
    if (!task) {
      return res.status(404).json({ success: false, data: null, error: 'Task not found' });
    }

    const comment = await TaskComment.create({ orgId, taskId, userId, content });

    await logAudit({
      orgId,
      userId,
      action: 'create',
      resource: 'comment',
      resourceId: comment._id,
      changes: { taskId, content: content.substring(0, 100) },
      ipAddress: req.ip,
    });

    const populated = await TaskComment.findById(comment._id).populate('userId', 'name email');
    res.status(201).json({ success: true, data: populated, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.put('/:taskId/comments/:commentId', checkPermission('update', 'tasks'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { taskId, commentId } = req.params;
    const { content } = req.body;

    const comment = await TaskComment.findOne({ _id: commentId, orgId, taskId });
    if (!comment) {
      return res.status(404).json({ success: false, data: null, error: 'Comment not found' });
    }

    comment.content = content;
    comment.editedAt = new Date();
    await comment.save();

    await logAudit({
      orgId,
      userId,
      action: 'update',
      resource: 'comment',
      resourceId: comment._id,
      changes: { content: content.substring(0, 100) },
      ipAddress: req.ip,
    });

    const populated = await TaskComment.findById(comment._id).populate('userId', 'name email');
    res.json({ success: true, data: populated, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.delete('/:taskId/comments/:commentId', checkPermission('delete', 'tasks'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { taskId, commentId } = req.params;

    const comment = await TaskComment.findOne({ _id: commentId, orgId, taskId });
    if (!comment) {
      return res.status(404).json({ success: false, data: null, error: 'Comment not found' });
    }

    await TaskComment.deleteOne({ _id: comment._id });

    await logAudit({
      orgId,
      userId,
      action: 'delete',
      resource: 'comment',
      resourceId: comment._id,
      changes: { taskId },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: { message: 'Comment deleted' }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/:taskId/activity', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const { taskId } = req.params;

    const task = await Task.findOne({ _id: taskId, orgId });
    if (!task) {
      return res.status(404).json({ success: false, data: null, error: 'Task not found' });
    }

    const auditLogs = await AuditLog.find({
      orgId,
      resource: 'task',
      resourceId: taskId,
    }).sort({ timestamp: -1 }).limit(50);

    const comments = await TaskComment.find({ orgId, taskId })
      .populate('userId', 'name email')
      .sort({ createdAt: -1 });

    const timeline = [
      ...auditLogs.map(log => ({
        type: 'audit',
        action: log.action,
        changes: log.changes,
        userId: log.userId,
        timestamp: log.timestamp,
      })),
      ...comments.map(c => ({
        type: 'comment',
        content: c.content,
        userId: c.userId,
        userName: c.userId?.name,
        timestamp: c.createdAt,
      })),
    ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.json({ success: true, data: timeline, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
