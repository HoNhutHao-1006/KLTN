const mongoose = require('mongoose');

const supplierProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  companyName: { type: String, default: 'Nhà cung cấp' },
  serviceCategories: [{ 
    type: String, 
    enum: ['VENUE', 'CATERING', 'STAGE', 'AV', 'MC', 'DECORATION', 'PRINTING', 'SECURITY', 'PHOTOGRAPHY', 'LIVESTREAM', 'TRANSPORTATION', 'STAFF', 'OTHER'] 
  }],
  taxCode: { type: String, default: '' },
  phone: { type: String, default: '' },
  email: { type: String, default: '' },
  address: { type: String, default: '' },
  contactPerson: { type: String, default: '' },
  licenseNumber: { type: String, default: '' },
  legalRepresentative: { type: String, default: '' },
  legalPosition: { type: String, default: 'Đại diện pháp luật' },

  // Sửa MST / Tên pháp nhân phải qua duyệt của Ban quản lý (Yêu cầu 6)
  pendingLegalChange: {
    taxCode: String,
    companyName: String,
    reason: String,
    documentUrl: String,
    status: { type: String, enum: ['NONE', 'PENDING', 'APPROVED', 'REJECTED'], default: 'NONE' },
    requestedAt: Date,
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: Date,
    rejectionReason: String
  },
  // Điểm đánh giá trung bình — cập nhật sau mỗi lần đánh giá
  avgRating: { type: Number, default: 0, min: 0, max: 5 },
  totalRatings: { type: Number, default: 0 },
  // Điểm uy tín — tính từ tỷ lệ phản hồi RFQ đúng hạn
  reliabilityScore: { type: Number, default: 100, min: 0, max: 100 },
  totalRFQsReceived: { type: Number, default: 0 },
  totalRFQsResponded: { type: Number, default: 0 },
  totalRFQsExpired: { type: Number, default: 0 },
  status: { type: String, enum: ['ACTIVE', 'SUSPENDED'], default: 'ACTIVE' },

  // Tài khoản ngân hàng nhận tiền (Mục 7: Mỗi nhà cung cấp 1 tài khoản riêng, không cho gõ tay khi lập đề nghị thanh toán)
  bankAccount: {
    bankName: { type: String, default: '' },
    accountNumber: { type: String, default: '' },
    accountHolderName: { type: String, default: '' },
    branch: { type: String, default: '' }
  },

  // Quy trình đổi tài khoản 2 người: NCC/Kinh doanh đề xuất kèm chứng từ, Kế toán xác nhận (Mục 7)
  pendingBankChange: {
    bankName: String,
    accountNumber: String,
    accountHolderName: String,
    branch: String,
    reason: String,
    documentUrl: String,
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    requestedAt: Date,
    status: { type: String, enum: ['NONE', 'PENDING_CONFIRMATION', 'CONFIRMED', 'REJECTED'], default: 'NONE' },
    confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    confirmedAt: Date,
    rejectionReason: String
  }
}, { timestamps: true });

// Indexes
supplierProfileSchema.index({ serviceCategories: 1 });
supplierProfileSchema.index({ avgRating: -1 });

module.exports = mongoose.model('SupplierProfile', supplierProfileSchema);
