const mongoose = require('mongoose');

const TransactionSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' }, // Đối soát theo sự kiện
  amount: { type: Number, required: true },
  currency: { type: String, default: 'VND' },
  gateway: { type: String, enum: ['vnpay', 'stripe', 'momo', 'cash', 'bank_transfer'], default: 'vnpay' },
  gatewayTransactionId: { type: String },
  status: { type: String, enum: ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'REFUNDED'], default: 'PENDING' },
  notes: { type: String },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Transaction', TransactionSchema);
