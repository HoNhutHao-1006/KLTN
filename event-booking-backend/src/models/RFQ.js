const mongoose = require('mongoose');

// ═══ RFQ — Request For Quotation (1 RFQ = 1 hạng mục cần mua sắm cho 1 sự kiện) ═══
const rfqSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  budgetItemId: { type: mongoose.Schema.Types.ObjectId, ref: 'EventBudget' }, // liên kết hạng mục ngân sách
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // Event Coordinator
  
  // Mô tả yêu cầu
  title: { type: String, required: true }, // VD: "Âm thanh ánh sáng cho sự kiện X"
  description: { type: String, default: '' },
  serviceCategory: { 
    type: String, 
    enum: ['VENUE', 'CATERING', 'STAGE', 'AV', 'MC', 'DECORATION', 'PRINTING', 'SECURITY', 'PHOTOGRAPHY', 'LIVESTREAM', 'TRANSPORTATION', 'STAFF', 'OTHER'],
    required: true 
  },
  quantity: { type: Number, default: 1 },
  requiredDate: { type: Date }, // ngày cần hàng/dịch vụ
  
  // Hạn chót nộp báo giá
  deadline: { type: Date, required: true },
  
  // Ngân sách tham khảo
  referenceBudget: { type: Number, default: 0 },
  
  // Ngưỡng tự động duyệt (cấu hình, mặc định 50 triệu VNĐ)
  autoApprovalThreshold: { type: Number, default: 50000000 },
  
  // Trạng thái tổng thể của RFQ
  status: { 
    type: String, 
    enum: ['OPEN', 'EVALUATING', 'PENDING_ADMIN_APPROVAL', 'AWARDED', 'CANCELLED'], 
    default: 'OPEN' 
  },
  
  // Nhà cung cấp được chọn (sau khi chốt)
  selectedSupplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  selectedQuotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'RFQQuotation' },
  
  // Admin duyệt (nếu vượt ngân sách/ngưỡng)
  adminApprovalStatus: { type: String, enum: ['NOT_REQUIRED', 'PENDING', 'APPROVED', 'REJECTED'], default: 'NOT_REQUIRED' },
  adminApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  adminApprovedAt: { type: Date },
  adminRejectReason: { type: String, default: '' },
  coordinatorJustification: { type: String, default: '' }, // lý do đề xuất của Coordinator
  
  // Điều kiện mời thầu ban đầu của hệ thống
  expectedQuality: { type: String, default: 'Chuẩn ISO/CO-CQ chính hãng mới 100%' },
  expectedPackaging: { type: String, default: 'Đóng thùng nguyên seal, chống sốc và chống ẩm' },
  expectedPaymentMethod: { type: String, default: 'Tạm ứng 30%, 70% sau nghiệm thu hoàn tất' },
  expectedDeliveryCondition: { type: String, default: 'Giao và lắp ráp tận nơi tại sự kiện' },
  expectedDeliveryDate: { type: Date },

  // Danh mục mặt hàng yêu cầu ban đầu (nếu có)
  requiredItems: [{
    itemCode: { type: String, default: '' },
    itemName: { type: String, default: '' },
    unit: { type: String, default: 'Gói/Bộ' },
    quantity: { type: Number, default: 1 }
  }],

  // Lịch sử chọn nhà cung cấp
  selectionHistory: [{
    selectedSupplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    selectedQuotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'RFQQuotation' },
    selectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    selectedByName: { type: String, default: '' },
    selectedAt: { type: Date, default: Date.now },
    reason: { type: String, default: '' },
    status: { type: String, default: 'SELECTED' },
    contractDraftId: { type: mongoose.Schema.Types.ObjectId, ref: 'VendorContract' }
  }],

  // Thông báo nhắc đã gửi chưa
  reminderSent: { type: Boolean, default: false },

  // Liên kết hợp đồng nháp sau khi chốt
  vendorContractId: { type: mongoose.Schema.Types.ObjectId, ref: 'VendorContract' }
}, { timestamps: true });

rfqSchema.index({ eventId: 1 });
rfqSchema.index({ createdBy: 1 });
rfqSchema.index({ status: 1 });
rfqSchema.index({ deadline: 1 });

module.exports = mongoose.model('RFQ', rfqSchema);
