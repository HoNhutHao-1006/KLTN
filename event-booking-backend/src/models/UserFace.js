const mongoose = require('mongoose');

const userFaceSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: false },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: false, index: true },
  // face-api.js Float32Array(128) -> Array<Number> trong MongoDB
  faceDescriptor: {
    type: [Number],
    required: true,
    validate: {
      validator: arr => arr.length === 128,
      message: 'Face descriptor phải có đúng 128 chiều'
    }
  },
  faceDescriptors: {
    type: [[Number]],
    default: []
  },
  quality: { type: Number, min: 0, max: 1, default: 0.8 },
  isActive: { type: Boolean, default: true },
  enrolledAt: { type: Date, default: Date.now }
}, { timestamps: true });

userFaceSchema.index({ eventId: 1, isActive: 1 });
userFaceSchema.index(
  { orderId: 1 },
  { unique: true, partialFilterExpression: { orderId: { $exists: true, $type: 'objectId' } } }
);

module.exports = mongoose.model('UserFace', userFaceSchema);
