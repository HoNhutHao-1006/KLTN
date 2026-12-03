const mongoose = require('mongoose');

const caLamSchema = new mongoose.Schema({
  suKien: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  nhanVien: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  viTri: { 
    type: String, 
    enum: ['ky_thuat_am_thanh', 'ky_thuat_anh_sang', 'dung_san_khau', 'soat_ve', 'an_ninh', 'hau_dai'], 
    required: true 
  },
  gioVao: { type: Date, required: true },
  gioRa: { type: Date, required: true },
  gioVaoThucTe: { type: Date },
  gioRaThucTe: { type: Date },
  isLate: { type: Boolean, default: false },
  lateMinutes: { type: Number, default: 0 },
  khuVuc: { type: String, default: '' },
  cong: { type: String, default: '' },
  donGia: { type: Number, default: 65000 }, // Đơn giá theo giờ (VNĐ)
  trangThai: { 
    type: String, 
    enum: ['nhap', 'cho_phan_hoi', 'da_moi', 'da_nhan', 'chua_bat_dau', 'dang_lam', 'cho_xac_nhan', 'hoan_thanh', 'can_lam_lai', 'tu_choi', 'da_huy', 'qua_han', 'thieu_du_lieu'], 
    default: 'nhap',
    index: true
  },
  assignmentStatus: {
    type: String,
    enum: ['nhap', 'cho_phan_hoi', 'da_nhan', 'tu_choi', 'qua_han'],
    default: 'nhap'
  },
  taskStatus: {
    type: String,
    enum: ['chua_bat_dau', 'dang_lam', 'cho_xac_nhan', 'hoan_thanh', 'can_lam_lai', 'thieu_du_lieu'],
    default: 'chua_bat_dau'
  },
  isMissingCheckout: { type: Boolean, default: false },
  replacementAlertSent: { type: Boolean, default: false },
  hanTraLoi: { type: Date },
  lyDoTuChoi: { type: String, default: '' },
  lyDoHuy: { type: String, default: '' },
  phanCongBoi: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  ngayPhanCong: { type: Date, default: Date.now },

  // Báo cáo hoàn thành ca (kết quả, sự cố, số vé soát, ảnh/tệp)
  baoCaoHoanThanh: {
    noiDung: { type: String, default: '' },
    ketQua: { type: String, default: '' },
    ghiChuSuCo: { type: String, default: '' },
    tepDinhKem: [{ type: String }],
    soLuongSoatVe: { type: Number, default: 0 },
    nguoiNop: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    gioNop: { type: Date }
  },

  // Xác nhận hoàn thành ca (Người xác nhận phải khác người thực hiện)
  xacNhanBaoCao: {
    nguoiXacNhan: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    gioXacNhan: { type: Date },
    nhanXet: { type: String, default: '' },
    danhGia: { type: Number }
  },

  lyDoTraLai: { type: String, default: '' },
  gioTraLai: { type: Date },
  soLanYeuCauLamLai: { type: Number, default: 0 },
  chuyenQuanLy: { type: Boolean, default: false },
  danhGiaSauCa: {
    diem: { type: Number, min: 1, max: 5 },
    nhanXet: { type: String, default: '' },
    danhGiaBoi: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    ngayDanhGia: { type: Date }
  }
}, { timestamps: true });

caLamSchema.index({ suKien: 1, nhanVien: 1 });
caLamSchema.index({ nhanVien: 1, gioVao: 1, gioRa: 1 });

module.exports = mongoose.model('CaLam', caLamSchema);

