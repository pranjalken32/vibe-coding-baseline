const express = require('express');
const Task = require('../models/Task');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

// Task summary report
router.get('/task-summary', async (req, res) => {
  try {
    const { orgId } = req.user;
    const summary = await Task.aggregate([
      { $match: { orgId: require('mongoose').Types.ObjectId(orgId) } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const byPriority = await Task.aggregate([
      { $match: { orgId: require('mongoose').Types.ObjectId(orgId) } },
      {
        $group: {
          _id: '$priority',
          count: { $sum: 1 },
        },
      },
    ]);

    res.json({
      success: true,
      data: { byStatus: summary, byPriority },
      error: null,
    });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Productivity report - tasks completed over time
router.get('/productivity', async (req, res) => {
  try {
    const { orgId } = req.user;
    const { days = 30 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(days));

    const completedTasks = await Task.aggregate([
      {
        $match: {
          orgId: require('mongoose').Types.ObjectId(orgId),
          completedAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      success: true,
      data: completedTasks,
      error: null,
    });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Overdue tasks report
router.get('/overdue', async (req, res) => {
  try {
    const { orgId } = req.user;
    const now = new Date();

    const overdueTasks = await Task.find({
      orgId,
      dueDate: { $lt: now },
      status: { $ne: 'done' },
    })
      .populate('assigneeId', 'name email')
      .sort({ dueDate: 1 });

    res.json({
      success: true,
      data: overdueTasks,
      error: null,
    });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Export report as CSV
router.get('/export/csv', async (req, res) => {
  try {
    const { orgId } = req.user;
    const tasks = await Task.find({ orgId }).populate('assigneeId', 'name email');

    const csvHeader = 'Title,Status,Priority,Assignee,Due Date,Created At\n';
    const csvRows = tasks.map(t =>
      `"${t.title}","${t.status}","${t.priority}","${t.assigneeId?.name || 'Unassigned'}","${t.dueDate ? new Date(t.dueDate).toLocaleDateString() : ''}","${new Date(t.createdAt).toLocaleDateString()}"`
    ).join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=tasks-report.csv');
    res.send(csvHeader + csvRows);
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
