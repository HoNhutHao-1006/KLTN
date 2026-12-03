const mongoose = require('mongoose');

const kpiSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  name: { type: String, required: true },
  unit: { type: String, required: true },
  targetValue: { type: Number, required: true },
  actualValue: { type: Number, default: 0 },
  measurementMethod: { type: String, default: '' },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  ownerName: { type: String, default: '' },
  status: {
    type: String,
    enum: ['NOT_MET', 'IN_PROGRESS', 'ACHIEVED', 'EXCEEDED'],
    default: 'IN_PROGRESS'
  },
  notes: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Kpi', kpiSchema);
