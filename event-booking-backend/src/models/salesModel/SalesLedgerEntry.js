const mongoose = require('mongoose');
const appendOnly = require('./appendOnly');

/**
 * Sổ dòng tiền bán vé (mô hình B/C). CHỈ THÊM, KHÔNG SỬA.
 * Mỗi dòng có mã băm nối chuỗi (prevHash -> hash) để phát hiện chỉnh sửa trái phép.
 *
 * Ảnh hưởng tới "tiền vé đang giữ cho khách" (held):
 *   + TICKET_SALE, COMMISSION_REVERSAL, RESERVE_APPLIED, CUSTOMER_RECEIVABLE
 *   - TICKET_REFUND, COMMISSION, PAYOUT_ADVANCE, PAYOUT_FINAL
 * Quỹ hoàn vé (reserve): + RESERVE_DEPOSIT ; - RESERVE_APPLIED, RESERVE_RELEASE
 * Công nợ phải thu từ khách: + CUSTOMER_RECEIVABLE ; - RECEIVABLE_SETTLED
 */
const ENTRY_TYPES = [
  'TICKET_SALE',
  'TICKET_REFUND',
  'COMMISSION',
  'COMMISSION_REVERSAL',
  'PAYOUT_ADVANCE',
  'PAYOUT_FINAL',
  'RESERVE_DEPOSIT',
  'RESERVE_APPLIED',
  'RESERVE_RELEASE',
  'CUSTOMER_RECEIVABLE',
  'RECEIVABLE_SETTLED'
];

const salesLedgerEntrySchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  seq: { type: Number, required: true },
  entryType: { type: String, enum: ENTRY_TYPES, required: true },
  amount: { type: Number, required: true, min: 0 },
  quantity: { type: Number, default: 0 },
  account: { type: String, enum: ['ESCROW', 'LUMINA'], default: 'ESCROW' },
  sourceType: { type: String, default: '' },  // ORDER, PAYOUT, RECONCILIATION, CANCELLATION, MANUAL
  sourceId: { type: String, default: '' },
  idempotencyKey: { type: String },
  description: { type: String, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdByName: { type: String, default: 'SYSTEM' },
  recordedAt: { type: Date, required: true },
  prevHash: { type: String, default: '' },
  hash: { type: String, required: true }
}, { timestamps: { createdAt: true, updatedAt: false } });

salesLedgerEntrySchema.index({ eventId: 1, seq: 1 }, { unique: true });
salesLedgerEntrySchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

salesLedgerEntrySchema.plugin(appendOnly, { label: 'Sổ dòng tiền bán vé' });

module.exports = mongoose.models.SalesLedgerEntry || mongoose.model('SalesLedgerEntry', salesLedgerEntrySchema);
module.exports.ENTRY_TYPES = ENTRY_TYPES;
