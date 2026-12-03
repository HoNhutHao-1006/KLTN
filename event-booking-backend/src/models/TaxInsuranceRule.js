const mongoose = require('mongoose');

const RuleChangeHistorySchema = new mongoose.Schema({
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  changerName: { type: String, required: true },
  changedAt: { type: Date, default: Date.now },
  oldTaxThreshold: { type: Number },
  newTaxThreshold: { type: Number },
  oldTaxRate: { type: Number },
  newTaxRate: { type: Number },
  oldInsuranceAllowance: { type: Number },
  newInsuranceAllowance: { type: Number },
  reason: { type: String, required: true }
});

const TaxInsuranceRuleSchema = new mongoose.Schema({
  ruleCode: { type: String, default: 'VN_LABOR_DEFAULT', unique: true },
  
  // 1. Ngưỡng khấu trừ thuế TNCN theo lần chi trả (Theo TT 111/2013/TT-BTC, mặc định 2.000.000đ nhưng cấu hình động)
  taxThresholdPerPayment: { type: Number, default: 2000000, required: true },
  
  // 2. Tỷ lệ khấu trừ thuế TNCN (Mặc định 10% đối với cá nhân vãng lai không ký HĐLĐ hoặc HĐ < 3 tháng)
  taxRatePercent: { type: Number, default: 10, required: true },
  
  // 3. Khoản trả thêm cùng kỳ lương thay cho đóng BHXH/BHYT/BHTN đối với HĐ dưới 1 tháng (Theo Điều 168 BLLĐ 2019, mặc định 21.5%)
  insuranceAllowancePercent: { type: Number, default: 21.5, required: true },

  // Người cập nhật gần nhất
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updaterName: { type: String, default: 'Phòng Tài Chính' },

  // Lịch sử điều chỉnh quy tắc
  history: [RuleChangeHistorySchema]
}, { timestamps: true });

module.exports = mongoose.model('TaxInsuranceRule', TaxInsuranceRuleSchema);
