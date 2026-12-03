const mongoose = require('mongoose');

const deNghiChiTienCongSchema = new mongoose.Schema({
  suKien: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  bangCong: { type: mongoose.Schema.Types.ObjectId, ref: 'BangCong', required: true, index: true },
  maDeNghi: { type: String, unique: true, required: true },
  tongTien: { type: Number, required: true, min: 0 },
  noiDung: { type: String, default: '' },
  nguoiLap: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  nguoiDuyet: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  ngayDuyet: { type: Date },
  nguoiChi: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  ngayChi: { type: Date },
  trangThai: {
    type: String,
    enum: ['CHO_DUYET', 'DA_DUYET', 'DA_CHI', 'TU_CHOI'],
    default: 'CHO_DUYET',
    index: true
  },
  lyDoTuChoi: { type: String },
  chungTuThanhToan: { type: String }
}, {
  timestamps: true
});

module.exports = mongoose.model('DeNghiChiTienCong', deNghiChiTienCongSchema);

