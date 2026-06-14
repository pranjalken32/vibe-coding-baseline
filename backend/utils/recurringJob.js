const Task = require('../models/Task');

async function processRecurringTasks() {
  const now = new Date();
  const recurringTasks = await Task.find({
    recurrence: { $ne: 'none' },
    status: 'done',
    $or: [
      { recurrenceEndDate: { $exists: false } },
      { recurrenceEndDate: { $gte: now } },
    ],
  });

  for (const task of recurringTasks) {
    const lastRecurred = task.lastRecurredAt || task.completedAt || task.createdAt;
    let shouldRecur = false;

    const diffMs = now - lastRecurred;
    const diffDays = diffMs / (1000 * 60 * 60 * 24);

    if (task.recurrence === 'daily' && diffDays >= 1) shouldRecur = true;
    if (task.recurrence === 'weekly' && diffDays >= 7) shouldRecur = true;
    if (task.recurrence === 'monthly' && diffDays >= 30) shouldRecur = true;

    if (shouldRecur) {
      await Task.create({
        orgId: task.orgId,
        title: task.title,
        description: task.description,
        priority: task.priority,
        assigneeId: task.assigneeId,
        createdBy: task.createdBy,
        tags: task.tags,
        recurrence: task.recurrence,
        recurrenceEndDate: task.recurrenceEndDate,
      });
      task.lastRecurredAt = now;
      await task.save();
    }
  }
}

// Run every 60 seconds
setInterval(processRecurringTasks, 60000);

module.exports = { processRecurringTasks };
