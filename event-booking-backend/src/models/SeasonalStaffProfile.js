const mongoose = require('mongoose');

// Hợp đồng lao động thực tế gắn với từng sự kiện
const StaffContractSchema = new mongoose.Schema({
  contractCode: { type: String, required: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  eventTitle: { type: String, default: '' },
  
  // Loại hợp đồng lao động thật theo quy định Bộ luật Lao động
  contractType: { 
    type: String, 
    enum: ['DEFINITE_TERM', 'INDEFINITE_TERM', 'SERVICE_CONTRACT'], 
    default: 'DEFINITE_TERM' 
  },
  
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  fileUrl: { type: String, default: '' },
  fileName: { type: String, default: '' },
  signedDate: { type: Date, default: Date.now },
  status: { type: String, enum: ['ACTIVE', 'EXPIRED', 'TERMINATED'], default: 'ACTIVE' },
  
  // Tự động phân loại thời hạn (Computed)
  durationCategory: { 
    type: String, 
    enum: ['LESS_THAN_1_MONTH', 'FROM_1_TO_3_MONTHS', '3_MONTHS_OR_MORE'],
    default: 'LESS_THAN_1_MONTH'
  },
  totalDays: { type: Number, default: 1 }
});

const SeasonalStaffProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  staffCode: { type: String, required: true, unique: true }, // Mã NV thời vụ: NVTV-2026-001
  fullname: { type: String, required: true },
  phone: { type: String, required: true },
  email: { type: String, default: '' },
  
  // ── THÔNG TIN PHÁP LÝ & ĐỘ TUỔI ──
  birthDate: { type: Date, required: true }, // Ngày sinh
  age: { type: Number },
  underageWarning: { type: Boolean, default: false }, // Cảnh báo 15-18 tuổi
  guardianConsentFileUrl: { type: String, default: '' }, // Văn bản chấp thuận của người đại diện nếu < 18 tuổi

  // CCCD / CMND
  cccdNumber: { type: String, required: true },
  cccdIssueDate: { type: Date },
  cccdIssuePlace: { type: String, default: 'Cục Cảnh sát QLHC về TTXH' },
  cccdFrontUrl: { type: String, default: '' },
  cccdBackUrl: { type: String, default: '' },
  
  // Mã số thuế cá nhân & Cam kết thu nhập thấp (Mẫu 08/CK-TNCN)
  personalTaxId: { type: String, default: '' },
  hasIncomeCommitment: { type: Boolean, default: false }, // Có bản cam kết thu nhập thấp hay không
  incomeCommitmentFileUrl: { type: String, default: '' },
  incomeCommitmentExpiry: { type: Date },

  // Thông tin ngân hàng
  bankName: { type: String, default: '' },
  bankAccountNumber: { type: String, default: '' },
  bankAccountHolder: { type: String, default: '' },

  // Điểm danh khuôn mặt (Face Check-in Consent)
  faceConsent: { type: Boolean, default: false }, // Đã đồng ý sử dụng nhận diện khuôn mặt
  faceConsentDate: { type: Date },
  facePhotoUrl: { type: String, default: '' },

  // Kỹ năng & Chức vụ sở trường
  skills: [{ type: String }], // 'CHECK_IN', 'STAGE', 'SECURITY', 'MC',...
  primaryRole: { type: String, default: 'USHER' },

  // Danh sách hợp đồng thực tế
  contracts: [StaffContractSchema],

  // ── CỘNG DỒN TÍCH LŨY & CẢNH BÁO PHÁP LÝ ──
  totalWorkingDays: { type: Number, default: 0 },
  consecutiveContractsCount: { type: Number, default: 0 }, // Số HĐ xác định thời hạn liên tiếp
  contractLimitWarning: { type: Boolean, default: false }, // Cảnh báo khi >= 2 hợp đồng liên tiếp
  
  // Trạng thái việc làm
  workStatus: { 
    type: String, 
    enum: ['ACTIVE', 'INACTIVE', 'TERMINATED'], 
    default: 'ACTIVE' 
  },
  terminatedReason: { type: String, default: '' },
  terminatedAt: { type: Date },

  // Điểm đánh giá trung bình tích lũy từ các Trưởng ca
  averageRating: { type: Number, default: 5.0 },
  totalShiftsCompleted: { type: Number, default: 0 }
}, { timestamps: true });

SeasonalStaffProfileSchema.index({ cccdNumber: 1 });
SeasonalStaffProfileSchema.index({ personalTaxId: 1 });
SeasonalStaffProfileSchema.index({ workStatus: 1 });

module.exports = mongoose.model('SeasonalStaffProfile', SeasonalStaffProfileSchema);
