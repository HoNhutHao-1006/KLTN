const mongoose = require('mongoose');

/**
 * Tham số cấu hình mô hình bán vé (singleton key = 'GLOBAL').
 * Các con số (quỹ hoàn vé, tỷ lệ ứng trước...) do Quản lý và Kế toán chốt.
 * Mọi thay đổi được ghi vào SalesAuditLog (ai, lúc nào, cũ, mới, lý do).
 */
const salesModelConfigSchema = new mongoose.Schema({
  key: { type: String, default: 'GLOBAL', unique: true },

  // Mô hình C (Lumina tự bán) chỉ hiện khi bật cờ "Lumina tự sản xuất"
  luminaSelfProductionEnabled: { type: Boolean, default: false },

  // Quỹ hoàn vé / bảo đảm cho mô hình B: max(mức tối thiểu, tỷ lệ % x doanh thu vé dự kiến)
  refundReserveRate: { type: Number, default: 10, min: 0, max: 100 },
  refundReserveMinAmount: { type: Number, default: 0, min: 0 },

  // Ứng trước một phần cho khách trước ngày diễn (tỷ lệ % trên tiền vé ròng đang giữ)
  advancePayoutEnabled: { type: Boolean, default: true },
  advancePayoutMaxRate: { type: Number, default: 30, min: 0, max: 100 },

  // Chuyển tiền cuối cho khách: sau ngày diễn N ngày
  finalPayoutDaysAfterEvent: { type: Number, default: 1, min: 0 },

  // Hoa hồng mặc định đề xuất (hợp đồng đại lý có thể ghi khác)
  defaultCommissionRate: { type: Number, default: 10, min: 0, max: 100 },

  // Kỳ đối soát mặc định (ngày)
  reconciliationPeriodDays: { type: Number, default: 7, min: 1 },

  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedByName: String
}, { timestamps: true });

module.exports = mongoose.models.SalesModelConfig || mongoose.model('SalesModelConfig', salesModelConfigSchema);

