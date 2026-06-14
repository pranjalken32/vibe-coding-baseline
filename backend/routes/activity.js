const express = require('express');
const AuditLog = require('../models/AuditLog');
const TaskComment = require('../models/TaskComment');

const router = express.Router();

// Get activity timeline for a task
router.get('/:taskId', async (req, res) => {
  try {
    const taskId = req.params.taskId;

    const auditEntries = await AuditLog.find({ resourceId: taskId, resource: 'task' })
      .populate('userId', 'name email')
      .sort({ timestamp: -1 });

    const comments = await TaskComment.find({ task_id: taskId })
      .populate('user_id', 'name email')
      .sort({ created_at: -1 });

    const timeline = [];

    for (const entry of auditEntries) {
      timeline.push({
        type: 'activity',
        action: entry.action,
        user: entry.userId,
        changes: entry.changes,
        timestamp: entry.timestamp,
      });
    }

    for (const comment of comments) {
      timeline.push({
        type: 'comment',
        user: comment.user_id,
        text: comment.text,
        timestamp: comment.created_at,
      });
    }

    timeline.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    res.json({ timeline });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
