const mongoose = require('mongoose');

const factorSchema = new mongoose.Schema({
  key: { 
    type: String, 
    required: true,
    enum: ['weather', 'traffic', 'salesPotential', 'scheduleConflict', 'holiday', 'dayOfWeek']
  },
  name: { type: String, required: true },
  score: { type: Number, default: null }, // 0 - 100 or null if not scored
  weight: { type: Number, default: 0 },
  hasData: { type: Boolean, default: false },
  status: { 
    type: String, 
    enum: ['VALID', 'OUT_OF_RANGE', 'INDOOR_SKIPPED', 'ERROR', 'NO_DATA', 'CRITICAL_CONFLICT'], 
    default: 'VALID' 
  },
  statusText: { type: String, default: '' },
  details: { type: String, default: '' },
  dataSource: { type: String, required: true },
  includedInScore: { type: Boolean, default: true }
}, { _id: false });

const feasibilityCheckSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  eventTitle: String,
  eventDate: String,
  location: String,
  eventType: String,
  isOutdoor: { type: Boolean, default: false },
  overallScore: { type: Number, required: true },
  feasibilityLevel: { 
    type: String, 
    enum: ['HIGH', 'MEDIUM', 'LOW'], 
    default: 'HIGH' 
  },
  scoreDisplay: { type: String, default: '' },
  availableFactorsCount: { type: Number, default: 0 },
  totalApplicableFactors: { type: Number, default: 4 },
  calculationFormula: String,
  factors: [factorSchema],
  holidayWarning: String,
  riskScoreLink: { type: String, default: 'Event Risk Score & Digital Twin' },
  aiSummary: { type: String, default: '' },
  evaluatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

feasibilityCheckSchema.index({ eventId: 1, createdAt: -1 });

module.exports = mongoose.model('FeasibilityCheck', feasibilityCheckSchema);
