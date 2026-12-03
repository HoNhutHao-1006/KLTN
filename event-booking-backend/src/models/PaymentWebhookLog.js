const mongoose = require('mongoose');

const paymentWebhookLogSchema = new mongoose.Schema({
  accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'PartnerPaymentAccount', index: true },
  nhanLuc: { type: Date, default: Date.now },
  ip: { type: String, default: '' },
  headers: { type: Object, default: {} }, // Đã loại bỏ thông tin nhạy cảm / khóa xác thực
  rawBody: { type: String, default: '' },
  ketQuaXacThuc: { type: String, enum: ['THANH_CONG', 'THAT_BAI'], required: true },
  ketQuaXuLy: { type: String, default: '' },
  ghiChuLoi: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('PaymentWebhookLog', paymentWebhookLogSchema);
