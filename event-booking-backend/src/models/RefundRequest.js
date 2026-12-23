const mongoose = require('mongoose');

const RefundRequestSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', index: true },
  memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  orderAmount: { type: Number, default: 0 },
  refundPercent: { type: Number, default: 100 },
  amount: { type: Number, required: true },
  feeAmount: { type: Number, default: 0 },
  daysBeforeEvent: { type: Number, default: 0 },
  policyLabel: { type: String, default: '' },
  bankName: { type: String, default: '' },
  bankAccount: { type: String, default: '' },
  accountHolder: { type: String, default: '' },
  reason: { type: String, required: true },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected', 'Processed', 'Cancelled'],
    default: 'Pending',
    index: true
  },
  bankReference: { type: String, default: '' },
  adminNote: { type: String, default: '' },
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  processedByName: { type: String, default: '' },
  processedAt: { type: Date },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('RefundRequest', RefundRequestSchema);
