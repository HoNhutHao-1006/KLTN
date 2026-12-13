const mongoose = require('mongoose');

/**
 * Lưu mẫu đo khoảng cách khuôn mặt phục vụ hiệu chỉnh ngưỡng (Bước 6 - Chỉ Nhân sự / Quản lý).
 * Tuyệt đối không lưu ảnh khuôn mặt gốc, chỉ lưu khoảng cách Euclid và nhãn mẫu (GENUINE / IMPOSTOR).
 */
const FaceCalibrationSampleSchema = new mongoose.Schema({
  targetStaffId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  targetStaffName: { type: String, default: '' },
  sampleType: {
    type: String,
    enum: ['GENUINE', 'IMPOSTOR'], // GENUINE = cùng người thật | IMPOSTOR = người khác
    required: true,
    index: true
  },
  distance: { type: Number, required: true },
  similarityAtRecord: { type: Number, required: true },
  formulaAtRecord: { type: String, default: 'FACE_API_CALIBRATED' },
  lightingCondition: { type: String, default: 'Đủ sáng tiêu chuẩn' },
  note: { type: String, default: '' },
  recordedById: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  recordedByName: { type: String, default: '' },
  recordedByRole: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('FaceCalibrationSample', FaceCalibrationSampleSchema);
