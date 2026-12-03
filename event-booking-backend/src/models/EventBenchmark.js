const mongoose = require('mongoose');

const eventBenchmarkSchema = new mongoose.Schema({
  eventType: { type: String, required: true, unique: true }, // e.g. 'PRODUCT_LAUNCH', 'CONCERT', 'WEDDING', 'CONFERENCE', 'EXHIBITION', 'GALA_DINNER'
  guestRange: {
    min: { type: Number },
    max: { type: Number }
  },
  budgetBreakdown: {
    venue: { minRatio: Number, maxRatio: Number, avgRatio: Number },
    stage: { minRatio: Number, maxRatio: Number, avgRatio: Number },
    led: { minRatio: Number, maxRatio: Number, avgRatio: Number },
    sound: { minRatio: Number, maxRatio: Number, avgRatio: Number },
    lighting: { minRatio: Number, maxRatio: Number, avgRatio: Number },
    catering: { minRatio: Number, maxRatio: Number, avgRatio: Number },
    livestream: { minRatio: Number, maxRatio: Number, avgRatio: Number },
    photography: { minRatio: Number, maxRatio: Number, avgRatio: Number },
    mc: { minRatio: Number, maxRatio: Number, avgRatio: Number },
    decoration: { minRatio: Number, maxRatio: Number, avgRatio: Number },
    security: { minRatio: Number, maxRatio: Number, avgRatio: Number },
    staff: { minRatio: Number, maxRatio: Number, avgRatio: Number },
    contingency: { minRatio: Number, maxRatio: Number, avgRatio: Number }
  },
  timelineTemplate: [{
    taskName: { type: String },
    typicalDuration: { type: Number }, // phút
    dependsOn: [{ type: String }],
    phase: { type: String, enum: ['setup', 'execution', 'teardown'] },
    category: { type: String },
    crewNeeded: { type: Number }
  }],
  riskFactors: [{
    condition: { type: String },
    severity: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] },
    description: { type: String }
  }],
  description: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('EventBenchmark', eventBenchmarkSchema);
