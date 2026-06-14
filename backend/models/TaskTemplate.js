const mongoose = require('mongoose');

const taskTemplateSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, default: '' },
  default_status: { type: String, default: 'open' },
  default_priority: { type: String, default: 'medium' },
  default_tags: [{ type: String }],
  created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  org_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization' },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
});

module.exports = mongoose.model('TaskTemplate', taskTemplateSchema);
