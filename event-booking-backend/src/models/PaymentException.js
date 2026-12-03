const mongoose = require('mongoose');

const paymentExceptionSchema = new mongoose.Schema({
  loai: { 
    type: String, 
    enum: ['THIEU_TIEN', 'THUA_TIEN', 'TRE_HAN', 'TRUNG_THANH_TOAN', 'KHONG_RO_DON', 'SAI_TAI_KHOAN'], 
    required: true,
    index: true 
  },
  accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'PartnerPaymentAccount', index: true },
  providerTransactionId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProviderTransaction', required: true },
  intentId: { type: mongoose.Schema.Types.ObjectId, ref: 'PaymentIntent' },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  soTienNhan: { type: Number, required: true },
  soTienYeuCau: { type: Number, default: 0 },
  trangThai: { 
    type: String, 
    enum: ['MO', 'DA_XU_LY'], 
    default: 'MO',
    index: true 
  },
  huongXuLy: { type: String, default: '' },
  nguoiXuLy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  ghiChu: { type: String, default: '' },
  xuLyLuc: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('PaymentException', paymentExceptionSchema);
