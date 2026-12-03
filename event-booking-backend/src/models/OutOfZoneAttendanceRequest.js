const mongoose = require('mongoose');

const outOfZoneAttendanceRequestSchema = new mongoose.Schema({
  staffId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  staffName: { type: String, required: true },
  caLamId: { type: mongoose.Schema.Types.ObjectId, ref: 'CaLam', required: true, index: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  eventTitle: { type: String, default: 'Sự kiện' },
  type: { 
    type: String, 
    enum: ['CHECK_IN', 'CHECK_OUT'], 
    required: true 
  },
  requestedAt: { type: Date, default: Date.now },
  
  // Tọa độ và khoảng cách gốc được tính toán từ BACKEND (không tin client)
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  distanceMeters: { type: Number, required: true },
  allowedRadiusMeters: { type: Number, default: 500 },
  accuracyMeters: { type: Number },
  isMockSuspected: { type: Boolean, default: false },

  // Lý do công tác ngoài khu vực do nhân viên giải trình
  reason: { type: String, required: true },
  supervisorName: { type: String, default: 'Trưởng ca kiểm soát hiện trường' },

  // Trạng thái phê duyệt: PENDING_APPROVAL | APPROVED | REJECTED
  status: {
    type: String,
    enum: ['PENDING_APPROVAL', 'APPROVED', 'REJECTED'],
    default: 'PENDING_APPROVAL',
    index: true
  },
  statusText: { type: String, default: 'Ngoài khu vực – chờ duyệt' },

  // Thông tin người phê duyệt
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedByName: { type: String },
  reviewedAt: { type: Date },
  reviewNote: { type: String },
  
  // Bản ghi chấm công sinh ra sau khi duyệt
  attendanceRecordId: { type: mongoose.Schema.Types.ObjectId, ref: 'DiemDanhKhuonMat' }
}, { timestamps: true });

outOfZoneAttendanceRequestSchema.index({ staffId: 1, requestedAt: -1 });
outOfZoneAttendanceRequestSchema.index({ caLamId: 1, status: 1 });

module.exports = mongoose.model('OutOfZoneAttendanceRequest', outOfZoneAttendanceRequestSchema);
