const mongoose = require('mongoose');

// ═══ RFQ QUOTATION — Báo giá của từng nhà cung cấp cho 1 RFQ ═══
const rfqQuotationSchema = new mongoose.Schema({
  rfqId: { type: mongoose.Schema.Types.ObjectId, ref: 'RFQ', required: true },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  
  // Trạng thái theo luồng: SENT → SUBMITTED | EXPIRED → SELECTED | REJECTED
  status: { 
    type: String, 
    enum: ['SENT', 'SUBMITTED', 'EXPIRED', 'SELECTED', 'REJECTED'], 
    default: 'SENT' 
  },
  
  // Chi tiết báo giá (nhà cung cấp điền khi nộp)
  lineItems: [{
    itemCode: { type: String, default: '' },
    itemName: { type: String, required: true },
    unit: { type: String, default: 'Gói/Bộ' },
    unitPrice: { type: Number, default: 0 },
    quantity: { type: Number, default: 1 },
    subtotal: { type: Number, default: 0 }
  }],
  totalAmount: { type: Number, default: 0 },
  taxPercent: { type: Number, default: 8 }, // % thuế GTGT
  taxAmount: { type: Number, default: 0 },
  grandTotal: { type: Number, default: 0 }, // Tổng cộng đã gồm thuế
  
  // Khối thông tin điều kiện đề xuất thực tế từ NCC
  qualityCommitment: { type: String, default: 'Chuẩn ISO/CO-CQ chính hãng mới 100%' },
  packagingSpecification: { type: String, default: 'Đóng thùng nguyên seal, chống sốc và chống ẩm' },
  paymentMethod: { type: String, default: 'Chuyển khoản theo tiến độ đợt cọc' },
  paymentTerms: { type: String, default: '30% tạm ứng sau khi ký HĐ, 70% tất toán sau sự kiện' },
  depositPercent: { type: Number, default: 30 },
  
  // Điều kiện giao hàng & thời gian
  deliveryCondition: { type: String, default: 'Giao và lắp ráp tận nơi tại sự kiện' },
  deliveryDays: { type: Number, default: 2 }, // số ngày cần để chuẩn bị / bàn giao trước SK
  estimatedDeliveryTime: { type: String, default: 'Trước giờ G 12 tiếng' },
  deliveryNote: { type: String, default: '' },
  
  // Ghi chú thêm
  notes: { type: String, default: '' },
  
  // Ngày nộp báo giá
  submittedAt: { type: Date },
  
  // Đánh giá sau sự kiện (Coordinator hoặc Admin đánh giá)
  qualityRating: { type: Number, min: 1, max: 5 },
  timelinessRating: { type: Number, min: 1, max: 5 },
  reviewNote: { type: String, default: '' },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewedAt: { type: Date }
}, { timestamps: true });

rfqQuotationSchema.index({ rfqId: 1 });
rfqQuotationSchema.index({ supplierId: 1 });
rfqQuotationSchema.index({ status: 1 });
// Mỗi nhà cung cấp chỉ có 1 quotation cho 1 RFQ
rfqQuotationSchema.index({ rfqId: 1, supplierId: 1 }, { unique: true });

module.exports = mongoose.model('RFQQuotation', rfqQuotationSchema);
