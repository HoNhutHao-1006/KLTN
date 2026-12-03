const mongoose = require('mongoose');

// Model AuditLog theo tài liệu Lumina EMS (Mục 3 & Mục 10):
// actorId, action, entity, entityId, oldValue, newValue, reason, at
const auditLogSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  action: { type: String, required: true, index: true },
  entity: { type: String, required: true, index: true },
  entityId: { type: String, index: true },
  oldValue: { type: mongoose.Schema.Types.Mixed },
  newValue: { type: mongoose.Schema.Types.Mixed },
  reason: { type: String, required: true },
  at: { type: Date, default: Date.now, index: true },

  // Trường bổ trợ cho tương thích ngược & tra cứu nhanh
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userName: { type: String },
  userRole: { type: String },
  entityType: { type: String },
  approverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approverName: { type: String },
  approverRole: { type: String },
  ipAddress: { type: String, default: '127.0.0.1' },
  metadata: { type: mongoose.Schema.Types.Mixed }
}, { timestamps: true });

// Tự động đồng bộ các trường alias trước khi validate
auditLogSchema.pre('validate', function() {
  if (!this.actorId && this.userId) this.actorId = this.userId;
  if (!this.userId && this.actorId) this.userId = this.actorId;
  if (!this.entity && this.entityType) this.entity = this.entityType;
  if (!this.entity && !this.entityType) this.entity = 'GENERAL';
  if (!this.entityType && this.entity) this.entityType = this.entity;
  if (!this.at) this.at = this.createdAt || new Date();
});

module.exports = mongoose.model('AuditLog', auditLogSchema);
