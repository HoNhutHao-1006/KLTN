const mongoose = require('mongoose');

const WorkforceRuleChangeHistorySchema = new mongoose.Schema({
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  changedByName: { type: String, default: 'Chuyên viên Nhân sự' },
  changedAt: { type: Date, default: Date.now },
  reason: { type: String, required: true },
  changesSummary: { type: String, default: '' }
});

const WorkforceRuleSetSchema = new mongoose.Schema({
  ruleCode: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  effectiveFrom: { type: Date, required: true, default: Date.now },
  effectiveTo: { type: Date },
  isActive: { type: Boolean, default: true },

  // Giờ làm bình thường theo ngày và tuần (BLLĐ 2019)
  standardDailyHours: { type: Number, default: 8 },
  standardWeeklyHours: { type: Number, default: 48 },

  // Trần làm thêm (Overtime Cap)
  dailyOvertimeCapRatio: { type: Number, default: 0.5 }, // Không quá 50% giờ làm bình thường/ngày (tối đa 4h)
  monthlyOvertimeCapHours: { type: Number, default: 40 }, // Không quá 40h/tháng
  yearlyOvertimeCapHours: { type: Number, default: 200 }, // Không quá 200h/năm (ngoại lệ 300h)

  // Thời gian nghỉ ngơi tối thiểu (Rest Requirements)
  minRestBetweenShiftsHours: { type: Number, default: 12 }, // Chặn nếu nghỉ giữa 2 ca < 12h
  minWeeklyRestHours: { type: Number, default: 24 }, // Nghỉ hằng tuần liên tục ít nhất 24 giờ
  minShiftBreakMinutes: { type: Number, default: 30 }, // Nghỉ giữa ca ngày (30p nếu ca >= 6h)
  minNightShiftBreakMinutes: { type: Number, default: 45 }, // Nghỉ ca đêm (45p)

  // Cấu hình thời gian chấm công ca làm & phân công
  earlyCheckInMinutes: { type: Number, default: 30 }, // Cho phép chấm công sớm tối đa X phút trước giờ ca bắt đầu
  lateGraceMinutes: { type: Number, default: 0 }, // Ân hạn đi trễ (phút)
  lateThresholdMinutes: { type: Number, default: 30 }, // Ngưỡng muộn để báo nhân viên tổ chức tìm người thay khẩn cấp (phút)
  responseDeadlineHours: { type: Number, default: 24 }, // Hạn chót nhân sự phản hồi nhận ca (giờ)
  maxReportRevisions: { type: Number, default: 2 }, // Số lần tối đa yêu cầu làm lại báo cáo ca trước khi chuyển Quản lý
  defaultHourlyRate: { type: Number, default: 65000 }, // Mức chi phí ca tiêu chuẩn (VNĐ/giờ)

  // Tham số cấu hình nhận diện khuôn mặt & GPS (Không hardcode — công thức và ngưỡng độ giống đặt trong cấu hình)
  faceSimilarityThresholdPercent: { type: Number, default: 75 }, // Ngưỡng độ giống tối thiểu (%), mặc định 75% (d <= 0.4926)
  faceSimilarityFormula: {
    type: String,
    enum: ['FACE_API_CALIBRATED', 'LINEAR_1_MINUS_D', 'LINEAR_HALF_D', 'GAUSSIAN_EXP'],
    default: 'FACE_API_CALIBRATED' // Mặc định hiệu chuẩn ResNet-34 128D: exp(-d^2 / (2 * 0.65^2)) * 100
  },
  faceMatchThreshold: { type: Number, default: 0.4931 }, // Đồng bộ với ngưỡng khoảng cách theo công thức hiện hành
  faceLivenessThreshold: { type: Number, default: 0.70 }, // Ngưỡng chống giả mạo liveness
  maxGpsDistanceMeters: { type: Number, default: 500 }, // Bán kính chấm công hợp lệ quanh sự kiện (mét)
  maxFaceRetryAttempts: { type: Number, default: 3 }, // Số lần thử Face ID thất bại tối đa trước khi chuyển xác nhận tay
  allowOutOfZoneCheckIn: { type: Boolean, default: true }, // Lệch vị trí vẫn ghi nhận kèm cờ OUT_OF_RANGE

  // Khung giờ ban đêm
  nightStartHour: { type: String, default: '22:00' },
  nightEndHour: { type: String, default: '06:00' },

  // Danh mục ngày lễ trong năm (kèm hệ số thù lao)
  publicHolidays: [{
    date: { type: String, required: true }, // YYYY-MM-DD
    name: { type: String, required: true },
    rateMultiplier: { type: Number, default: 3.0 } // Thù lao ngày lễ tối thiểu 300%
  }],

  // Hạn chế theo độ tuổi
  ageRules: {
    minAgeAllowed: { type: Number, default: 15 }, // Dưới 15 tuổi: Chặn cứng tuyệt đối
    age15to17MaxDailyHours: { type: Number, default: 7 }, // 15 đến dưới 18 tuổi: tối đa 7h/ngày
    age15to17MaxWeeklyHours: { type: Number, default: 35 }, // tối đa 35h/tuần
    age15to17NightBlocked: { type: Boolean, default: true }, // Không được làm ca đêm trừ khi HR duyệt ngoại lệ
    age15to17OvertimeBlocked: { type: Boolean, default: true } // Không được làm thêm giờ
  },

  // Nhóm cần đồng ý riêng (Mang thai từ tháng 7, nuôi con nhỏ dưới 12 tháng)
  restrictedGroups: {
    consentRequiredForNightOrOT: { type: Boolean, default: true },
    maskReasonFromOperations: { type: Boolean, default: true } // Operation chỉ thấy cờ "Hạn chế", không thấy lý do cá nhân
  },

  // Hệ số tính lương / thù lao (Tài chính cấu hình)
  rateMultipliers: {
    weekday: { type: Number, default: 1.0 },
    weekend: { type: Number, default: 1.5 },
    holiday: { type: Number, default: 3.0 },
    nightBonusRate: { type: Number, default: 0.3 }, // Cộng thêm 30% cho ca đêm
    nightOvertimeRate: { type: Number, default: 2.0 } // Làm thêm ban đêm = 200%
  },

  history: [WorkforceRuleChangeHistorySchema]
}, { timestamps: true });

WorkforceRuleSetSchema.index({ effectiveFrom: 1, isActive: 1 });

module.exports = mongoose.model('WorkforceRuleSet', WorkforceRuleSetSchema);
