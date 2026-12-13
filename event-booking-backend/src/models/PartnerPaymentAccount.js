const mongoose = require('mongoose');

const partnerPaymentAccountSchema = new mongoose.Schema({
  partnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  loai: { 
    type: String, 
    enum: ['NGAN_HANG_SEPAY'], 
    default: 'NGAN_HANG_SEPAY',
    required: true 
  },
  moiTruong: { 
    type: String, 
    enum: ['THU_NGHIEM', 'THAT'], 
    default: 'THU_NGHIEM',
    required: true 
  },
  nganHang: { type: String, required: true },
  soTaiKhoan: { type: String, required: true },
  soTaiKhoanPhu: { type: String, default: '' }, // Tài khoản ảo SePay VA (subAccount) nếu có
  tenChuTaiKhoan: { type: String, required: true },
  maSoThue: { type: String, default: '' },
  maKiemTraKetNoi: { type: String, default: '' }, // Lưu mã LMNTEST... gần nhất để khớp chính xác trên Universal Webhook
  trangThai: { 
    type: String, 
    enum: ['NHAP', 'CHO_DUYET', 'DA_XAC_MINH', 'TU_CHOI', 'TAM_NGUNG', 'DA_THAY_THE'], 
    default: 'NHAP',
    index: true 
  },
  ketNoi: {
    trangThai: { 
      type: String, 
      enum: ['CHUA_KIEM_TRA', 'DANG_CHO_GIAO_DICH_THU', 'DAT', 'THAT_BAI'], 
      default: 'CHUA_KIEM_TRA' 
    },
    lanKiemTraCuoi: { type: Date },
    maKiemTraKetNoi: { type: String, default: '' }
  },
  khoaThongBaoBam: { type: String, default: '' }, // SHA-256 kèm pepper, không lưu khóa gốc
  khoaThongBaoBon: { type: String, default: '' }, // 4 ký tự cuối của khóa
  khoaThongBaoDoiLuc: { type: Date },
  
  nguoiKhaiBao: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  nguoiXacMinh: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  thoiDiemXacMinh: { type: Date },
  lyDoTuChoi: { type: String, default: '' },
  lyDoTamNgung: { type: String, default: '' },
  thayTheCho: { type: mongoose.Schema.Types.ObjectId, ref: 'PartnerPaymentAccount' }
}, { timestamps: true });

// Chỉ mục duy nhất (partnerId, nganHang, soTaiKhoan, moiTruong) với các bản ghi chưa bị thay thế
partnerPaymentAccountSchema.index(
  { partnerId: 1, nganHang: 1, soTaiKhoan: 1, moiTruong: 1 },
  { 
    unique: true, 
    partialFilterExpression: { trangThai: { $ne: 'DA_THAY_THE' } } 
  }
);

module.exports = mongoose.model('PartnerPaymentAccount', partnerPaymentAccountSchema);
