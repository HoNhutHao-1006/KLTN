const mongoose = require('mongoose');
const deviceSchema = new mongoose.Schema({
  name: { type: String, required: true },
  quantity: { type: Number, default: 0 },
  price: { type: Number, default: 0 },
  image: { type: String, default: '' },
  category: { 
    type: String, 
    enum: ['LED_SCREEN', 'SPEAKER', 'LIGHTING', 'MIXING', 'CAMERA', 'PROJECTOR', 'EFFECTS', 'STAGE', 'OTHER'], 
    default: 'OTHER' 
  },
  setupTime: { type: Number }, // phút
  teardownTime: { type: Number }, // phút
  powerRequirement: { type: String }, // e.g. '2000W'
  weight: { type: Number }, // kg
  dimensions: { type: String }, // e.g. '2x1.5x0.8m'
  transportType: { 
    type: String, 
    enum: ['van', 'truck', 'container', 'manual'], 
    default: 'van' 
  },
  status: { 
    type: String, 
    enum: ['Available', 'In Use', 'Under Maintenance', 'Needs Repair'], 
    default: 'Available' 
  },
  assignedEventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' }
}, { timestamps: true });
module.exports = mongoose.model('Device', deviceSchema);
