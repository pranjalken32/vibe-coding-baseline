const express = require('express');
const Task = require('../models/Task');
const User = require('../models/User');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditHelper');

const router = express.Router();

router.use(authMiddleware);

router.get('/summary', checkPermission('read', 'reports'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const { startDate, endDate } = req.query;
    const filter = { orgId };

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const statusCounts = await Task.aggregate([
      { $match: filter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const priorityCounts = await Task.aggregate([
      { $match: filter },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]);

    const totalTasks = await Task.countDocuments(filter);
    const completedTasks = await Task.countDocuments({ ...filter, status: 'done' });

    res.json({
      success: true,
      data: {
        totalTasks,
        completedTasks,
        completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
        statusBreakdown: statusCounts.reduce((acc, s) => { acc[s._id] = s.count; return acc; }, {}),
        priorityBreakdown: priorityCounts.reduce((acc, p) => { acc[p._id] = p.count; return acc; }, {}),
      },
      error: null,
    });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/productivity', checkPermission('read', 'reports'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const { days = 30 } = req.query;
    const since = new Date(Date.now() - Number(days) * 24 * 60 * 60 * 1000);

    const dailyCreated = await Task.aggregate([
      { $match: { orgId, createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    const dailyCompleted = await Task.aggregate([
      { $match: { orgId, completedAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    const userProductivity = await Task.aggregate([
      { $match: { orgId, status: 'done', completedAt: { $gte: since } } },
      { $group: { _id: '$assigneeId', completed: { $sum: 1 } } },
      { $sort: { completed: -1 } },
    ]);

    res.json({
      success: true,
      data: { dailyCreated, dailyCompleted, userProductivity },
      error: null,
    });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/export', checkPermission('export', 'reports'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const { format = 'csv' } = req.query;

    const tasks = await Task.find({ orgId })
      .populate('assigneeId', 'name email')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    await logAudit({
      orgId,
      userId: req.user.id,
      action: 'read',
      resource: 'report',
      resourceId: null,
      changes: { exportFormat: format, taskCount: tasks.length },
      ipAddress: req.ip,
    });

    if (format === 'csv') {
      const header = 'Title,Status,Priority,Assignee,CreatedBy,DueDate,CreatedAt\n';
      const rows = tasks.map(t =>
        `"${t.title}","${t.status}","${t.priority}","${t.assigneeId?.name || ''}","${t.createdBy?.name || ''}","${t.dueDate || ''}","${t.createdAt}"`
      ).join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.send(header + rows);
    } else {
      res.json({ success: true, data: tasks, error: null });
    }
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
