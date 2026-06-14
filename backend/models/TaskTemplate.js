const mongoose = require('mongoose');

const taskTemplateSchema = new mongoose.Schema({
  orgId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
  name: { type: String, required: true },
  description: { type: String, default: '' },
  defaultStatus: { type: String, enum: ['open', 'in_progress', 'review', 'done'], default: 'open' },
  defaultPriority: { type: String, enum: ['low', 'medium', 'high', 'critical'], default: 'medium' },
  defaultTags: [{ type: String }],
  isRecurring: { type: Boolean, default: false },
  recurrencePattern: { type: String, enum: ['daily', 'weekly', 'monthly', 'none'], default: 'none' },
  nextRunAt: { type: Date },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

module.exports = mongoose.model('TaskTemplate', taskTemplateSchema);
