const mongoose = require('mongoose');

const taskTemplateSchema = new mongoose.Schema({
  orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
  name: { type: String, required: true },
  description: { type: String, default: '' },
  title: { type: String, required: true },
  defaultStatus: { type: String, enum: ['open', 'in_progress', 'review', 'done'], default: 'open' },
  defaultPriority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  defaultTags: [{ type: String }],
  recurring: { type: Boolean, default: false },
  recurrencePattern: { type: String, enum: ['daily', 'weekly', 'biweekly', 'monthly', 'none'], default: 'none' },
  nextRunAt: { type: Date },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

taskTemplateSchema.index({ orgId: 1 });
taskTemplateSchema.index({ recurring: 1, isActive: 1, nextRunAt: 1 });

module.exports = mongoose.model('TaskTemplate', taskTemplateSchema);
