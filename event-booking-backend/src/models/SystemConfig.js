const mongoose = require('mongoose');

const configHistoryItemSchema = new mongoose.Schema({
  oldMinutes: { type: Number, required: true },
  newMinutes: { type: Number, required: true },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  changedByName: { type: String, default: 'Quản trị viên' },
  changedByRole: { type: String, default: 'ADMIN' },
  reason: { type: String, default: '' },
  changedAt: { type: Date, default: Date.now }
}, { _id: false });

const systemConfigSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, index: true },
  numberValue: { type: Number, required: true },
  minMinutes: { type: Number, default: 1 },
  maxMinutes: { type: Number, default: 60 },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  updatedByName: { type: String, default: 'Hệ thống mặc định' },
  updatedByRole: { type: String, default: 'SYSTEM' },
  reason: { type: String, default: 'Giá trị mặc định khi khởi tạo hệ thống' },
  history: { type: [configHistoryItemSchema], default: [] }
}, { timestamps: true });

module.exports = mongoose.model('SystemConfig', systemConfigSchema);
