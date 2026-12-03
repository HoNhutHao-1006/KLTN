const mongoose = require('mongoose');

const aiRecommendationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  category: { type: String, enum: ['SUPPLIER_RISK', 'EQUIPMENT_SHORTAGE', 'STAFF_OVERLOAD', 'EVENT_RISK', 'COST_ANOMALY'], required: true },
  priorityScore: { type: Number, required: true }, // Priority score e.g. 92
  priorityLevel: { type: String, enum: ['VERY_HIGH', 'HIGH', 'MEDIUM', 'LOW'], default: 'HIGH' },
  riskScoreBefore: { type: Number, required: true }, // e.g. 82
  riskScoreAfter: { type: Number, default: 31 },
  confidenceScore: { type: Number, default: 91 }, // Confidence e.g. 91%
  
  eventId: { type: String },
  eventTitle: { type: String },
  
  // 7-Step Core Architecture Data
  evidence: [{ type: String }], // Bullet points of exact DB facts
  diagnosisWhy: { type: String, required: true },
  impact: {
    affectedEvent: String,
    affectedResource: String,
    affectedTimeline: String,
    businessImpact: String
  },
  options: [{
    optionId: String, // 'OPTION_A', 'OPTION_B', 'OPTION_C'
    name: String,
    description: String,
    costChange: String, // e.g. '+5%' or '0%'
    riskLevel: String, // 'LOW', 'MEDIUM', 'HIGH'
    reliability: String, // 'HIGH', 'MEDIUM'
    pros: String,
    cons: String
  }],
  decisionMatrix: [{
    optionName: String,
    cost: String,
    risk: String,
    reliability: String,
    time: String
  }],
  recommendedOptionId: { type: String, required: true }, // e.g. 'OPTION_B'
  recommendationReason: { type: String, required: true },
  whyNotOthers: [{
    optionId: String,
    reasonNotChosen: String
  }],
  actionPlan: [{ type: String }], // List of step-by-step action items
  
  historicalOutcomes: {
    pastUsageCount: { type: Number, default: 8 },
    successfulEventsCount: { type: Number, default: 8 },
    performanceRating: { type: String, default: 'EXCELLENT (100% Success Rate)' }
  },
  
  selectedOptionId: { type: String },
  status: { 
    type: String, 
    enum: ['NEW', 'VIEWED', 'ACCEPTED', 'REJECTED', 'EXECUTED', 'VERIFIED'], 
    default: 'NEW' 
  },
  executedAt: { type: Date },
  verifiedAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('AIRecommendation', aiRecommendationSchema);
