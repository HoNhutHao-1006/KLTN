const mongoose = require('mongoose');

const staffAssignmentSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  employeeName: String,
  role: { 
    type: String, 
    enum: ['CHECK_IN', 'BUFFET', 'STAGE_MANAGER', 'RUNNER', 'PHOTOGRAPHER', 'SECURITY', 'MC', 'TECHNICAL', 'COORDINATOR', 'OTHER'], 
    required: true 
  },
  shiftName: { type: String, default: 'Ca tiêu chuẩn' },
  zone: { type: String, default: 'Khu vực chính' },
  contactPhone: { type: String, default: '' },
  uniform: { type: String, default: 'Áo thun sự kiện + Thẻ đeo' },
  briefingDone: { type: Boolean, default: false },
  shiftStart: Date,
  shiftEnd: Date,
  checkInTime: Date,
  checkOutTime: Date,
  facePhoto: { type: String, default: '' },
  faceMatch: { type: Boolean, default: false },
  manualReason: { type: String, default: '' },
  actualHours: { type: Number, default: 0 },
  hourlyRate: { type: Number, default: 0 },
  totalPay: { type: Number, default: 0 },
  status: { 
    type: String, 
    enum: ['PENDING', 'ACCEPTED', 'DECLINED', 'CHECKED_IN', 'CHECKED_OUT', 'COMPLETED', 'NO_SHOW'], 
    default: 'PENDING' 
  },
  notes: String
}, { timestamps: true });

staffAssignmentSchema.index({ eventId: 1 });
staffAssignmentSchema.index({ employeeId: 1 });
staffAssignmentSchema.index({ status: 1 });

module.exports = mongoose.model('StaffAssignment', staffAssignmentSchema);
