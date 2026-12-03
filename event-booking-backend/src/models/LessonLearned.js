const mongoose = require('mongoose');

const lessonLearnedSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  category: { 
    type: String, 
    enum: ['WHAT_WENT_WELL', 'WHAT_WENT_WRONG', 'WHAT_TO_CHANGE', 'WHAT_TO_REPEAT', 'AI_INSIGHT'], 
    required: true 
  },
  title: { type: String, required: true },
  description: { type: String, required: true },
  impact: String,
  recommendation: String,
  relatedVendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  relatedCategory: String,
  tags: [String],
  isAIGenerated: { type: Boolean, default: false }
}, { timestamps: true });

lessonLearnedSchema.index({ eventId: 1 });
lessonLearnedSchema.index({ category: 1 });

module.exports = mongoose.model('LessonLearned', lessonLearnedSchema);
