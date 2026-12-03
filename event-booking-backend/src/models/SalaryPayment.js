const mongoose = require('mongoose');

const salaryPaymentSchema = new mongoose.Schema({
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
  period: { type: String, required: true }, // "2026-09", "2026-08", etc.
  baseSalary: { type: Number, required: true },
  bonus: { type: Number, default: 0 },
  deductions: { type: Number, default: 0 },
  netAmount: { type: Number, required: true },
  transferMethod: { 
    type: String, 
    enum: ['bank_transfer', 'momo', 'cash', 'vnpay'], 
    default: 'bank_transfer' 
  },
  bankRef: { type: String, default: '' }, // Mã tham chiếu ngân hàng
  receiptCode: { type: String, required: true, unique: true }, // Mã phiếu chi kế toán, e.g. PC-2026-09-001
  paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Ai thực hiện chi
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Ai duyệt chi
  approvedAt: { type: Date },
  paidAt: { type: Date },
  status: { 
    type: String, 
    enum: ['PENDING', 'APPROVED', 'PAID', 'FAILED', 'CANCELLED'], 
    default: 'PENDING' 
  },
  notes: { type: String, default: '' }
}, { timestamps: true });

salaryPaymentSchema.index({ employeeId: 1 });
salaryPaymentSchema.index({ period: 1 });
salaryPaymentSchema.index({ status: 1 });

module.exports = mongoose.model('SalaryPayment', salaryPaymentSchema);
