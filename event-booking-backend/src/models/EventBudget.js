const mongoose = require('mongoose');

const eventBudgetSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  category: { 
    type: String, 
    enum: ['VENUE', 'CATERING', 'STAGE', 'AV', 'MC', 'DECORATION', 'PRINTING', 'STAFF', 'PHOTOGRAPHY', 'SECURITY', 'LIVESTREAM', 'TRANSPORTATION', 'CONTINGENCY', 'OTHER'], 
    required: true 
  },
  description: String,
  estimatedAmount: { type: Number, default: 0 },
  actualAmount: { type: Number, default: 0 },
  variance: { type: Number, default: 0 },
  variancePercent: { type: Number, default: 0 },
  status: { type: String, enum: ['DRAFT', 'APPROVED', 'OVERSPENT', 'UNDER_BUDGET', 'SETTLED'], default: 'DRAFT' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt: Date,
  notes: String
}, { timestamps: true });

eventBudgetSchema.index({ eventId: 1 });
eventBudgetSchema.index({ category: 1 });

module.exports = mongoose.model('EventBudget', eventBudgetSchema);
