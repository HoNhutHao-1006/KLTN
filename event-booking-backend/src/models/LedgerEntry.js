const mongoose = require('mongoose');

const ledgerEntrySchema = new mongoose.Schema({
  loai: { 
    type: String, 
    enum: ['THU_VE_TRUC_TIEP', 'THU_HOP_DONG_B2B', 'HOAN_VE', 'DIEU_CHINH', 'DAO_BUT_TOAN'], 
    required: true,
    index: true 
  },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  partnerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  contractId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contract', index: true },
  installment: { type: Number },
  receiptNo: { type: String, default: '' },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  intentId: { type: mongoose.Schema.Types.ObjectId, ref: 'PaymentIntent' },
  soTien: { type: Number, required: true }, // Số nguyên đồng (có dấu: dương = thu, âm = hoàn/điều chỉnh giảm)
  thamChieu: { type: String, default: '' },
  daoCho: { type: mongoose.Schema.Types.ObjectId, ref: 'LedgerEntry' }, // ID bút toán được đảo
  trangThaiDoiSoat: { 
    type: String, 
    enum: ['CHUA_DOI_SOAT', 'DA_DOI_SOAT'], 
    default: 'CHUA_DOI_SOAT',
    index: true 
  },
  doiSoatBoi: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  doiSoatLuc: { type: Date },
  ghiChu: { type: String, default: '' },
  taoLuc: { type: Date, default: Date.now }
}, { timestamps: true });

// ══ NGUYÊN TẮC BẮT BUỘC: SỔ CÁI BẤT BIẾN (APPEND-ONLY LEDGER) ══
// Chặn mọi hành vi sửa (update) hoặc xóa (delete) dữ liệu sổ cái cũ
const immutableError = () => new Error('NGUYÊN TẮC BẤT BIẾN: Sổ cái chỉ cho phép ghi thêm (Append-only). Tuyệt đối không được sửa hoặc xóa bút toán cũ! Sửa sai bằng bút toán đảo.');

ledgerEntrySchema.pre('updateOne', function (next) {
  // Chỉ cho phép cập nhật trạng thái đối soát trangThaiDoiSoat, chặn sửa các trường tài chính
  const update = this.getUpdate();
  const allowedKeys = ['$set', 'trangThaiDoiSoat', 'doiSoatBoi', 'doiSoatLuc'];
  const updateKeys = Object.keys(update);
  if (update.$set) {
    const setKeys = Object.keys(update.$set);
    const hasForbidden = setKeys.some(k => !['trangThaiDoiSoat', 'doiSoatBoi', 'doiSoatLuc'].includes(k));
    if (hasForbidden) return next(immutableError());
  } else {
    return next(immutableError());
  }
  next();
});

ledgerEntrySchema.pre('updateMany', function (next) {
  const update = this.getUpdate();
  if (update.$set) {
    const setKeys = Object.keys(update.$set);
    const hasForbidden = setKeys.some(k => !['trangThaiDoiSoat', 'doiSoatBoi', 'doiSoatLuc'].includes(k));
    if (hasForbidden) return next(immutableError());
  } else {
    return next(immutableError());
  }
  next();
});

ledgerEntrySchema.pre('findOneAndUpdate', function (next) {
  const update = this.getUpdate();
  if (update.$set) {
    const setKeys = Object.keys(update.$set);
    const hasForbidden = setKeys.some(k => !['trangThaiDoiSoat', 'doiSoatBoi', 'doiSoatLuc'].includes(k));
    if (hasForbidden) return next(immutableError());
  } else {
    return next(immutableError());
  }
  next();
});

ledgerEntrySchema.pre('deleteOne', function (next) { next(immutableError()); });
ledgerEntrySchema.pre('deleteMany', function (next) { next(immutableError()); });
ledgerEntrySchema.pre('findOneAndDelete', function (next) { next(immutableError()); });
ledgerEntrySchema.pre('findOneAndRemove', function (next) { next(immutableError()); });

module.exports = mongoose.model('LedgerEntry', ledgerEntrySchema);
