const Notification = require('../models/Notification');

async function createNotification({ orgId, recipientId, type, title, message, taskId, triggeredBy }) {
  try {
    if (String(recipientId) === String(triggeredBy)) return null;
    return await Notification.create({
      orgId,
      recipientId,
      type,
      title,
      message,
      taskId,
      triggeredBy,
    });
  } catch (err) {
    console.error('Notification creation failed:', err.message);
    return null;
  }
}

async function notifyTaskAssigned({ orgId, task, assigneeId, assignedBy }) {
  const recipient = assigneeId || task.assigneeId;
  await createNotification({
    orgId,
    recipientId: recipient,
    type: 'task_assigned',
    title: 'Task Assigned',
    message: `You have been assigned to task "${task.title}"`,
    taskId: task._id,
    triggeredBy: assignedBy,
  });
}

async function notifyTaskStatusChanged({ orgId, task, oldStatus, newStatus, changedBy }) {
  if (String(task.createdBy) === String(changedBy)) return;
  const creatorId = task.createdBy._id || task.createdBy;
  await createNotification({
    orgId,
    recipientId: creatorId,
    type: 'task_status_changed',
    title: 'Task Status Updated',
    message: `Task "${task.title}" status changed from "${oldStatus}" to "${newStatus}"`,
    taskId: task._id,
    triggeredBy: changedBy,
  });
}

async function notifyTaskMentioned({ orgId, task, mentionedUserId, mentionedBy }) {
  await createNotification({
    orgId,
    recipientId: mentionedUserId,
    type: 'task_mentioned',
    title: 'Mentioned in a comment',
    message: `You were mentioned in task "${task.title}"`,
    taskId: task._id,
    triggeredBy: mentionedBy,
  });
}

async function notifyTaskCommented({ orgId, task, commenterId }) {
  const creatorId = task.createdBy._id || task.createdBy;
  await createNotification({
    orgId,
    recipientId: creatorId,
    type: 'task_commented',
    title: 'New Comment on Task',
    message: `A new comment was added to task "${task.title}"`,
    taskId: task._id,
    triggeredBy: commenterId,
  });

  if (task.assigneeId && String(task.assigneeId) !== String(creatorId)) {
    await createNotification({
      orgId,
      recipientId: task.assigneeId._id || task.assigneeId,
      type: 'task_commented',
      title: 'New Comment on Task',
      message: `A new comment was added to task "${task.title}"`,
      taskId: task._id,
      triggeredBy: commenterId,
    });
  }
}

module.exports = {
  createNotification,
  notifyTaskAssigned,
  notifyTaskStatusChanged,
  notifyTaskMentioned,
  notifyTaskCommented,
};
