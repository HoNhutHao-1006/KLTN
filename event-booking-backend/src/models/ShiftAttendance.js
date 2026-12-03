const mongoose = require('mongoose');

// Nhật ký điều chỉnh điểm danh (Không sửa/xóa trực tiếp bản ghi cũ)
const AttendanceAdjustmentSchema = new mongoose.Schema({
  adjustedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  adjusterName: { type: String, required: true },
  adjustedAt: { type: Date, default: Date.now },
  oldCheckIn: { type: Date },
  newCheckIn: { type: Date },
  oldCheckOut: { type: Date },
  newCheckOut: { type: Date },
  oldActualHours: { type: Number },
  newActualHours: { type: Number },
  reason: { type: String, required: true },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approverName: { type: String }
});

const ShiftAttendanceSchema = new mongoose.Schema({
  shiftId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shift', required: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  eventTitle: { type: String, default: '' },
  shiftName: { type: String, default: '' },
  
  staffId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  staffName: { type: String, required: true },
  staffPhone: { type: String, default: '' },
  personalQrCode: { type: String, required: true }, // Mã QR định danh cá nhân duy nhất

  // ── ĐIỂM DANH VÀO (CHECK-IN) ──
  checkInTime: { type: Date },
  checkInMethod: { 
    type: String, 
    enum: ['QR_SCAN', 'MANUAL_TICK', 'FACE_RECOGNITION', 'NONE'], 
    default: 'NONE' 
  },
  facePhoto: { type: String, default: '' }, // Ảnh chụp lúc điểm danh
  faceMatch: { type: Boolean, default: false }, // Kết quả nhận diện: true = khớp, false = không khớp
  checkInVerifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  checkInVerifierName: { type: String },
  checkInManualReason: { type: String, default: '' }, // Bắt buộc nếu là MANUAL_TICK hoặc faceMatch = false
  lateMinutes: { type: Number, default: 0 }, // Số phút trễ so với giờ bắt đầu ca

  // ── ĐIỂM DANH RA (CHECK-OUT) ──
  checkOutTime: { type: Date },
  checkOutMethod: { 
    type: String, 
    enum: ['QR_SCAN', 'MANUAL_TICK', 'FACE_RECOGNITION', 'NONE'], 
    default: 'NONE' 
  },
  checkOutVerifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  checkOutVerifierName: { type: String },
  checkOutManualReason: { type: String, default: '' },
  earlyLeaveMinutes: { type: Number, default: 0 }, // Số phút về sớm

  // ── GIỜ CÔNG & THÙ LAO ──
  scheduledHours: { type: Number, default: 0 },
  actualWorkHours: { type: Number, default: 0 },
  hourlyRate: { type: Number, default: 35000 },
  grossPay: { type: Number, default: 0 },
  taxDeduction: { type: Number, default: 0 },
  insuranceAllowance: { type: Number, default: 0 },
  netPay: { type: Number, default: 0 },

  // ── TRẠNG THÁI & DUYỆT CÔNG ──
  status: { 
    type: String, 
    enum: ['NOT_ARRIVED', 'CHECKED_IN', 'CHECKED_OUT', 'APPROVED', 'REJECTED', 'ADJUSTED'], 
    default: 'NOT_ARRIVED' 
  },
  shiftLeaderApproval: {
    isApproved: { type: Boolean, default: false },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approverName: { type: String },
    approvedAt: { type: Date },
    finalHours: { type: Number },
    notes: { type: String, default: '' }
  },

  // ── ĐÁNH GIÁ CHẤM ĐIỂM SAU CA (CỦA TRƯỞNG CA) ──
  rating: {
    score: { type: Number, min: 1, max: 10 }, // Điểm tổng hợp 1-10
    punctuality: { type: Number, min: 1, max: 5 }, // Chuyên cần
    attitude: { type: Number, min: 1, max: 5 }, // Thái độ
    performance: { type: Number, min: 1, max: 5 }, // Hiệu quả
    feedback: { type: String, default: '' },
    ratedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    raterName: { type: String },
    ratedAt: { type: Date }
  },

  // ── NHẬT KÝ ĐIỀU CHỈNH CÔNG (AUDIT TRAIL) ──
  adjustments: [AttendanceAdjustmentSchema]
}, { timestamps: true });

ShiftAttendanceSchema.index({ shiftId: 1, staffId: 1 }, { unique: true });
ShiftAttendanceSchema.index({ eventId: 1 });
ShiftAttendanceSchema.index({ staffId: 1, checkInTime: -1 });
ShiftAttendanceSchema.index({ personalQrCode: 1 });

module.exports = mongoose.model('ShiftAttendance', ShiftAttendanceSchema);
