const mongoose = require('mongoose');

const ExceptionAuditLogSchema = new mongoose.Schema({
  action: { type: String, required: true }, // 'REQUESTED', 'APPROVED', 'REJECTED'
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  actorName: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  note: { type: String, default: '' }
});

const ExceptionApprovalSchema = new mongoose.Schema({
  shiftId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shift', required: true },
  shiftName: { type: String, default: '' },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  eventTitle: { type: String, default: '' },
  shiftDate: { type: String, default: '' },
  
  staffId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  staffName: { type: String, required: true },
  staffAge: { type: Number },
  
  // Phân loại ngoại lệ
  exceptionType: { 
    type: String, 
    enum: [
      'AGE_15_17_NIGHT_SHIFT',         // Lao động 15-17 làm ca đêm
      'AGE_15_17_OVERTIME',            // Lao động 15-17 làm thêm giờ
      'RESTRICTED_GROUP_SPECIAL_NEED', // Nhóm mang thai / nuôi con nhỏ
      'OVERTIME_CAP_EXCEEDED',         // Vượt trần làm thêm tháng
      'REST_HOURS_EXCEPTION'           // Nghỉ giữa 2 ca dưới 12h
    ], 
    required: true 
  },
  
  urgency: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], default: 'HIGH' },
  reason: { type: String, required: true }, // Bắt buộc lý do
  hasOvertimeConsent: { type: Boolean, default: false }, // Đã có sự đồng ý của người làm
  overtimeConsentTime: { type: Date },

  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  requestedByName: { type: String, default: 'Điều phối viên vận hành' },
  
  status: { 
    type: String, 
    enum: ['PENDING_HR', 'APPROVED', 'REJECTED'], 
    default: 'PENDING_HR' 
  },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedByName: { type: String },
  approvedAt: { type: Date },
  rejectionReason: { type: String, default: '' },

  auditTrail: [ExceptionAuditLogSchema]
}, { timestamps: true });

ExceptionApprovalSchema.index({ status: 1, exceptionType: 1 });

module.exports = mongoose.model('ExceptionApproval', ExceptionApprovalSchema);
