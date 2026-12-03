const mongoose = require('mongoose');
const appendOnly = require('./appendOnly');

/**
 * Nhật ký thay đổi mô hình bán vé. CHỈ THÊM, KHÔNG SỬA.
 * Ghi: ai, lúc nào, giá trị cũ, giá trị mới, lý do.
 */
const salesAuditLogSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', index: true },
  entityType: { type: String, required: true }, // SALES_MODEL, CONDITION, APPROVAL, CONFIG, RECONCILIATION, PAYOUT, LEDGER, SELLER_PROFILE, CANCELLATION
  entityId: { type: String, default: '' },
  action: { type: String, required: true },
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  actorName: { type: String, default: 'SYSTEM' },
  actorRole: { type: String, default: 'SYSTEM' },
  oldValue: { type: mongoose.Schema.Types.Mixed, default: null },
  newValue: { type: mongoose.Schema.Types.Mixed, default: null },
  reason: { type: String, default: '' }
}, { timestamps: { createdAt: true, updatedAt: false } });

salesAuditLogSchema.plugin(appendOnly, { label: 'Nhật ký thay đổi' });

module.exports = mongoose.models.SalesAuditLog || mongoose.model('SalesAuditLog', salesAuditLogSchema);

