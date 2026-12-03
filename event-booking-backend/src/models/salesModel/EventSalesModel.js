const mongoose = require('mongoose');

/**
 * Mô hình bán vé của MỘT sự kiện.
 *  A = Khách tự bán (khách giữ tiền, Lumina thu phí hệ thống & dịch vụ)
 *  B = Lumina bán hộ (thu hộ vào tài khoản riêng, hưởng hoa hồng)
 *  C = Lumina tự bán (chỉ khi bật cờ "Lumina tự sản xuất")
 * Mỗi sự kiện chọn MỘT mô hình, khóa sau khi hợp đồng đã ký.
 */
const B_CONDITION_KEYS = [
  'AGENCY_CONTRACT',   // Hợp đồng đại lý / ủy quyền bán vé đã ký
  'REFUND_RESERVE',    // Quỹ hoàn vé / bảo đảm đã ghi nhận
  'ESCROW_ACCOUNT',    // Tài khoản thu hộ riêng đã gắn
  'INVOICE_METHOD',    // Tài chính xác nhận cách xuất hóa đơn
  'SELLER_PROFILE',    // Hồ sơ người bán đầy đủ
  'PERMIT_HOLDER'      // Đã thống nhất người đứng tên xin giấy phép biểu diễn
];

const conditionSchema = new mongoose.Schema({
  key: { type: String, enum: B_CONDITION_KEYS, required: true },
  status: { type: String, enum: ['MISSING', 'SUBMITTED', 'VERIFIED', 'REJECTED'], default: 'MISSING' },
  fileUrl: { type: String, default: '' },
  fileName: { type: String, default: '' },
  note: { type: String, default: '' },
  data: { type: mongoose.Schema.Types.Mixed, default: {} },
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  submittedByName: String,
  submittedAt: Date,
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedByName: String,
  verifiedAt: Date,
  rejectReason: { type: String, default: '' }
}, { _id: false });

const approvalSchema = new mongoose.Schema({
  approved: { type: Boolean, default: false },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userName: String,
  userRole: String,
  reason: { type: String, default: '' },
  at: Date
}, { _id: false });

const eventSalesModelSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, unique: true },

  model: { type: String, enum: ['A', 'B', 'C', null], default: null },
  selectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  selectedByName: String,
  selectedAt: Date,

  // Khóa sau khi hợp đồng đã ký
  locked: { type: Boolean, default: false },
  lockedAt: Date,
  lockedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  lockedByName: String,
  lockReason: { type: String, default: '' },

  // Yêu cầu đổi mô hình khi đã khóa (cần lý do + người duyệt)
  pendingChange: {
    toModel: { type: String, enum: ['A', 'B', 'C', null], default: null },
    reason: String,
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    requestedByName: String,
    requestedAt: Date
  },

  // Người bán (khách) – snapshot khi chọn mô hình để in hóa đơn / đối soát
  sellerUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  sellerSnapshot: { type: mongoose.Schema.Types.Mixed, default: null },

  // Hồ sơ điều kiện của mô hình B
  conditions: { type: [conditionSchema], default: () => B_CONDITION_KEYS.map((key) => ({ key })) },
  managerApproval: { type: approvalSchema, default: () => ({}) },
  financeApproval: { type: approvalSchema, default: () => ({}) },

  // Thông số vận hành B (lấy từ hợp đồng đại lý)
  commissionRate: { type: Number, default: null },
  reconciliationPeriodDays: { type: Number, default: null },
  escrowAccount: {
    bankName: { type: String, default: '' },
    accountNumber: { type: String, default: '' },
    accountName: { type: String, default: '' }
  },

  // Hủy show
  cancellation: {
    cancelled: { type: Boolean, default: false },
    reason: String,
    at: Date,
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    byName: String,
    refundedAmount: { type: Number, default: 0 },
    reserveApplied: { type: Number, default: 0 },
    receivableFromCustomer: { type: Number, default: 0 }
  }
}, { timestamps: true });

eventSalesModelSchema.statics.B_CONDITION_KEYS = B_CONDITION_KEYS;

module.exports = mongoose.models.EventSalesModel || mongoose.model('EventSalesModel', eventSalesModelSchema);
module.exports.B_CONDITION_KEYS = B_CONDITION_KEYS;

