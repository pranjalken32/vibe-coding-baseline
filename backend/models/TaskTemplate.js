const mongoose = require('mongoose');

const TaskTemplateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },
  category: {
    type: String,
    trim: true,
    default: 'general',
  },
  tags: [{ type: String }],
  assignee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  orgId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  isRecurring: { type: Boolean, default: false },
  recurringFrequency: { type: String, enum: ['daily', 'weekly', 'monthly', null], default: null },
  usageCount: { type: Number, default: 0 },
}, { timestamps: true });

TaskTemplateSchema.index({ orgId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('TaskTemplate', TaskTemplateSchema);
