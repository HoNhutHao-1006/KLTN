const mongoose = require('mongoose');

// Chỉ tiêu định lượng (KPI số)
const QuantitativeKpiItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  unit: { type: String, default: '%' },
  target: { type: Number, required: true },
  actual: { type: Number, required: true },
  weight: { type: Number, required: true, default: 20 }, // Trọng số (%)
  score: { type: Number, default: 100 }
});

// Tiêu chí định tính (4-6 tiêu chí: tiến độ, chuyên môn, kỹ năng mềm, thái độ)
const QualitativeCriteriaSchema = new mongoose.Schema({
  criterion: { type: String, required: true },
  weight: { type: Number, default: 25 },
  selfScore: { type: Number, min: 1, max: 5, default: 4 }, // Nhân viên tự đánh giá
  managerScore: { type: Number, min: 1, max: 5, default: 4 }, // Quản lý chấm
  comment: { type: String, default: '' }
});

const KpiEvaluationSchema = new mongoose.Schema({
  evaluationType: { 
    type: String, 
    enum: ['INTERNAL_STAFF', 'SEASONAL_POST_SHIFT'], 
    required: true 
  },
  
  // ── 1. ĐỐI VỚI NHÂN VIÊN NỘI BỘ (KỲ THÁNG/QUÝ) ──
  targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  targetUserName: { type: String, required: true },
  department: { type: String, default: 'Vận Hành Sự Kiện' },
  period: { type: String, default: '2026-Q2' }, // Tháng/Quý
  
  evaluatorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  evaluatorName: { type: String },
  
  quantitativeKpis: [QuantitativeKpiItemSchema],
  qualitativeCriteria: [QualitativeCriteriaSchema],
  
  selfReviewNote: { type: String, default: '' },
  managerReviewNote: { type: String, default: '' },
  employeeConfirmed: { type: Boolean, default: false },
  employeeFeedback: { type: String, default: '' },
  
  // Họp hiệu chuẩn HR (Calibration Meeting)
  calibrationStatus: { 
    type: String, 
    enum: ['DRAFT', 'SUBMITTED', 'CALIBRATED', 'LOCKED'], 
    default: 'DRAFT' 
  },
  finalScore: { type: Number, default: 85 }, // Thang điểm 100
  ratingRank: { type: String, default: 'A' }, // A+, A, B, C, D
  calibrationAnomalyFlag: { type: Boolean, default: false }, // Cảnh báo lệch điểm bất thường
  calibrationNote: { type: String, default: '' },

  // ── 2. ĐỐI VỚI NHÂN SỰ THỜI VỤ (PHIẾU NGẮN SAU CA CỦA TRƯỞNG CA) ──
  shiftId: { type: mongoose.Schema.Types.ObjectId, ref: 'Shift' },
  shiftName: { type: String, default: '' },
  shiftDate: { type: String, default: '' },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  eventTitle: { type: String, default: '' },
  
  seasonalCriteria: {
    punctuality: { type: Number, min: 1, max: 5, default: 5 },       // Đúng giờ
    uniformAttire: { type: Number, min: 1, max: 5, default: 5 },     // Trang phục
    attitude: { type: Number, min: 1, max: 5, default: 5 },          // Thái độ
    procedureCompliance: { type: Number, min: 1, max: 5, default: 5 },// Tuân thủ quy trình
    incidentHandling: { type: Number, min: 1, max: 5, default: 5 }   // Xử lý tình huống
  },
  seasonalScore: { type: Number, default: 5.0 }, // Điểm phiếu trung bình (1-5)
  trustScoreContribution: { type: Number, default: 0.1 }, // Đóng góp điểm tin cậy
  leaderNote: { type: String, default: '' },
  hrRecommendation: { 
    type: String, 
    enum: ['NONE', 'UPGRADE_PREFERRED', 'MONITOR', 'PROPOSE_SUSPEND'], 
    default: 'NONE' 
  }, // Điểm thấp chỉ tạo đề xuất cho HR, KHÔNG tự động phạt/chặn
  hrRecommendationReason: { type: String, default: '' }
}, { timestamps: true });

KpiEvaluationSchema.index({ targetUserId: 1, period: 1 });
KpiEvaluationSchema.index({ shiftId: 1, targetUserId: 1 });

module.exports = mongoose.model('KpiEvaluation', KpiEvaluationSchema);
