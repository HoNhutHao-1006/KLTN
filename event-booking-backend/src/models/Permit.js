const mongoose = require('mongoose');

const permitSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  permitType: {
    type: String,
    required: true,
    enum: [
      'PERFORMANCE_LICENSE', // Biểu diễn nghệ thuật
      'FIRE_SAFETY',         // PCCC
      'SECURITY_ORDER',      // An ninh trật tự
      'MUSIC_COPYRIGHT',     // Bản quyền âm nhạc (VCPMC)
      'EVENT_INSURANCE',     // Bảo hiểm sự kiện
      'ADVERTISING_BANNER',  // Treo băng rôn / quảng cáo
      'OTHER'
    ]
  },
  title: { type: String, required: true },
  authority: { type: String, required: true }, // Cơ quan cấp phép
  submissionDeadline: { type: Date, required: true },
  effectiveDeadline: { type: Date },
  status: {
    type: String,
    enum: ['NOT_SUBMITTED', 'SUBMITTED', 'APPROVED', 'REJECTED', 'EXPIRED'],
    default: 'NOT_SUBMITTED'
  },
  fileUrl: { type: String, default: '' },
  responsiblePerson: { type: String, default: '' },
  notes: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Permit', permitSchema);
