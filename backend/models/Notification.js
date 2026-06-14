const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['taskAssigned', 'taskUpdated', 'commentAdded', 'statusChange', 'dueDateReminder'], required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  resourceType: { type: String, enum: ['task', 'comment', 'user'], default: 'task' },
  resourceId: { type: mongoose.Schema.Types.ObjectId },
  read: { type: Boolean, default: false },
  readAt: { type: Date },
}, { timestamps: true });

notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });
notificationSchema.index({ orgId: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
