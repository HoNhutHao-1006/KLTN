const mongoose = require('mongoose');

const priceHistorySchema = new mongoose.Schema({
  price: { type: Number, required: true },
  unit: { type: String, default: 'Ngày' },
  effectiveDate: { type: Date, default: Date.now },
  changedAt: { type: Date, default: Date.now },
  reason: { type: String, default: 'Cập nhật định kỳ' },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { _id: false });

const scheduleSlotSchema = new mongoose.Schema({
  date: { type: String, required: true }, // Format YYYY-MM-DD
  status: { 
    type: String, 
    enum: ['BUSY', 'TENTATIVE_HOLD', 'CONFIRMED_BOOKED'], 
    default: 'BUSY' 
  },
  reason: { type: String, default: 'Bận lịch nội bộ NCC' },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  planId: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan' },
  holdExpiresAt: { type: Date },
  createdAt: { type: Date, default: Date.now }
}, { _id: true });

const supplierCatalogItemSchema = new mongoose.Schema({
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  supplierProfileId: { type: mongoose.Schema.Types.ObjectId, ref: 'SupplierProfile' },
  name: { type: String, required: true, trim: true },
  itemType: { 
    type: String, 
    enum: ['VENUE', 'EQUIPMENT', 'SERVICE'], 
    default: 'EQUIPMENT' 
  },
  category: { 
    type: String, 
    enum: ['VENUE', 'SOUND', 'LIGHTING', 'LED_SCREEN', 'STAGE', 'POWER_GENERATOR', 'EFFECTS', 'CATERING', 'SECURITY', 'OTHER'], 
    default: 'OTHER' 
  },
  specs: { type: String, default: '' }, // Thông số kỹ thuật (vd: Công suất 20.000W RMS, Độ phân giải P3.91, Diện tích 1200m2...)
  capacity: { type: Number, default: 0 }, // Dành riêng cho Sân / Venue (Sức chứa tối đa)
  unit: { type: String, default: 'Ngày' }, // Đơn vị tính: Ngày, Giờ, Bộ, Chiếc, m², Khung...
  unitPrice: { type: Number, required: true, min: 0 },
  effectiveDate: { type: Date, default: Date.now },
  
  // Lịch sử giá (Sửa giá chỉ áp dụng cho báo giá và đơn MỚI, giá cũ lưu lịch sử)
  priceHistory: [priceHistorySchema],
  
  // Cờ cảnh báo giá bất thường (Vượt ngưỡng cấu hình)
  isAnomalyFlagged: { type: Boolean, default: false },
  anomalyReason: { type: String, default: '' },
  
  // Lịch rảnh hoặc bận (Chỉ kiểm tra lịch rảnh lúc báo giá, giữ chỗ tạm có hạn lúc chọn phương án)
  schedule: [scheduleSlotSchema],
  
  isActive: { type: Boolean, default: true },
  imageUrl: { type: String, default: '' }
}, { timestamps: true });

// Index hỗ trợ tìm kiếm và so sánh phương án
supplierCatalogItemSchema.index({ itemType: 1, category: 1, unitPrice: 1 });
supplierCatalogItemSchema.index({ supplierId: 1, name: 1 });

module.exports = mongoose.model('SupplierCatalogItem', supplierCatalogItemSchema);
