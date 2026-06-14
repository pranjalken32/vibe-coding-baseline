const Task = require('../models/Task');

function getNextDate(frequency) {
  const now = new Date();
  if (frequency === 'daily') {
    return new Date(now.setDate(now.getDate() + 1));
  }
  if (frequency === 'weekly') {
    return new Date(now.setDate(now.getDate() + 7));
  }
  if (frequency === 'monthly') {
    return new Date(now.setMonth(now.getMonth() + 1));
  }
  return null;
}

async function processRecurringTasks() {
  const now = new Date();

  const recurringTasks = await Task.find({
    isRecurring: true,
    recurringFrequency: { $ne: null },
    nextRecurringDate: { $lte: now },
    status: { $ne: 'done' },
  });

  const created = [];

  for (const sourceTask of recurringTasks) {
    const newTask = await Task.create({
      orgId: sourceTask.orgId,
      title: sourceTask.title,
      description: sourceTask.description,
      priority: sourceTask.priority,
      assigneeId: sourceTask.assigneeId,
      createdBy: sourceTask.createdBy,
      tags: sourceTask.tags,
      templateId: sourceTask.templateId,
      isRecurring: false,
    });

    sourceTask.nextRecurringDate = getNextDate(sourceTask.recurringFrequency);
    await sourceTask.save();

    created.push(newTask);
  }

  return created;
}

module.exports = { processRecurringTasks, getNextDate };
