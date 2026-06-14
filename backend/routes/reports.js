const express = require('express');
const mongoose = require('mongoose');
const Task = require('../models/Task');
const User = require('../models/User');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');

const router = express.Router();

router.use(authMiddleware);

// Get task distribution by status
router.get('/distribution/status', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const distribution = await Task.aggregate([
      { $match: { orgId: new mongoose.Types.ObjectId(orgId) } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { status: '$_id', count: 1, _id: 0 } },
    ]);
    res.json({ success: true, data: distribution, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Get task distribution by priority
router.get('/distribution/priority', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const distribution = await Task.aggregate([
      { $match: { orgId: new mongoose.Types.ObjectId(orgId) } },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
      { $project: { priority: '$_id', count: 1, _id: 0 } },
    ]);
    res.json({ success: true, data: distribution, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Get assignee workload report
router.get('/workload', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId } = req.user;

    const workload = await Task.aggregate([
      { $match: { orgId: new mongoose.Types.ObjectId(orgId), assigneeId: { $ne: null } } },
      {
        $group: {
          _id: '$assigneeId',
          totalTasks: { $sum: 1 },
          openTasks: { $sum: { $cond: [{ $eq: ['$status', 'open'] }, 1, 0] } },
          inProgressTasks: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
          doneTasks: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
          overdueTasks: {
            $sum: {
              $cond: [
                { $and: [
                  { $ne: ['$status', 'done'] },
                  { $ne: ['$dueDate', null] },
                  { $lt: ['$dueDate', new Date()] },
                ] },
                1,
                0,
              ],
            },
          },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 0,
          userId: '$_id',
          userName: '$user.name',
          userEmail: '$user.email',
          totalTasks: 1,
          openTasks: 1,
          inProgressTasks: 1,
          doneTasks: 1,
          overdueTasks: 1,
        },
      },
      { $sort: { totalTasks: -1 } },
    ]);

    res.json({ success: true, data: workload, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Get overdue tasks analysis
router.get('/overdue', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId } = req.user;

    const overdueTasks = await Task.find({
      orgId,
      status: { $ne: 'done' },
      dueDate: { $lt: new Date(), $ne: null },
    })
      .populate('assigneeId', 'name email')
      .populate('createdBy', 'name email')
      .sort({ dueDate: 1 });

    const overdueByPriority = await Task.aggregate([
      {
        $match: {
          orgId: new mongoose.Types.ObjectId(orgId),
          status: { $ne: 'done' },
          dueDate: { $lt: new Date(), $ne: null },
        },
      },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
      { $project: { priority: '$_id', count: 1, _id: 0 } },
    ]);

    res.json({
      success: true,
      data: {
        tasks: overdueTasks,
        totalOverdue: overdueTasks.length,
        byPriority: overdueByPriority,
      },
      error: null,
    });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Get tag analytics
router.get('/tags', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId } = req.user;

    const tagStats = await Task.aggregate([
      { $match: { orgId: new mongoose.Types.ObjectId(orgId), tags: { $exists: true, $ne: [] } } },
      { $unwind: '$tags' },
      {
        $group: {
          _id: '$tags',
          count: { $sum: 1 },
          openCount: { $sum: { $cond: [{ $ne: ['$status', 'done'] }, 1, 0] } },
          doneCount: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } },
        },
      },
      {
        $project: {
          tag: '$_id',
          count: 1,
          openCount: 1,
          doneCount: 1,
          _id: 0,
        },
      },
      { $sort: { count: -1 } },
    ]);

    res.json({ success: true, data: tagStats, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Get tasks completed over time
router.get('/completed-over-time', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const { days = 30 } = req.query;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(days));

    const completedTasks = await Task.aggregate([
      {
        $match: {
          orgId: new mongoose.Types.ObjectId(orgId),
          status: 'done',
          updatedAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$updatedAt' },
          },
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          date: '$_id',
          count: 1,
          _id: 0,
        },
      },
      { $sort: { date: 1 } },
    ]);

    res.json({ success: true, data: completedTasks, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Export tasks as CSV
router.get('/export/csv', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const tasks = await Task.find({ orgId })
      .populate('assigneeId', 'name email')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    const csvRows = [
      'ID,Title,Description,Status,Priority,Assignee,Created By,Tags,Due Date,Created At,Updated At',
    ];

    tasks.forEach(task => {
      const row = [
        task._id,
        `"${(task.title || '').replace(/"/g, '""')}"`,
        `"${(task.description || '').replace(/"/g, '""')}"`,
        task.status,
        task.priority,
        task.assigneeId ? `"${task.assigneeId.name}"` : '',
        task.createdBy ? `"${task.createdBy.name}"` : '',
        `"${(task.tags || []).join('; ')}"`,
        task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '',
        new Date(task.createdAt).toISOString(),
        new Date(task.updatedAt).toISOString(),
      ];
      csvRows.push(row.join(','));
    });

    const csv = csvRows.join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="tasks-export-${Date.now()}.csv"`);
    res.send(csv);
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
