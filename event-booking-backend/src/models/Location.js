const mongoose = require('mongoose');
const locationSchema = new mongoose.Schema({
  name: { type: String, required: true },
  address: { type: String },
  capacity: { type: Number },
  dailyRate: { type: Number }, // giá thuê/ngày
  description: { type: String },
  amenities: [{ type: String }],
  images: [{ type: String }],
  logistics: {
    loadingEntrances: { type: Number, default: 1 },
    parkingSpots: { type: Number, default: 0 },
    ceilingHeight: { type: Number }, // mét
    powerCapacity: { type: String }, // e.g. '500kW'
    elevatorCount: { type: Number, default: 0 },
    hasBackstage: { type: Boolean, default: false },
    maxLoadWeight: { type: Number } // tấn - tải trọng sàn
  },
  restrictions: [{ type: String }], // e.g. 'no_pyrotechnics', 'noise_curfew_22h'
  availability: [{
    date: { type: Date },
    status: { type: String, enum: ['available', 'booked', 'maintenance'] },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' }
  }],
  rating: { type: Number, min: 0, max: 5, default: 0 },
  contactPhone: { type: String },
  contactEmail: { type: String }
}, { timestamps: true });
module.exports = mongoose.model('Location', locationSchema);
