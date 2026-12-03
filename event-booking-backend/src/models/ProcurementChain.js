/**
 * CHUỖI 8 BƯỚC MUA SẮM VÀ NHÀ CUNG CẤP (MỤC 7 & MỤC 11 BƯỚC 7)
 */

const mongoose = require('mongoose');

// 1. Yêu cầu mua hàng (PurchaseRequest - PR)
const purchaseRequestSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  planId: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan', required: true },
  planItemId: { type: String, required: true }, // Khớp với key của PlanItem
  title: { type: String, required: true },
  items: [{
    name: String,
    quantity: Number,
    estimatedUnitCost: Number,
    estimatedTotal: Number,
    specifications: String
  }],
  totalEstimatedBudget: { type: Number, default: 0 },
  allocatedBudgetLimit: { type: Number, default: 0 }, // Ngân sách tối đa của hạng mục này trong Plan
  reason: { type: String, default: '' },
  status: { type: String, enum: ['DRAFT', 'APPROVED', 'CANCELLED'], default: 'APPROVED' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

// 2. Thư hỏi giá (RFQ)
const rfqSchema = new mongoose.Schema({
  prId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseRequest', required: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  rfqNumber: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  items: [{
    name: String,
    quantity: Number,
    specifications: String
  }],
  supplierIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'SupplierProfile' }],
  deadline: { type: Date, required: true },
  terms: {
    paymentMethod: String,
    deliveryCondition: String,
    qualityStandard: String
  },
  status: { type: String, enum: ['OPEN', 'CLOSED', 'EXPIRED'], default: 'OPEN' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

// 3. Báo giá của Nhà cung cấp (Quotation)
const quotationSchema = new mongoose.Schema({
  rfqId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementRFQ', required: true },
  supplierProfileId: { type: mongoose.Schema.Types.ObjectId, ref: 'SupplierProfile', required: true },
  supplierUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  items: [{
    name: String,
    quantity: Number,
    unitPrice: Number,
    totalPrice: Number,
    notes: String
  }],
  totalAmount: { type: Number, required: true },
  termsOffered: String,
  isLocked: { type: Boolean, default: true }, // Gửi lên là khóa
  status: { type: String, enum: ['SUBMITTED', 'SELECTED', 'REJECTED'], default: 'SUBMITTED' },
  enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  enteredByName: String
}, { timestamps: true });

// 5. Đơn mua hàng (PurchaseOrder - PO)
const purchaseOrderSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  planItemId: { type: String, required: true },
  rfqId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementRFQ' },
  quotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProcurementQuotation', required: true },
  supplierProfileId: { type: mongoose.Schema.Types.ObjectId, ref: 'SupplierProfile', required: true },
  poNumber: { type: String, required: true, unique: true },
  items: [{
    name: String,
    quantity: Number,
    unitPrice: Number,
    totalPrice: Number
  }],
  totalAmount: { type: Number, required: true },
  budgetLimit: { type: Number, required: true }, // Ngân sách kế hoạch
  accountingCheck: { type: Boolean, default: false }, // Kế toán xác nhận nằm trong ngân sách
  accountingCheckedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  accountingCheckedAt: Date,
  status: { 
    type: String, 
    enum: ['PENDING_ACCOUNTANT', 'PENDING_MANAGER', 'APPROVED', 'CONFIRMED', 'HOLD', 'TENTATIVE', 'EXPIRED', 'REJECTED'], 
    default: 'HOLD' 
  },
  // Giữ chỗ tạm thời có hạn 48 giờ trước khi Quản lý duyệt kế hoạch (S2)
  holdExpiresAt: { type: Date },
  holdHours: { type: Number, default: 48 },
  isHoldExpired: { type: Boolean, default: false },
  approvedByManager: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt: Date,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

// 6. Biên bản nhận hàng / nghiệm thu (GoodsReceipt - GR)
const goodsReceiptSchema = new mongoose.Schema({
  poId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseOrder', required: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  supplierProfileId: { type: mongoose.Schema.Types.ObjectId, ref: 'SupplierProfile', required: true },
  grNumber: { type: String, required: true, unique: true },
  itemsReceived: [{
    name: String,
    orderedQuantity: Number,
    actualQuantityReceived: Number,
    passed: Boolean,
    notes: String
  }],
  overallPassed: { type: Boolean, default: true },
  inspectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  inspectedAt: { type: Date, default: Date.now },
  status: { type: String, enum: ['ACCEPTED', 'REJECTED'], default: 'ACCEPTED' }
}, { timestamps: true });

// 7. Hóa đơn nhà cung cấp (VendorInvoice)
const vendorInvoiceSchema = new mongoose.Schema({
  poId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseOrder', required: true },
  grId: { type: mongoose.Schema.Types.ObjectId, ref: 'GoodsReceipt', required: true },
  supplierProfileId: { type: mongoose.Schema.Types.ObjectId, ref: 'SupplierProfile', required: true },
  invoiceNumber: { type: String, required: true },
  legalName: { type: String, required: true }, // Tên pháp lý trên hóa đơn
  taxId: { type: String, required: true },
  totalAmount: { type: Number, required: true },
  matchedGR: { type: Boolean, default: true },
  status: { type: String, enum: ['VERIFIED', 'REJECTED'], default: 'VERIFIED' },
  enteredByAccountant: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

// 8. Đề nghị thanh toán (PaymentRequest)
const paymentRequestSchema = new mongoose.Schema({
  invoiceId: { type: mongoose.Schema.Types.ObjectId, ref: 'VendorInvoice', required: true },
  poId: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseOrder', required: true },
  supplierProfileId: { type: mongoose.Schema.Types.ObjectId, ref: 'SupplierProfile', required: true },
  requestNumber: { type: String, required: true, unique: true },
  amount: { type: Number, required: true },
  
  // Tự động điền từ hồ sơ nhà cung cấp (không cho gõ tay - Mục 7)
  bankAccountSnapshot: {
    bankName: { type: String, required: true },
    accountNumber: { type: String, required: true },
    accountHolderName: { type: String, required: true }
  },

  status: { 
    type: String, 
    enum: ['PENDING_MANAGER', 'APPROVED', 'PAID', 'REJECTED'], 
    default: 'PENDING_MANAGER' 
  },
  createdByAccountant: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedByManager: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt: Date,
  paidAt: Date
}, { timestamps: true });

module.exports = {
  PurchaseRequest: mongoose.models.PurchaseRequest || mongoose.model('PurchaseRequest', purchaseRequestSchema),
  RFQ: mongoose.models.ProcurementRFQ || mongoose.model('ProcurementRFQ', rfqSchema),
  Quotation: mongoose.models.ProcurementQuotation || mongoose.model('ProcurementQuotation', quotationSchema),
  PurchaseOrder: mongoose.models.PurchaseOrder || mongoose.model('PurchaseOrder', purchaseOrderSchema),
  GoodsReceipt: mongoose.models.GoodsReceipt || mongoose.model('GoodsReceipt', goodsReceiptSchema),
  VendorInvoice: mongoose.models.VendorInvoice || mongoose.model('VendorInvoice', vendorInvoiceSchema),
  PaymentRequest: mongoose.models.PaymentRequest || mongoose.model('PaymentRequest', paymentRequestSchema)
};
