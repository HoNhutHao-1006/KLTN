const mongoose = require('mongoose');

/**
 * Bảng đối soát theo kỳ cho mô hình B.
 * Số liệu: vé bán, hoàn, hoa hồng, đã chuyển, còn giữ.
 * Quy trình: DRAFT -> APPROVED (người duyệt khác người lập) -> SENT_TO_CUSTOMER.
 * Sau khi duyệt, số liệu bị đóng băng (service chặn sửa).
 */
const salesReconciliationSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  periodNo: { type: Number, required: true },
  periodStart: { type: Date, required: true },
  periodEnd: { type: Date, required: true },

  // Phát sinh trong kỳ
  ticketsSoldCount: { type: Number, default: 0 },
  ticketsSoldAmount: { type: Number, default: 0 },
  refundCount: { type: Number, default: 0 },
  refundAmount: { type: Number, default: 0 },
  commissionAmount: { type: Number, default: 0 },
  commissionToBook: { type: Number, default: 0 }, // chênh lệch hoa hồng sẽ ghi sổ khi duyệt (âm = đảo hoa hồng)
  transferredAmount: { type: Number, default: 0 },

  // Lũy kế đến cuối kỳ
  cumulativeSales: { type: Number, default: 0 },
  cumulativeRefunds: { type: Number, default: 0 },
  cumulativeCommission: { type: Number, default: 0 },
  cumulativeTransferred: { type: Number, default: 0 },
  heldBalance: { type: Number, default: 0 },
  reserveBalance: { type: Number, default: 0 },
  receivableBalance: { type: Number, default: 0 },
  commissionRate: { type: Number, default: 0 },

  status: { type: String, enum: ['DRAFT', 'APPROVED', 'SENT_TO_CUSTOMER', 'VOIDED'], default: 'DRAFT' },
  preparedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  preparedByName: String,
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedByName: String,
  approvedAt: Date,
  approvalNote: { type: String, default: '' },
  sentAt: Date,
  sentByName: String,
  customerAcknowledgedAt: Date,
  notes: { type: String, default: '' }
}, { timestamps: true });

salesReconciliationSchema.index({ eventId: 1, periodNo: 1 }, { unique: true });

module.exports = mongoose.models.SalesReconciliation || mongoose.model('SalesReconciliation', salesReconciliationSchema);
