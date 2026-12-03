const mongoose = require('mongoose');

const chiTietCongSchema = new mongoose.Schema({
  caLamId: { type: mongoose.Schema.Types.ObjectId, ref: 'CaLam', required: true },
  nhanVienId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  tenNhanVien: { type: String, required: true },
  viTri: { type: String, required: true },
  gioVaoThucTe: { type: Date },
  gioRaThucTe: { type: Date },
  soGioCong: { type: Number, default: 0 },
  donGia: { type: Number, default: 0 },
  thanhTien: { type: Number, default: 0 },
  ghiChu: { type: String, default: '' },
  lichSuDieuChinh: [{
    gioCu: Number,
    gioMoi: Number,
    lyDo: { type: String, required: true },
    suaBoi: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    ngaySua: { type: Date, default: Date.now }
  }]
}, { _id: true });

const bangCongSchema = new mongoose.Schema({
  suKien: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  tenBangCong: { type: String, required: true },
  kyCong: { type: String, default: '' }, // Ví dụ: '2026-11'
  danhSachChiTiet: [chiTietCongSchema],
  tongGioCong: { type: Number, default: 0 },
  tongTienCong: { type: Number, default: 0 },
  trangThai: { 
    type: String, 
    enum: ['CHO_XAC_NHAN', 'DA_XAC_NHAN', 'DA_KHOA'], 
    default: 'CHO_XAC_NHAN' 
  },
  nguoiLap: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  ngayLap: { type: Date, default: Date.now },
  nguoiXacNhan: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  ngayXacNhan: { type: Date },
  ghiChuXacNhan: { type: String, default: '' },
  daTaoDeNghiChi: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('BangCong', bangCongSchema);

