const mongoose = require('mongoose');

const providerTransactionSchema = new mongoose.Schema({
  accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'PartnerPaymentAccount', required: true, index: true },
  giaoDichSepayId: { type: mongoose.Schema.Types.Mixed, required: true },
  soTien: { type: Number, required: true }, // Số nguyên đồng VND
  noiDung: { type: String, default: '' },
  ngayGiaoDich: { type: Date, required: true },
  soTaiKhoanNhan: { type: String, default: '' },
  loaiGiaoDich: { type: String, enum: ['TIEN_VAO', 'TIEN_RA'], default: 'TIEN_VAO' },
  maThanhToanTachDuoc: { type: String, default: '' },
  intentId: { type: mongoose.Schema.Types.ObjectId, ref: 'PaymentIntent' },
  trangThaiXuLy: { 
    type: String, 
    enum: ['DA_KHOP', 'LECH', 'BO_QUA'], 
    default: 'DA_KHOP',
    index: true 
  }
}, { timestamps: true });

// Chỉ mục duy nhất để đảm bảo tính Idempotent (chống xử lý lặp)
providerTransactionSchema.index({ accountId: 1, giaoDichSepayId: 1 }, { unique: true });

module.exports = mongoose.model('ProviderTransaction', providerTransactionSchema);
