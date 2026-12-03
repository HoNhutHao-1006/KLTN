const mongoose = require('mongoose');

// ═══ ATTENDANCE LOG — Nhật ký điểm danh gương mặt kèm định vị GPS ═══
const attendanceLogSchema = new mongoose.Schema({
  staffId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  staffName: { type: String, required: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  eventTitle: { type: String },
  assignmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'StaffAssignment' },
  
  // Loại điểm danh: CHECK_IN (Vào ca) | CHECK_OUT (Tan ca)
  type: { 
    type: String, 
    enum: ['CHECK_IN', 'CHECK_OUT'], 
    required: true 
  },
  
  timestamp: { type: Date, default: Date.now },
  
  // Tọa độ GPS từ thiết bị lúc điểm danh
  latitude: { type: Number },
  longitude: { type: Number },
  
  // Địa chỉ dạng chữ (Reverse geocode)
  address: { type: String, default: 'Không có dữ liệu vị trí' },
  hasLocation: { type: Boolean, default: false },
  
  // Cảnh báo vị trí bất thường nếu cách xa sự kiện > 500m
  isAbnormalLocation: { type: Boolean, default: false },
  distanceFromVenue: { type: Number, default: 0 }, // Mét
  
  // Nhận diện khuôn mặt
  photoUrl: { type: String },
  matched: { type: Boolean, default: true },
  confidence: { type: Number, default: 98.5 }, // %
  matchDistance: { type: Number, default: 0.2 },
  
  // ── KIỂM TRA NGƯỜI THẬT (LIVENESS) & XÁC NHẬN TAY DỰ PHÒNG (NT) ──
  livenessPassed: { type: Boolean, default: true },
  checkinMethod: { 
    type: String, 
    enum: ['FACE_ID', 'MANUAL_OVERRIDE', 'QR'], 
    default: 'FACE_ID' 
  },
  isManualOverride: { type: Boolean, default: false },
  manualVerifiedBy: { type: String, default: '' },
  manualReason: { type: String, default: '' },
  flags: [{ type: String }],
  
  notes: { type: String, default: '' }
}, { timestamps: true });

attendanceLogSchema.index({ staffId: 1, timestamp: -1 });
attendanceLogSchema.index({ eventId: 1, timestamp: -1 });
attendanceLogSchema.index({ isAbnormalLocation: 1 });
attendanceLogSchema.index({ type: 1 });

module.exports = mongoose.model('AttendanceLog', attendanceLogSchema);
