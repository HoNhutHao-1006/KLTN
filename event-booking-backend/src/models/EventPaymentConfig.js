const mongoose = require('mongoose');

const eventPaymentConfigSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, unique: true },
  mohinhBanVe: { type: String, enum: ['A', 'B', 'C'], default: 'A', required: true },
  accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'PartnerPaymentAccount', required: true },
  thongTinChup: {
    nganHang: { type: String, required: true },
    soTaiKhoan: { type: String, required: true },
    tenChuTaiKhoan: { type: String, required: true }
  },
  ganBoi: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  ganLuc: { type: Date, default: Date.now },
  khoaSauKyHopDong: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('EventPaymentConfig', eventPaymentConfigSchema);
