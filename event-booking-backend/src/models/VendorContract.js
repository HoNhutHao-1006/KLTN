const mongoose = require('mongoose');

const vendorContractSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  vendorName: String,
  contractNumber: String,
  rfqId: { type: mongoose.Schema.Types.ObjectId, ref: 'RFQ' },
  quotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'RFQQuotation' },
  poNumber: String,
  serviceCategory: { 
    type: String, 
    enum: ['VENUE', 'CATERING', 'STAGE', 'AV', 'MC', 'DECORATION', 'PRINTING', 'SECURITY', 'PHOTOGRAPHY', 'LIVESTREAM', 'TRANSPORTATION', 'OTHER'] 
  },
  description: String,
  amount: { type: Number, default: 0 },
  paymentTerms: String,
  paymentSchedule: [{ 
    installment: Number, 
    percentage: Number, 
    amount: Number, 
    dueDate: Date, 
    status: { type: String, enum: ['PENDING', 'PAID', 'OVERDUE'] }, 
    paidDate: Date 
  }],
  deliveryDate: Date,
  deliveryStatus: { type: String, enum: ['NOT_STARTED', 'IN_PROGRESS', 'DELIVERED', 'VERIFIED', 'REJECTED'], default: 'NOT_STARTED' },
  paymentStatus: { type: String, enum: ['UNPAID', 'PARTIAL', 'PAID', 'OVERDUE'], default: 'UNPAID' },

  // Luồng theo dõi đơn hàng 6 bước (Yêu cầu 8): đã đặt → đang giao → bàn giao → nghiệm thu → hóa đơn → đã thanh toán
  orderStage: {
    type: String,
    enum: ['ORDERED', 'IN_DELIVERY', 'DELIVERED', 'INSPECTED', 'INVOICED', 'PAID'],
    default: 'ORDERED'
  },
  deliveryNotes: String,
  actualDeliveryAt: Date,

  // Nghiệm thu hiện trường bởi NV Tổ chức (Goods Receipt)
  goodsReceiptNumber: String,
  goodsReceiptPassed: { type: Boolean, default: false },
  goodsReceiptNotes: String,
  goodsReceiptInspectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  goodsReceiptAt: Date,

  // Gửi hóa đơn gắn với đơn mua (Yêu cầu 9) & 3-Way Matching
  invoiceNumber: String,
  invoiceDate: Date,
  invoicePreTax: Number,
  invoiceVat: Number,
  invoiceTotal: Number,
  invoiceLegalName: String,
  invoiceUrl: String,
  invoiceMatching3Way: { type: String, enum: ['NONE', 'MATCHED', 'DISCREPANCY'], default: 'NONE' },
  invoiceSubmittedAt: Date,

  // Ký số hợp đồng (Yêu cầu 12) - Khóa cứng sau khi ký, ghi IP & timestamp
  isLocked: { type: Boolean, default: false },
  signedBySupplier: { type: Boolean, default: false },
  signedAt: Date,
  signerName: String,
  signerPosition: String,
  signerIp: String,
  signatureCertificate: String,
  qualityRating: Number,
  deliveryRating: Number,
  overallRating: Number,
  reviewNote: String,
  status: { type: String, enum: ['DRAFT', 'SENT', 'ACCEPTED', 'ACTIVE', 'COMPLETED', 'CANCELLED'], default: 'DRAFT' }
}, { timestamps: true });

vendorContractSchema.index({ eventId: 1 });
vendorContractSchema.index({ vendorId: 1 });
vendorContractSchema.index({ status: 1 });

module.exports = mongoose.model('VendorContract', vendorContractSchema);
