const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  type: { 
    type: String, 
    enum: ['TECHNICAL', 'LOGISTICS', 'PERSONNEL', 'WEATHER', 'SECURITY', 'MEDICAL', 'VENDOR', 'PROGRAM', 'OTHER'], 
    required: true 
  },
  severity: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], default: 'MEDIUM' },
  title: { type: String, required: true },
  description: String,
  impact: String,
  location: String,
  solution: String,
  aiDiagnosis: String,
  estimatedCost: { type: Number, default: 0 },
  actualCost: { type: Number, default: 0 },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'], default: 'OPEN' },
  resolvedAt: Date,
  resolutionTime: Number,
  runsheetImpact: { type: Boolean, default: false },
  timeShiftMinutes: { type: Number, default: 0 }
}, { timestamps: true });

incidentSchema.index({ eventId: 1 });
incidentSchema.index({ status: 1 });
incidentSchema.index({ severity: 1 });

module.exports = mongoose.model('Incident', incidentSchema);
