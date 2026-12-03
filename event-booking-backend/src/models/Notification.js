const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['INFO', 'SUCCESS', 'WARNING', 'ERROR', 'RSVP', 'PAYMENT', 'SHIFT', 'RFQ'], default: 'INFO' },
  read: { type: Boolean, default: false },
  channel: { type: String, enum: ['IN_APP', 'EMAIL', 'SMS', 'PUSH'], default: 'IN_APP' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Notification', NotificationSchema);
