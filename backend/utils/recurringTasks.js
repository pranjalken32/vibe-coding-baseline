const TaskTemplate = require('../models/TaskTemplate');
const Task = require('../models/Task');
const { logAudit } = require('./auditHelper');

function calculateNextRun(pattern) {
  const now = new Date();
  switch (pattern) {
    case 'daily': return new Date(now.getTime() + 24 * 60 * 60 * 1000);
    case 'weekly': return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    case 'biweekly': return new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
    case 'monthly': {
      const next = new Date(now);
      next.setMonth(next.getMonth() + 1);
      return next;
    }
    default: return null;
  }
}

async function processRecurringTasks() {
  const now = new Date();
  const dueTemplates = await TaskTemplate.find({
    recurring: true,
    isActive: true,
    nextRunAt: { $lte: now },
  });

  const results = [];

  for (const template of dueTemplates) {
    try {
      const task = await Task.create({
        orgId: template.orgId,
        title: template.title,
        description: template.description,
        status: template.defaultStatus,
        priority: template.defaultPriority,
        tags: template.defaultTags,
        createdBy: template.createdBy,
      });

      await logAudit({
        orgId: template.orgId,
        userId: template.createdBy,
        action: 'create',
        resource: 'task',
        resourceId: task._id,
        changes: { fromRecurringTemplate: template.name, title: task.title },
      });

      template.nextRunAt = calculateNextRun(template.recurrencePattern);
      await template.save();

      results.push({ templateId: template._id, taskId: task._id, status: 'created' });
    } catch (err) {
      results.push({ templateId: template._id, status: 'error', error: err.message });
    }
  }

  return results;
}

module.exports = { processRecurringTasks, calculateNextRun };
