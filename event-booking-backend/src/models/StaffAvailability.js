const mongoose = require('mongoose');

const StaffAvailabilitySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  staffName: { type: String, required: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  isBusy: { type: Boolean, default: false }, // Báo bận nguyên ngày
  busyReason: { type: String, default: '' },
  availableSlots: [{
    startTime: { type: String, default: '08:00' }, // HH:mm
    endTime: { type: String, default: '18:00' }
  }],
  preferredRoles: [{ type: String }],
  preferredZones: [{ type: String }],
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

StaffAvailabilitySchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('StaffAvailability', StaffAvailabilitySchema);
