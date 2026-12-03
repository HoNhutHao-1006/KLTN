const mongoose = require('mongoose');

const AiInsightSchema = new mongoose.Schema({
  insightCode: {
    type: String,
    required: true,
    index: true
  },
  ruleHash: {
    type: String,
    required: true,
    index: true
  },
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: false,
    index: true
  },
  eventTitle: {
    type: String,
    required: true
  },
  category: {
    type: String,
    enum: ['PERMIT', 'TICKETING', 'WORKFORCE', 'FINANCE', 'SCHEDULE', 'GENERAL'],
    default: 'GENERAL',
    index: true
  },
  severity: {
    type: String,
    enum: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'],
    default: 'MEDIUM',
    index: true
  },
  finding: {
    type: String,
    required: true
  },
  evidence: {
    type: String,
    required: true
  },
  suggestedAction: {
    type: String,
    required: true
  },
  actionRoute: {
    type: String,
    required: true
  },
  actionPayload: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  whyExplanation: {
    type: String,
    required: true
  },
  tier1RuleId: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['NEW', 'VIEWED', 'RESOLVED', 'DISMISSED'],
    default: 'NEW',
    index: true
  },
  dismissReason: {
    type: String,
    default: ''
  },
  resolvedBy: {
    type: String,
    default: ''
  },
  resolvedAt: {
    type: Date
  },
  targetRoles: [{
    type: String
  }],
  isArchived: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

// Composite index for fast lookups and deduplication
AiInsightSchema.index({ ruleHash: 1, status: 1 });

module.exports = mongoose.model('AiInsight', AiInsightSchema);
