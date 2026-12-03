const mongoose = require('mongoose');

const riskSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  title: { type: String, required: true },
  probability: { type: Number, default: 3, min: 1, max: 5 }, // 1 to 5
  impact: { type: Number, default: 3, min: 1, max: 5 }, // 1 to 5
  riskScore: { type: Number, default: 9 }, // probability * impact (1 - 25)
  warningSigns: { type: String, default: '' },
  planB: { type: String, required: true }, // Phương án B bắt buộc
  triggerThreshold: { type: String, default: '' },
  decisionMakerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  decisionMakerRole: { type: String, default: 'PROJECT_LEAD' },
  status: {
    type: String,
    enum: ['IDENTIFIED', 'MONITORED', 'TRIGGERED', 'RESOLVED', 'CLOSED'],
    default: 'IDENTIFIED'
  },
  notes: { type: String, default: '' }
}, { timestamps: true });

riskSchema.pre('save', function() {
  if (this.probability && this.impact) {
    this.riskScore = this.probability * this.impact;
  }
});

module.exports = mongoose.model('Risk', riskSchema);
