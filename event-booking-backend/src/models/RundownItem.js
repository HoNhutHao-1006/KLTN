const mongoose = require('mongoose');

const rundownItemSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  orderIndex: { type: Number, default: 0 },
  startTime: { type: String, required: true }, // e.g. "18:00"
  durationMinutes: { type: Number, default: 15 },
  endTime: { type: String, default: '' },      // e.g. "18:15"
  content: { type: String, required: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  ownerName: { type: String, default: '' },
  avCue: { type: String, default: '' }, // Cue âm thanh/ánh sáng/LED
  zone: { type: String, default: 'Sân khấu chính' },
  contingencyFallback: { type: String, default: '' }, // Phương án thay thế nếu trễ
  isCompleted: { type: Boolean, default: false },
  notes: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('RundownItem', rundownItemSchema);
