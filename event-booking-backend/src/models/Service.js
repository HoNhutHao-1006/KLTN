const mongoose = require('mongoose');
const serviceSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  price: { type: Number, default: 0 },
  category: { 
    type: String, 
    enum: ['STAGE', 'LED', 'SOUND', 'LIGHTING', 'CATERING', 'LIVESTREAM', 'MC', 'PHOTOGRAPHY', 'DECORATION', 'SECURITY', 'OTHER'], 
    default: 'OTHER' 
  },
  setupTime: { type: Number }, // phút - thời gian lắp đặt
  teardownTime: { type: Number }, // phút - thời gian tháo dỡ
  crewRequired: { type: Number }, // số nhân sự cần
  transportVehicles: { type: Number }, // số xe vận chuyển cần
  pricingTiers: [{
    tier: { type: String, enum: ['basic', 'standard', 'premium'] },
    price: { type: Number },
    specs: { type: String }
  }],
  isAvailable: { type: Boolean, default: true },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' } // nhà cung cấp
}, { timestamps: true });
module.exports = mongoose.model('Service', serviceSchema);
