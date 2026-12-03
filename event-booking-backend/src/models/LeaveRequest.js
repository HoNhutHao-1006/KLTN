const mongoose = require('mongoose');

const LeaveRequestAuditSchema = new mongoose.Schema({
  action: { type: String, required: true },
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  actorName: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  note: { type: String, default: '' }
});

const LeaveRequestSchema = new mongoose.Schema({
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  employeeName: { type: String, required: true },
  department: { type: String, default: 'Vận Hành Sự Kiện' },
  
  leaveType: { 
    type: String, 
    enum: [
      'ANNUAL',           // Nghỉ phép năm
      'PAID_PERSONAL',    // Việc riêng có lương (kết hôn, tang chế...)
      'UNPAID',           // Nghỉ không lương
      'SICK',             // Nghỉ ốm đau
      'MATERNITY',        // Thai sản
      'COMPENSATORY'      // Nghỉ bù
    ], 
    default: 'ANNUAL' 
  },
  
  startDate: { type: String, required: true }, // YYYY-MM-DD
  endDate: { type: String, required: true }, // YYYY-MM-DD
  totalDays: { type: Number, required: true, default: 1 },
  reason: { type: String, required: true },
  documents: [{ type: String }], // Giấy tờ kèm theo (giấy viện, giấy kết hôn...)
  
  // Nối lịch ca: Các ca làm việc bị trùng ngày xin nghỉ
  collidingShifts: [{
    shiftId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shift' },
    shiftName: { type: String },
    shiftDate: { type: String },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
    eventTitle: { type: String }
  }],
  
  // Trùng sự kiện lớn (Cảnh báo, không chặn)
  isMajorEventCollisionWarning: { type: Boolean, default: false },
  
  // Gợi ý người thay thế tự động khi duyệt mở ca trống
  suggestedReplacements: [{
    staffId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    staffName: { type: String },
    phone: { type: String },
    trustScore: { type: Number, default: 5.0 }
  }],

  status: { 
    type: String, 
    enum: ['PENDING_LEAD', 'PENDING_HR', 'APPROVED', 'REJECTED'], 
    default: 'PENDING_LEAD' 
  },
  
  leadApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  leadApprovedByName: { type: String },
  leadApprovedAt: { type: Date },

  hrApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  hrApprovedByName: { type: String },
  hrApprovedAt: { type: Date },
  
  rejectReason: { type: String, default: '' },
  vacatedShiftIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Shift' }], // Ca trống đã tự động mở ra khi duyệt

  auditTrail: [LeaveRequestAuditSchema]
}, { timestamps: true });

LeaveRequestSchema.index({ employeeId: 1, startDate: 1 });

module.exports = mongoose.model('LeaveRequest', LeaveRequestSchema);
