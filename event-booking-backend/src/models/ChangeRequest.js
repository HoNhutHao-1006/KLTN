const mongoose = require('mongoose');

const changeRequestSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  requestedByName: String,
  type: { 
    type: String, 
    enum: ['SCOPE', 'BUDGET', 'TIMELINE', 'GUEST', 'VENUE', 'VENDOR', 'PROGRAM', 'OTHER'], 
    required: true 
  },
  title: { type: String, required: true },
  description: { type: String, required: true },
  impactAssessment: String,
  budgetImpact: { type: Number, default: 0 },
  timelineImpact: String,
  affectedItems: [String],
  oldValue: String,
  newValue: String,
  priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'], default: 'MEDIUM' },
  status: { type: String, enum: ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'IMPLEMENTED'], default: 'PENDING' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: Date,
  reviewNote: String,
  implementedAt: Date
}, { timestamps: true });

changeRequestSchema.index({ eventId: 1 });
changeRequestSchema.index({ status: 1 });

module.exports = mongoose.model('ChangeRequest', changeRequestSchema);
