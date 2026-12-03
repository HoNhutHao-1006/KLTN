const mongoose = require('mongoose');

const budgetLineSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  group: {
    type: String,
    required: true,
    enum: [
      'STAGE_PRODUCTION', // Sân khấu & Kết cấu
      'AV_LIGHTING_LED',  // Âm thanh, Ánh sáng, LED, Truss
      'CREATIVE_MEDIA',   // Backdrop, Ấn phẩm, Media, Livestream
      'VENUE_OPS',        // Thuê địa điểm, Điện, An ninh, Vệ sinh
      'PERSONNEL',        // Nhân sự, MC, Ca sĩ/Nghệ sĩ, Bảo vệ, PG
      'LEGAL_PERMITS',    // Giấy phép, Bản quyền âm nhạc, Bảo hiểm
      'CONTINGENCY',      // Quỹ dự phòng (5 - 10%)
      'EXPECTED_REVENUE', // Doanh thu dự kiến (Vé, Tài trợ, F&B)
      'OTHER'
    ],
    default: 'STAGE_PRODUCTION'
  },
  item: { type: String, required: true },
  estimatedCost: { type: Number, default: 0 }, // Dự toán
  quotedCost: { type: Number, default: 0 },    // Báo giá nhà cung cấp
  actualCost: { type: Number, default: 0 },    // Thực chi
  diff: { type: Number, default: 0 },          // Chênh lệch (estimatedCost - actualCost)
  vatRate: { type: Number, default: 0.1 },     // VAT (VD: 0.08 hoặc 0.1)
  supplierName: { type: String, default: '' },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'SupplierProfile' },
  paymentStatus: {
    type: String,
    enum: ['PENDING', 'PARTIAL', 'PAID', 'OVERDUE'],
    default: 'PENDING'
  },
  purchaseOrderNumber: { type: String, default: '' },
  deliveryDate: Date,
  installDate: Date,
  teardownDate: Date,
  receiverName: { type: String, default: '' },
  acceptanceSigned: { type: Boolean, default: false },
  notes: { type: String, default: '' }
}, { timestamps: true });

budgetLineSchema.pre('save', function() {
  this.diff = (this.estimatedCost || 0) - (this.actualCost || 0);
});

module.exports = mongoose.model('BudgetLine', budgetLineSchema);
