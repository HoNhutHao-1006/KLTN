const mongoose = require('mongoose');

const ShiftDemandSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  eventTitle: { type: String, required: true },
  position: { 
    type: String, 
    enum: ['CHECK_IN', 'STAGE', 'LOGISTICS', 'SECURITY', 'F_AND_B', 'USHER', 'TECHNICAL', 'MC', 'RUNNER', 'OTHER'], 
    required: true 
  },
  headcountRequired: { type: Number, required: true, default: 5 },
  headcountScheduled: { type: Number, default: 0 },
  date: { type: String, required: true }, // YYYY-MM-DD
  startTime: { type: String, required: true }, // HH:mm
  endTime: { type: String, required: true }, // HH:mm
  zone: { type: String, default: 'Khu vực chính' },
  requiredCertifications: [{ type: String }], // 'ATLD', 'PCCC', 'FIRST_AID', 'SECURITY_LICENSE'
  status: { 
    type: String, 
    enum: ['OPEN', 'PARTIALLY_FILLED', 'FULFILLED'], 
    default: 'OPEN' 
  },
  createdFromRundownItemId: { type: String }
}, { timestamps: true });

ShiftDemandSchema.index({ eventId: 1, date: 1 });

module.exports = mongoose.model('ShiftDemand', ShiftDemandSchema);
