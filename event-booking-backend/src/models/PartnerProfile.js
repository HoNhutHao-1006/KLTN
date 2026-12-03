const mongoose = require('mongoose');

const partnerProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  companyName: { type: String, default: 'Đơn vị tổ chức / Đối tác' },
  taxCode: { type: String, default: '' },
  businessType: { type: String, default: 'Event Agency' },
  contactPerson: { type: String, default: '' },
  phone: { type: String, default: '' },
  email: { type: String, default: '' },
  address: { type: String, default: '' },
  // Hồ sơ người bán vé (bắt buộc cho mô hình A/B): pháp nhân hoặc hộ kinh doanh có MST
  legalEntityType: { type: String, enum: ['COMPANY', 'HOUSEHOLD_BUSINESS', 'INDIVIDUAL', ''], default: '' },
  legalRepresentative: { type: String, default: '' },
  representativeTitle: { type: String, default: '' },
  businessLicenseUrl: { type: String, default: '' },
  businessLicenseFileName: { type: String, default: '' },
  verificationStatus: { 
    type: String, 
    enum: ['PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED'], 
    default: 'PENDING' 
  },
  status: { type: String, enum: ['ACTIVE', 'SUSPENDED'], default: 'ACTIVE' }
}, { timestamps: true });

module.exports = mongoose.model('PartnerProfile', partnerProfileSchema);
