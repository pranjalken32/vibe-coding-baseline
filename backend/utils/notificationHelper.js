const Notification = require('../models/Notification');

async function createNotification({ orgId, recipientId, type, title, message, taskId, triggeredBy }) {
  try {
    if (String(recipientId) === String(triggeredBy)) return null;
    await Notification.create({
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
  }
}

async function notifyTaskAssigned({ orgId, task, assigneeId, assignedBy }) {
  await createNotification({
    orgId,
    recipientId: assigneeId,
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

async function notifyTaskDueSoon({ orgId, task }) {
  const recipientId = task.assigneeId || task.createdBy;
  if (!recipientId) return;
  await createNotification({
    orgId,
    recipientId: recipientId._id || recipientId,
    type: 'task_due_soon',
    title: 'Task Due Soon',
    message: `Task "${task.title}" is due ${new Date(task.dueDate).toLocaleDateString()}`,
    taskId: task._id,
    triggeredBy: null,
  });
}

async function notifyTaskOverdue({ orgId, task }) {
  const recipientId = task.assigneeId || task.createdBy;
  if (!recipientId) return;
  await createNotification({
    orgId,
    recipientId: recipientId._id || recipientId,
    type: 'task_overdue',
    title: 'Task Overdue',
    message: `Task "${task.title}" is overdue (was due ${new Date(task.dueDate).toLocaleDateString()})`,
    taskId: task._id,
    triggeredBy: null,
  });
}

module.exports = {
  createNotification,
  notifyTaskAssigned,
  notifyTaskStatusChanged,
  notifyTaskMentioned,
  notifyTaskDueSoon,
  notifyTaskOverdue,
};
