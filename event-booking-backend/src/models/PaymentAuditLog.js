const mongoose = require('mongoose');

const paymentAuditLogSchema = new mongoose.Schema({
  thaoTac: { type: String, required: true, index: true },
  doiTuong: { type: String, required: true },
  doiTuongId: { type: String, required: true, index: true },
  thucHienBoi: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  tenNguoiThucHien: { type: String, default: '' },
  vaiTroNguoiThucHien: { type: String, default: '' },
  thucHienLuc: { type: Date, default: Date.now },
  giaTriCu: { type: Object },
  giaTriMoi: { type: Object },
  lyDo: { type: String, default: '' },
  ghiChu: { type: String, default: '' },
  ip: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('PaymentAuditLog', paymentAuditLogSchema);
