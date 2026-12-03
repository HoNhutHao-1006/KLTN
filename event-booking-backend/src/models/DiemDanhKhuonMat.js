const mongoose = require('mongoose');
const appendOnlyPlugin = require('./salesModel/appendOnly');

const diemDanhKhuonMatSchema = new mongoose.Schema({
  caLam: { type: mongoose.Schema.Types.ObjectId, ref: 'CaLam', required: true, index: true },
  nhanVien: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  suKien: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  loai: { 
    type: String, 
    enum: ['CHECK_IN', 'CHECK_OUT'], 
    required: true 
  },
  thoiGian: { type: Date, default: Date.now, required: true },
  viTriDiemDanh: { type: String, default: '' },
  viTriGPS: {
    latitude: { type: Number },
    longitude: { type: Number },
    distanceMeters: { type: Number, default: 0 },
    isValid: { type: Boolean, default: true }
  },
  khuonMatKhop: { type: Boolean, default: false },
  khoangCachKhuonMat: { type: Number, default: null },
  doTinCay: { type: Number, default: 0 },
  flags: [{ type: String }],
  isLate: { type: Boolean, default: false },
  lateMinutes: { type: Number, default: 0 },
  deviceInfo: { type: String, default: '' },
  xacNhanTay: { type: Boolean, default: false },
  lyDoXacNhanTay: { type: String, default: '' },
  nguoiXacNhan: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

// Sổ chấm công chỉ thêm, không sửa
diemDanhKhuonMatSchema.plugin(appendOnlyPlugin, { label: 'Sổ điểm danh' });

diemDanhKhuonMatSchema.index({ caLam: 1, loai: 1 });
diemDanhKhuonMatSchema.index({ nhanVien: 1, thoiGian: -1 });

module.exports = mongoose.model('DiemDanhKhuonMat', diemDanhKhuonMatSchema);

