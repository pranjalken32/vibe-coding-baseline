const express = require('express');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { authMiddleware } = require('../middleware/auth');
const { checkPermission } = require('../middleware/rbac');
const { logAudit } = require('../utils/auditHelper');

const router = express.Router();

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const { page = 1, limit = 20, unreadOnly } = req.query;
    const filter = { orgId, userId };
    if (unreadOnly === 'true') filter.read = false;

    const total = await Notification.countDocuments(filter);
    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const unreadCount = await Notification.countDocuments({ orgId, userId, read: false });

    res.json({
      success: true,
      data: notifications,
      error: null,
      meta: { page: Number(page), limit: Number(limit), total, unreadCount },
    });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.put('/:id/read', async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const notification = await Notification.findOne({ _id: req.params.id, orgId, userId });

    if (!notification) {
      return res.status(404).json({ success: false, data: null, error: 'Notification not found' });
    }

    notification.read = true;
    notification.readAt = new Date();
    await notification.save();

    res.json({ success: true, data: notification, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.put('/mark-all-read', async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    await Notification.updateMany(
      { orgId, userId, read: false },
      { $set: { read: true, readAt: new Date() } }
    );

    await logAudit({
      orgId,
      userId,
      action: 'update',
      resource: 'notification',
      resourceId: null,
      changes: { action: 'mark_all_read' },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: { message: 'All notifications marked as read' }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const notification = await Notification.findOne({ _id: req.params.id, orgId, userId });

    if (!notification) {
      return res.status(404).json({ success: false, data: null, error: 'Notification not found' });
    }

    await Notification.deleteOne({ _id: notification._id });

    await logAudit({
      orgId,
      userId,
      action: 'delete',
      resource: 'notification',
      resourceId: notification._id,
      changes: { title: notification.title },
      ipAddress: req.ip,
    });

    res.json({ success: true, data: { message: 'Notification deleted' }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.get('/preferences', async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const user = await User.findOne({ _id: userId, orgId });
    if (!user) {
      return res.status(404).json({ success: false, data: null, error: 'User not found' });
    }
    res.json({ success: true, data: user.notificationPrefs || {}, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

router.put('/preferences', async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const user = await User.findOne({ _id: userId, orgId });
    if (!user) {
      return res.status(404).json({ success: false, data: null, error: 'User not found' });
    }

    user.notificationPrefs = req.body;
    await user.save();

    await logAudit({
      orgId,
      userId,
      action: 'update',
      resource: 'notification_preferences',
      resourceId: userId,
      changes: req.body,
      ipAddress: req.ip,
    });

    res.json({ success: true, data: user.notificationPrefs, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
