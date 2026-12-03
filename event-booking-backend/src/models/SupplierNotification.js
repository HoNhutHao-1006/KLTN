const mongoose = require('mongoose');

// ═══ SUPPLIER NOTIFICATION — Trung tâm thông báo Nhà cung cấp (Yêu cầu 11) ═══
const supplierNotificationSchema = new mongoose.Schema({
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { 
    type: String, 
    enum: [
      'RFQ_INVITED', 
      'RFQ_EXPIRING', 
      'RFQ_SELECTED', 
      'RFQ_REJECTED', 
      'CONTRACT_READY', 
      'DELIVERY_UPDATED',
      'INSPECTION_PASSED',
      'INVOICE_MATCHED',
      'PAYMENT_DISBURSED', 
      'BANK_CONFIRMED', 
      'BANK_REJECTED', 
      'PROFILE_APPROVED', 
      'PROFILE_REJECTED', 
      'CLARIFICATION_ANSWERED'
    ],
    default: 'RFQ_INVITED'
  },
  referenceId: { type: String, default: '' },
  referenceType: { type: String, default: '' },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: true });

supplierNotificationSchema.index({ supplierId: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('SupplierNotification', supplierNotificationSchema);
