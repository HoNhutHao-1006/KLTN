const mongoose = require('mongoose');

const eventSettlementSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, unique: true },
  salesModel: { type: String, enum: ['A', 'B', 'C', 'NONE'], default: 'NONE' },
  luminaRevenue: { type: Number, default: 0 },
  clientRevenue: { type: Number, default: 0 },
  contractRevenue: { type: Number, default: 0 },
  totalPaymentsReceived: { type: Number, default: 0 },
  totalVendorPayments: { type: Number, default: 0 },
  totalStaffCosts: { type: Number, default: 0 },
  otherExpenses: { type: Number, default: 0 },
  totalActualCost: { type: Number, default: 0 },
  grossProfit: { type: Number, default: 0 },
  taxAmount: { type: Number, default: 0 },
  netProfit: { type: Number, default: 0 },
  grossMargin: { type: Number, default: 0 },
  budgetVariance: { type: Number, default: 0 },
  savings: { type: Number, default: 0 },
  receivableRemaining: { type: Number, default: 0 },
  payableRemaining: { type: Number, default: 0 },
  // Đối soát doanh thu vé B2B — Sơ đồ 3
  grossTicketRevenue: { type: Number, default: 0 },       // Tổng doanh thu vé thô (Σ Order.totalAmount where Paid)
  platformCommission: { type: Number, default: 0 },       // Phí hoa hồng nền tảng Lumina = gross × commissionRate
  advancedCostsForPartner: { type: Number, default: 0 },  // Chi phí Lumina tạm ứng hộ đối tác
  netPayableToPartner: { type: Number, default: 0 },      // Số tiền ròng trả B2B = gross - commission - advanced ± refund
  commissionRate: { type: Number, default: 10 },           // Snapshot % hoa hồng tại thời điểm quyết toán
  refundDeductions: { type: Number, default: 0 },          // Tổng hoàn tiền đã trừ
  // Chi trả doanh thu vé ròng cho Đối tác (Mô hình B - S4)
  payoutConfirmed: { type: Boolean, default: false },
  payoutConfirmedAt: { type: Date },
  payoutRef: { type: String, default: '' },
  payoutConfirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  // Dispute tracking
  disputeStatus: { type: String, enum: ['NONE', 'PENDING', 'RESOLVED'], default: 'NONE' },
  disputeNote: { type: String, default: '' },
  disputeResolvedAt: Date,
  status: { type: String, enum: ['DRAFT', 'IN_REVIEW', 'PENDING_APPROVAL', 'APPROVED', 'FINALIZED', 'DISPUTED'], default: 'DRAFT' },
  preparedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt: Date,
  notes: String
}, { timestamps: true });

module.exports = mongoose.model('EventSettlement', eventSettlementSchema);
