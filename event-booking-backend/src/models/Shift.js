const mongoose = require('mongoose');

const ShiftAssignedStaffSchema = new mongoose.Schema({
  staffId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  staffName: { type: String, required: true },
  staffPhone: { type: String, default: '' },
  assignedRole: { 
    type: String, 
    enum: ['CHECK_IN', 'STAGE', 'LOGISTICS', 'SECURITY', 'F_AND_B', 'USHER', 'TECHNICAL', 'MC', 'RUNNER', 'OTHER'], 
    default: 'USHER' 
  },
  isStandby: { type: Boolean, default: false }, // Nhân sự dự bị / chính thức
  status: { 
    type: String, 
    enum: ['ASSIGNED', 'CONFIRMED', 'DECLINED', 'REPLACED'], 
    default: 'ASSIGNED' 
  },
  confirmedAt: { type: Date }
});

const ShiftSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  eventTitle: { type: String, required: true },
  shiftName: { type: String, required: true }, // Tên ca: "Ca sáng đón khách", "Ca tối kỹ thuật"
  position: { 
    type: String, 
    enum: ['CHECK_IN', 'STAGE', 'LOGISTICS', 'SECURITY', 'F_AND_B', 'USHER', 'TECHNICAL', 'MC', 'RUNNER', 'OTHER'], 
    default: 'USHER' 
  },
  zone: { type: String, default: 'Sảnh chính' },
  shiftDate: { type: String, required: true }, // YYYY-MM-DD
  startTime: { type: Date, required: true },
  endTime: { type: Date, required: true },
  
  // Trưởng ca phụ trách
  leaderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  leaderName: { type: String, default: 'Chưa chỉ định' },
  leaderPhone: { type: String, default: '' }, // Để nhân sự thời vụ liên hệ

  // Định mức & Dự phòng
  requiredHeadcount: { type: Number, required: true, default: 5 }, // Số người cần
  standbyRatio: { type: Number, default: 0.2 }, // Tỷ lệ dự phòng cấu hình được (vd 20%)
  standbyHeadcount: { type: Number, default: 1 }, // Số người dự bị
  hourlyRate: { type: Number, default: 35000 }, // Mức thù lao VNĐ/giờ

  // Danh sách nhân sự được gán
  assignedStaff: [ShiftAssignedStaffSchema],

  // Trạng thái ca
  status: { 
    type: String, 
    enum: ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'], 
    default: 'SCHEDULED' 
  },
  isClosed: { type: Boolean, default: false },
  closedAt: { type: Date },
  notes: { type: String, default: '' }
}, { timestamps: true });

ShiftSchema.index({ eventId: 1, shiftDate: 1 });
ShiftSchema.index({ 'assignedStaff.staffId': 1 });
ShiftSchema.index({ leaderId: 1 });

module.exports = mongoose.model('Shift', ShiftSchema);
