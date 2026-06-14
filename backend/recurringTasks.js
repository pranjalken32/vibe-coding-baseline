const Task = require('./models/Task');

function computeNextDate(frequency) {
  const now = new Date();
  if (frequency === 'daily') {
    return new Date(now.getTime() + 24 * 60 * 60 * 1000);
  } else if (frequency === 'weekly') {
    return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  } else if (frequency === 'monthly') {
    const next = new Date(now);
    next.setMonth(next.getMonth() + 1);
    return next;
  }
  return null;
}

async function processRecurringTasks() {
  const dueTasks = await Task.find({
    isRecurring: true,
    nextRecurringDate: { $lte: new Date() },
  });

  for (const task of dueTasks) {
    const newTask = await Task.create({
      orgId: task.orgId,
      title: task.title,
      description: task.description,
      priority: task.priority,
      assigneeId: task.assigneeId,
      createdBy: task.createdBy,
      tags: task.tags,
      templateId: task.templateId,
      isRecurring: false,
    });

    task.nextRecurringDate = computeNextDate(task.recurringFrequency);
    await task.save();

    console.log(`Created recurring task: ${newTask.title} (next: ${task.nextRecurringDate})`);
  }

  return dueTasks.length;
}

let intervalId = null;

function startRecurringScheduler(intervalMs = 60 * 60 * 1000) {
  console.log('Recurring task scheduler started');
  intervalId = setInterval(async () => {
    try {
      const count = await processRecurringTasks();
      if (count > 0) {
        console.log(`Processed ${count} recurring task(s)`);
      }
    } catch (err) {
      console.error('Recurring task error:', err.message);
    }
  }, intervalMs);
  return intervalId;
}

function stopRecurringScheduler() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

module.exports = { processRecurringTasks, startRecurringScheduler, stopRecurringScheduler };
