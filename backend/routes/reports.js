const express = require('express');
const Task = require('../models/Task');
const User = require('../models/User');

const router = express.Router();

// Task distribution by status
router.get('/task-distribution', async (req, res) => {
  try {
    const distribution = await Task.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    res.json({ report: distribution });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Completion trends (last 30 days)
router.get('/completion-trends', async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const trends = await Task.aggregate([
      { $match: { completedAt: { $gte: thirtyDaysAgo } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    res.json({ report: trends });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Team workload
router.get('/team-workload', async (req, res) => {
  try {
    const workload = await Task.aggregate([
      { $match: { status: { $ne: 'done' } } },
      { $group: { _id: '$assigneeId', taskCount: { $sum: 1 } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      { $project: { taskCount: 1, userName: '$user.name', userEmail: '$user.email' } }
    ]);
    res.json({ report: workload });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Priority breakdown
router.get('/priority-breakdown', async (req, res) => {
  try {
    const breakdown = await Task.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);
    res.json({ report: breakdown });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
