const mongoose = require('mongoose');

const eventDocumentSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  category: { 
    type: String, 
    enum: ['BRIEF', 'PROPOSAL', 'QUOTATION', 'CONTRACT', 'INVOICE', 'PAYMENT_RECEIPT', 'VENDOR_QUOTATION', 'VENDOR_CONTRACT', 'GUEST_LIST', 'FLOOR_PLAN', 'RUNSHEET', 'SURVEY_REPORT', 'PHOTOS', 'FINAL_REPORT', 'PNL_REPORT', 'OTHER'], 
    required: true 
  },
  title: { type: String, required: true },
  description: String,
  fileUrl: { type: String, required: true },
  fileName: String,
  fileSize: Number,
  mimeType: String,
  version: { type: Number, default: 1 },
  status: { type: String, enum: ['DRAFT', 'ACTIVE', 'ARCHIVED'], default: 'ACTIVE' }
}, { timestamps: true });

eventDocumentSchema.index({ eventId: 1 });
eventDocumentSchema.index({ category: 1 });

module.exports = mongoose.model('EventDocument', eventDocumentSchema);
