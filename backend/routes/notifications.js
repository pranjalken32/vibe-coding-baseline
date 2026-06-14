const express = require('express');
const Notification = require('../models/Notification');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');

const router = express.Router();

router.use(authMiddleware);

router.get('/', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { page = 1, limit = 20 } = req.query;
    const notifications = await Notification.find({ orgId, userId })
      .populate('actorId', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));
    const total = await Notification.countDocuments({ orgId, userId });
    res.json({ success: true, data: notifications, error: null, meta: { page: Number(page), limit: Number(limit), total } });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/unread-count', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const count = await Notification.countDocuments({ orgId, userId, read: false });
    res.json({ success: true, data: { count }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.put('/:id/read', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const notification = await Notification.findOne({ _id: req.params.id, orgId, userId });
    if (!notification) {
      return res.status(404).json({ success: false, data: null, error: 'Notification not found' });
    }
    notification.read = true;
    await notification.save();
    res.json({ success: true, data: notification, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.put('/mark-all-read', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    await Notification.updateMany({ orgId, userId, read: false }, { read: true });
    res.json({ success: true, data: { message: 'All notifications marked as read' }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/preferences', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const User = require('../models/User');
    const { orgId, id: userId } = req.user;
    const user = await User.findOne({ _id: userId, orgId });
    res.json({ success: true, data: user.notificationPrefs || { email: true, inApp: true }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.put('/preferences', checkPermission('read', 'tasks'), async (req, res) => {
  try {
    const User = require('../models/User');
    const { orgId, id: userId } = req.user;
    const user = await User.findOne({ _id: userId, orgId });
    if (!user) {
      return res.status(404).json({ success: false, data: null, error: 'User not found' });
    }
    user.notificationPrefs = { ...user.notificationPrefs, ...req.body };
    await user.save();
    res.json({ success: true, data: user.notificationPrefs, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
