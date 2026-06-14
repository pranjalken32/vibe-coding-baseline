const express = require('express');
const Task = require('../models/Task');
const User = require('../models/User');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');

const router = express.Router();

router.use(authMiddleware);

router.get('/by-status', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const distribution = await Task.aggregate([
      { $match: { orgId: require('mongoose').Types.ObjectId(orgId) } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    res.json({ success: true, data: distribution, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/by-priority', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const distribution = await Task.aggregate([
      { $match: { orgId: require('mongoose').Types.ObjectId(orgId) } },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]);
    res.json({ success: true, data: distribution, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/completion-over-time', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const completions = await Task.aggregate([
      {
        $match: {
          orgId: require('mongoose').Types.ObjectId(orgId),
          completedAt: { $gte: thirtyDaysAgo },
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
    res.json({ success: true, data: completions, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/team-workload', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId } = req.user;
    const workload = await Task.aggregate([
      { $match: { orgId: require('mongoose').Types.ObjectId(orgId), assigneeId: { $ne: null } } },
      { $group: { _id: '$assigneeId', total: { $sum: 1 }, open: { $sum: { $cond: [{ $ne: ['$status', 'done'] }, 1, 0] } }, done: { $sum: { $cond: [{ $eq: ['$status', 'done'] }, 1, 0] } } } },
    ]);

    const userIds = workload.map(w => w._id);
    const users = await User.find({ _id: { $in: userIds } }, 'name email');
    const userMap = {};
    users.forEach(u => { userMap[u._id.toString()] = u; });

    const result = workload.map(w => ({
      user: userMap[w._id.toString()] || { name: 'Unknown', email: '' },
      total: w.total,
      open: w.open,
      done: w.done,
    }));

    res.json({ success: true, data: result, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
