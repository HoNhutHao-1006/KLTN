const mongoose = require('mongoose');

const taskTemplateSchema = new mongoose.Schema({
  eventType: {
    type: String,
    required: true,
    enum: ['CONCERT', 'CONFERENCE', 'GALA', 'EXHIBITION', 'MARATHON', 'OTHER'],
    index: true
  },
  taskCode: { type: String, required: true },
  name: { type: String, required: true },
  category: {
    type: String,
    enum: ['PLANNING', 'CREATIVE', 'PRODUCTION', 'OPERATION', 'FINANCE', 'LIAISON', 'MEDIA', 'LEGAL', 'ONSITE', 'POST_EVENT'],
    default: 'PLANNING'
  },
  defaultRole: {
    type: String,
    enum: ['PROJECT_LEAD', 'CREATIVE', 'PRODUCTION', 'OPERATION', 'FINANCE', 'LIAISON', 'MEDIA'],
    default: 'PROJECT_LEAD'
  },
  dDayOffset: { type: Number, required: true }, // Số ngày so với ngày diễn (âm là trước, dương là sau; VD: -60, -30, 0, +7)
  durationDays: { type: Number, default: 3 },
  dependentOnCodes: [{ type: String }], // Các taskCode tiên quyết phải hoàn thành trước
  defaultChecklist: [{ type: String }],
  description: String
}, { timestamps: true });

taskTemplateSchema.index({ eventType: 1, taskCode: 1 }, { unique: true });

module.exports = mongoose.model('TaskTemplate', taskTemplateSchema);
