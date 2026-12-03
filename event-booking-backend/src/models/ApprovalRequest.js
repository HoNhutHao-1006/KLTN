const mongoose = require('mongoose');

const ApprovalConversationItemSchema = new mongoose.Schema({
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  senderName: { type: String, required: true },
  senderRole: { type: String, default: 'STAFF' },
  content: { type: String, required: true },
  type: { type: String, enum: ['QUESTION', 'ANSWER', 'SYSTEM'], default: 'QUESTION' },
  createdAt: { type: Date, default: Date.now }
});

const ApprovalHistoryItemSchema = new mongoose.Schema({
  action: { 
    type: String, 
    enum: ['SUBMIT', 'RESUBMIT', 'CLARIFICATION_REQUESTED', 'CLARIFICATION_ANSWERED', 'APPROVED', 'REJECTED', 'DELEGATED', 'ESCALATED'], 
    required: true 
  },
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  actorName: { type: String, required: true },
  actorRole: { type: String, default: 'STAFF' },
  urgency: { type: String, enum: ['NORMAL', 'URGENT', 'CRITICAL'], default: 'NORMAL' },
  message: { type: String, default: '' },
  deadline: { type: Date },
  timestamp: { type: Date, default: Date.now }
});

const ApprovalRequestSchema = new mongoose.Schema({
  // Định danh & phân loại hồ sơ
  targetType: {
    type: String,
    enum: [
      'EVENT_PLAN',        // Kế hoạch sự kiện
      'QUOTATION',         // Báo giá cho khách
      'B2B_DISCOUNT',      // Chiết khấu đơn đoàn B2B
      'EVENT_BUDGET',      // Ngân sách sự kiện
      'SCHEDULE_CHANGE',   // Đổi ngày/lịch mở bán vé
      'PAYROLL_TABLE',     // Bảng thù lao nhân sự
      'SEASONAL_STAFF',    // Hồ sơ nhân sự thời vụ
      'COST_OVERRUN',      // Chi phí vượt dự toán
      'OTHER'              // Hồ sơ nghiệp vụ khác
    ],
    required: true
  },
  targetId: { type: String, required: true },
  targetTitle: { type: String, required: true },
  targetSummary: { type: String, default: '' },
  targetData: { type: mongoose.Schema.Types.Mixed, default: {} },

  // Thông tin người gửi
  requesterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  requesterName: { type: String, required: true },
  requesterRole: { type: String, default: 'ORGANIZER' },

  // Mức độ gấp & Thời hạn cần duyệt
  urgency: {
    type: String,
    enum: ['NORMAL', 'URGENT', 'CRITICAL'],
    default: 'NORMAL',
    required: true
  },
  deadline: { type: Date }, // Bắt buộc khi URGENT hoặc CRITICAL
  message: { type: String, default: '' },

  // Trạng thái phê duyệt
  status: {
    type: String,
    enum: ['PENDING', 'APPROVED', 'REJECTED', 'CLARIFICATION_REQUESTED'],
    default: 'PENDING',
    required: true
  },

  // Quyết định phê duyệt
  approverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approverName: { type: String },
  approvedAt: { type: Date },
  decisionNote: { type: String, default: '' },

  // Ủy quyền người duyệt thay thế
  delegateApproverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  delegateApproverName: { type: String },

  // Cảnh báo leo thang
  escalated: { type: Boolean, default: false },
  escalatedAt: { type: Date },
  escalationReason: { type: String, default: '' },

  // Trao đổi 2 chiều dạng chat & Nhật ký kiểm toán bất biến
  conversation: [ApprovalConversationItemSchema],
  history: [ApprovalHistoryItemSchema]
}, { timestamps: true });

// Index để tối ưu truy vấn hàng đợi duyệt
ApprovalRequestSchema.index({ status: 1, urgency: 1, deadline: 1 });
ApprovalRequestSchema.index({ targetType: 1, targetId: 1 });
ApprovalRequestSchema.index({ requesterId: 1 });

module.exports = mongoose.model('ApprovalRequest', ApprovalRequestSchema);
