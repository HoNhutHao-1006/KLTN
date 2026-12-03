const mongoose = require('mongoose');

const memberProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  fullName: { type: String },
  phone: { type: String },
  address: { type: String, default: '' },
  gender: { type: String, enum: ['MALE', 'FEMALE', 'OTHER'], default: 'OTHER' },
  dob: { type: Date },
  favoriteCategories: [{ type: String }],
  loyaltyPoints: { type: Number, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('MemberProfile', memberProfileSchema);
