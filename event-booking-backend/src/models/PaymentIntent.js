const mongoose = require('mongoose');

const paymentIntentSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'PartnerPaymentAccount', required: true },
  thongTinChup: {
    nganHang: { type: String, required: true },
    soTaiKhoan: { type: String, required: true },
    tenChuTaiKhoan: { type: String, required: true }
  },
  maThanhToan: { type: String, required: true, unique: true, index: true },
  soTien: { type: Number, required: true }, // Số nguyên đồng VND
  trangThai: { 
    type: String, 
    enum: ['CHO_THANH_TOAN', 'DA_THANH_TOAN', 'HET_HAN', 'DA_HUY', 'CAN_XU_LY'], 
    default: 'CHO_THANH_TOAN',
    index: true 
  },
  hetHanLuc: { type: Date, required: true, index: true },
  giaoDichSepayId: { type: mongoose.Schema.Types.Mixed },
  daThanhToanLuc: { type: Date },
  soTienNhan: { type: Number, default: 0 }
}, { timestamps: true });

paymentIntentSchema.index({ trangThai: 1, hetHanLuc: 1 });

module.exports = mongoose.model('PaymentIntent', paymentIntentSchema);
