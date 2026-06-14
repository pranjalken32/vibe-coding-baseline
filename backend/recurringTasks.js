const Task = require('./models/Task');

const MS_PER_HOUR = 60 * 60 * 1000;

function calculateNextDate(frequency) {
  const now = new Date();
  switch (frequency) {
    case 'daily':
      return new Date(now.getTime() + 24 * MS_PER_HOUR);
    case 'weekly':
      return new Date(now.getTime() + 7 * 24 * MS_PER_HOUR);
    case 'monthly': {
      const next = new Date(now);
      next.setMonth(next.getMonth() + 1);
      return next;
    }
    default:
      return null;
  }
}

async function processRecurringTasks() {
  try {
    const due = await Task.find({
      isRecurring: true,
      recurringFrequency: { $in: ['daily', 'weekly', 'monthly'] },
      nextRecurringDate: { $lte: new Date() },
    });

    for (const task of due) {
      const newTask = await Task.create({
        orgId: task.orgId,
        title: task.title,
        description: task.description,
        status: 'open',
        priority: task.priority,
        assigneeId: task.assigneeId,
        createdBy: task.createdBy,
        tags: task.tags,
        isRecurring: false,
      });

      task.nextRecurringDate = calculateNextDate(task.recurringFrequency);
      await task.save();

      console.log(`Recurring: created task "${newTask.title}" from "${task._id}"`);
    }
  } catch (err) {
    console.error('Recurring task processing error:', err.message);
  }
}

function startRecurringTaskScheduler() {
  console.log('Recurring task scheduler started (runs every hour)');
  setInterval(processRecurringTasks, MS_PER_HOUR);
  processRecurringTasks();
}

module.exports = { startRecurringTaskScheduler, processRecurringTasks };
