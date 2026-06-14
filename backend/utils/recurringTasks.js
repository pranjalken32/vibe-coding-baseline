const Task = require('../models/Task');

function getNextRecurrenceDate(current, pattern) {
  const next = new Date(current);
  switch (pattern) {
    case 'daily':
      next.setDate(next.getDate() + 1);
      break;
    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
    default:
      next.setDate(next.getDate() + 7);
  }
  return next;
}

async function processRecurringTasks() {
  const now = new Date();
  const dueTasks = await Task.find({
    isRecurring: true,
    nextRecurrence: { $lte: now },
  });

  for (const task of dueTasks) {
    await Task.create({
      orgId: task.orgId,
      title: task.title,
      description: task.description,
      status: 'open',
      priority: task.priority,
      assigneeId: task.assigneeId,
      createdBy: task.createdBy,
      tags: task.tags,
    });

    task.nextRecurrence = getNextRecurrenceDate(now, task.recurrence);
    await task.save();
  }
}

const INTERVAL_MS = 60 * 60 * 1000;
setInterval(processRecurringTasks, INTERVAL_MS);

module.exports = { processRecurringTasks, getNextRecurrenceDate };
