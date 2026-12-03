const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema({
  taskCode: { type: String, index: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  assigneeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assigneeRole: {
    type: String,
    default: 'OPERATION'
  },
  approverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  creatorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { 
    type: String, 
    enum: ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE', 'BLOCKED', 'OVERDUE', 'CANCELLED'], 
    default: 'TODO' 
  },
  priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'], default: 'MEDIUM' },
  dDayOffset: { type: Number, default: 0 }, // e.g. -60, -30, 0, +7
  durationDays: { type: Number, default: 3 },
  dueDate: { type: Date },
  startDate: { type: Date },
  dependentOnCodes: [{ type: String }], // Task codes this task depends on
  dependency: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Task' }],
  phase: { 
    type: String, 
    enum: ['PLANNING', 'PREPARATION', 'SETUP', 'EXECUTION', 'TEARDOWN', 'POST_EVENT'],
    default: 'PLANNING'
  },
  category: { type: String, default: 'Chung' },
  completionPercent: { type: Number, default: 0, min: 0, max: 100 },
  checklist: [{
    title: { type: String, required: true },
    isDone: { type: Boolean, default: false }
  }],
  attachments: [{
    name: String,
    url: String,
    uploadedAt: { type: Date, default: Date.now }
  }],
  comments: [{
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    userName: String,
    text: String,
    createdAt: { type: Date, default: Date.now }
  }],
  actualStartDate: Date,
  actualEndDate: Date,
  blockedReason: String,

  // ═══ QUY TRÌNH PHÂN CÔNG & BÁO CÁO HOÀN THÀNH (LUMINA EMS) ═══
  // Trạng thái phân công: Nháp -> Chờ phản hồi -> Đã nhận / Từ chối / Quá hạn
  assignmentStatus: {
    type: String,
    enum: ['nhap', 'cho_phan_hoi', 'da_nhan', 'tu_choi', 'qua_han'],
    default: 'nhap',
    index: true
  },
  hanTraLoi: Date,
  lyDoTuChoi: String,

  // Trạng thái công việc: Chưa bắt đầu -> Đang làm -> Chờ xác nhận -> Hoàn thành / Cần làm lại
  taskStatus: {
    type: String,
    enum: ['chua_bat_dau', 'dang_lam', 'cho_xac_nhan', 'hoan_thanh', 'can_lam_lai'],
    default: 'chua_bat_dau',
    index: true
  },

  // Báo cáo hoàn thành (Bắt buộc phải có để chuyển sang Hoàn thành)
  baoCaoHoanThanh: {
    noiDung: { type: String, default: '' },
    ketQua: { type: String, default: '' },
    ghiChuSuCo: { type: String, default: '' },
    tepDinhKem: [{ type: String }],
    nguoiNop: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    gioNop: Date,
    soLuongSoatVe: { type: Number, default: 0 }
  },

  // Xác nhận hoàn thành (Người xác nhận phải khác người thực hiện)
  xacNhanBaoCao: {
    nguoiXacNhan: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    gioXacNhan: Date,
    nhanXet: { type: String, default: '' },
    danhGia: Number
  },

  lyDoTraLai: String,
  gioTraLai: Date,

  // Thông tin liên kết Kế hoạch mục tiêu (WBS)
  objectiveId: String,
  objectiveTitle: String,
  headcount: { type: Number, default: 1 },
  teamName: String,
  picName: String
}, { timestamps: true });

TaskSchema.index({ eventId: 1, dueDate: 1 });
TaskSchema.index({ assigneeId: 1, status: 1 });

module.exports = mongoose.model('Task', TaskSchema);
