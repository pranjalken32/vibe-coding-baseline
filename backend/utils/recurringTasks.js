const TaskTemplate = require('../models/TaskTemplate');
const Task = require('../models/Task');

function getNextDueDate(pattern) {
  const now = new Date();
  switch (pattern) {
    case 'daily':
      now.setDate(now.getDate() + 1);
      break;
    case 'weekly':
      now.setDate(now.getDate() + 7);
      break;
    case 'biweekly':
      now.setDate(now.getDate() + 14);
      break;
    case 'monthly':
      now.setMonth(now.getMonth() + 1);
      break;
    default:
      return null;
  }
  return now;
}

async function processRecurringTasks() {
  try {
    const recurringTemplates = await TaskTemplate.find({ isRecurring: true, recurrencePattern: { $ne: 'none' } });

    const createdTasks = [];
    for (const template of recurringTemplates) {
      const dueDate = getNextDueDate(template.recurrencePattern);

      const task = await Task.create({
        orgId: template.orgId,
        title: `[Recurring] ${template.name}`,
        description: template.description,
        status: template.defaultStatus,
        priority: template.defaultPriority,
        tags: [...(template.defaultTags || []), 'recurring'],
        createdBy: template.createdBy,
        dueDate,
      });

      createdTasks.push(task);
    }

    return { created: createdTasks.length, tasks: createdTasks };
  } catch (err) {
    console.error('Recurring task processing failed:', err.message);
    return { created: 0, error: err.message };
  }
}

module.exports = { processRecurringTasks, getNextDueDate };
