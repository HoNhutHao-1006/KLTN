const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  contractId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contract' },
  type: { type: String, enum: ['DEPOSIT', 'MILESTONE_2', 'FINAL_PAYMENT', 'ADVANCE', 'VENDOR_PAYMENT'], required: true },
  direction: { type: String, enum: ['CASH_IN', 'CASH_OUT'], required: true },
  description: String,
  amount: { type: Number, required: true },
  dueDate: Date,
  paidDate: Date,
  paidAmount: { type: Number, default: 0 },
  status: { type: String, enum: ['PENDING', 'PARTIAL', 'PAID', 'OVERDUE', 'CANCELLED'], default: 'PENDING' },
  daysOverdue: { type: Number, default: 0 },
  reminderSent: { type: Boolean, default: false },
  reminderCount: { type: Number, default: 0 },
  payerName: String,
  receiverName: String,
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes: String
}, { timestamps: true });

paymentSchema.index({ eventId: 1 });
paymentSchema.index({ status: 1 });
paymentSchema.index({ direction: 1 });
paymentSchema.index({ dueDate: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
