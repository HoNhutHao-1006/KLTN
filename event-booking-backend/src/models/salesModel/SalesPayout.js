const mongoose = require('mongoose');

/**
 * Lệnh chuyển tiền vé cho khách (mô hình B).
 *  FINAL   : mặc định sau ngày diễn.
 *  ADVANCE : ứng trước một phần trước ngày diễn — tỷ lệ cấu hình, cần quản lý duyệt, có đảm bảo.
 */
const salesPayoutSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  type: { type: String, enum: ['ADVANCE', 'FINAL'], required: true },
  amount: { type: Number, required: true, min: 1 },
  reason: { type: String, required: true },
  guarantee: {
    type: { type: String, default: '' },   // BANK_GUARANTEE, DEPOSIT, ASSET_PLEDGE, CORPORATE_GUARANTEE, OTHER
    description: { type: String, default: '' },
    value: { type: Number, default: 0 },
    fileUrl: { type: String, default: '' },
    fileName: { type: String, default: '' }
  },
  status: { type: String, enum: ['PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'PAID', 'CANCELLED'], default: 'PENDING_APPROVAL' },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  requestedByName: String,
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedByName: String,
  approvedAt: Date,
  decisionNote: { type: String, default: '' },
  paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  paidByName: String,
  paidAt: Date,
  bankReference: { type: String, default: '' },
  ledgerEntryId: { type: mongoose.Schema.Types.ObjectId, ref: 'SalesLedgerEntry' }
}, { timestamps: true });

module.exports = mongoose.models.SalesPayout || mongoose.model('SalesPayout', salesPayoutSchema);

