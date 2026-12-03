const mongoose = require('mongoose');

// ═══ RFQ CLARIFICATION — Hỏi đáp làm rõ yêu cầu RFQ (Yêu cầu 10) ═══
const rfqClarificationSchema = new mongoose.Schema({
  rfqId: { type: mongoose.Schema.Types.ObjectId, ref: 'RFQ', required: true, index: true },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  question: { type: String, required: true },
  isAnonymous: { type: Boolean, default: true }, // Luôn ẩn danh người hỏi khi công khai
  askedAt: { type: Date, default: Date.now },
  
  // Câu trả lời từ Ban tổ chức (Coordinator/Admin)
  answer: { type: String, default: '' },
  answeredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  answeredByName: { type: String, default: '' },
  answeredAt: { type: Date },
  
  // Công khai cho tất cả nhà cung cấp được mời nếu ảnh hưởng báo giá
  affectsQuotation: { type: Boolean, default: false },
  isPublicToInvited: { type: Boolean, default: true }
}, { timestamps: true });

rfqClarificationSchema.index({ rfqId: 1, isPublicToInvited: 1 });

module.exports = mongoose.model('RFQClarification', rfqClarificationSchema);
