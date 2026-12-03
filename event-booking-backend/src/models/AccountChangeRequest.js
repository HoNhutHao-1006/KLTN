const mongoose = require('mongoose');

const accountChangeRequestSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  taiKhoanHienTaiId: { type: mongoose.Schema.Types.ObjectId, ref: 'PartnerPaymentAccount', required: true },
  taiKhoanMoiId: { type: mongoose.Schema.Types.ObjectId, ref: 'PartnerPaymentAccount', required: true },
  lyDo: { type: String, required: true },
  trangThai: { 
    type: String, 
    enum: ['CHO_DUYET', 'DA_DUYET', 'TU_CHOI'], 
    default: 'CHO_DUYET',
    index: true 
  },
  nguoiYeuCau: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  nguoiDuyet: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  ghiChuDuyet: { type: String, default: '' },
  duyetLuc: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('AccountChangeRequest', accountChangeRequestSchema);
