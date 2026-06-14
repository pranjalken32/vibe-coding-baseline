const express = require('express');
const Notification = require('../models/Notification');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

// Get all notifications for current user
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

    res.json({
      success: true,
      data: notifications,
      error: null,
      meta: { page: Number(page), limit: Number(limit), total },
    });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Get unread count
router.get('/unread-count', async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const count = await Notification.countDocuments({ orgId, userId, read: false });
    res.json({ success: true, data: { count }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Mark notification as read
router.put('/:id/read', async (req, res) => {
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

// Mark all as read
router.put('/mark-all-read', async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    await Notification.updateMany({ orgId, userId, read: false }, { read: true });
    res.json({ success: true, data: { message: 'All notifications marked as read' }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

// Delete a notification
router.delete('/:id', async (req, res) => {
  try {
    const { orgId, id: userId } = req.user;
    const notification = await Notification.findOne({ _id: req.params.id, orgId, userId });

    if (!notification) {
      return res.status(404).json({ success: false, data: null, error: 'Notification not found' });
    }

    await Notification.deleteOne({ _id: notification._id });
    res.json({ success: true, data: { message: 'Notification deleted' }, error: null });
  } catch (err) {
    res.status(500).json({ success: false, data: null, error: err.message });
  }
});

module.exports = router;
