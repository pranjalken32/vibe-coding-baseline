const express = require('express');
const Task = require('../models/Task');
const User = require('../models/User');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditHelper');

const router = express.Router();

router.use(authMiddleware);

router.get('/status', checkPermission('read', 'reports'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const statuses = ['open', 'in_progress', 'review', 'done'];
    const counts = {};
    for (const status of statuses) {
      counts[status] = await Task.countDocuments({ orgId, status });
    }
    res.json({ success: true, data: counts, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/priority', checkPermission('read', 'reports'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const priorities = ['low', 'medium', 'high', 'critical'];
    const counts = {};
    for (const priority of priorities) {
      counts[priority] = await Task.countDocuments({ orgId, priority });
    }
    res.json({ success: true, data: counts, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/completion', checkPermission('read', 'reports'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const total = await Task.countDocuments({ orgId });
    const completed = await Task.countDocuments({ orgId, status: 'done' });
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

    const last30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentCompleted = await Task.countDocuments({
      orgId,
      status: 'done',
      completedAt: { $gte: last30 },
    });

    res.json({
      success: true,
      data: { total, completed, rate, recentCompleted },
      error: null,
    });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/workload', checkPermission('read', 'reports'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const users = await User.find({ orgId }).select('name email');
    const workload = [];

    for (const user of users) {
      const assigned = await Task.countDocuments({ orgId, assigneeId: user._id });
      const completed = await Task.countDocuments({ orgId, assigneeId: user._id, status: 'done' });
      workload.push({
        userId: user._id,
        name: user.name,
        email: user.email,
        assigned,
        completed,
        pending: assigned - completed,
      });
    }

    res.json({ success: true, data: workload, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/export', checkPermission('read', 'reports'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const tasks = await Task.find({ orgId })
      .populate('assigneeId', 'name email')
      .populate('createdBy', 'name email')
      .lean();

    const csv = [
      'Title,Status,Priority,Assignee,CreatedBy,DueDate,CompletedAt',
      ...tasks.map(t => [
        `"${(t.title || '').replace(/"/g, '""')}"`,
        t.status,
        t.priority,
        t.assigneeId ? t.assigneeId.name : '',
        t.createdBy ? t.createdBy.name : '',
        t.dueDate ? new Date(t.dueDate).toISOString().split('T')[0] : '',
        t.completedAt ? new Date(t.completedAt).toISOString().split('T')[0] : '',
      ].join(',')),
    ].join('\n');

    await logAudit({
      orgId,
      userId,
      action: 'export',
      resource: 'report',
      resourceId: null,
      changes: { type: 'csv', taskCount: tasks.length },
      ipAddress: req.ip,
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=tasks-report.csv');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
