const mongoose = require('mongoose');

const surveySchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  guestId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  guestName: String,
  guestEmail: String,
  npsScore: { type: Number, min: 0, max: 10 },
  overallRating: { type: Number, min: 1, max: 5 },
  categoryRatings: {
    venue: { type: Number, min: 1, max: 5 },
    catering: { type: Number, min: 1, max: 5 },
    program: { type: Number, min: 1, max: 5 },
    staff: { type: Number, min: 1, max: 5 },
    organization: { type: Number, min: 1, max: 5 }
  },
  answers: [{ question: String, answer: String }],
  comments: String,
  improvements: String,
  wouldRecommend: Boolean,
  status: { type: String, enum: ['SENT', 'OPENED', 'COMPLETED', 'EXPIRED'], default: 'SENT' },
  sentAt: Date,
  completedAt: Date,
  reminderSent: { type: Boolean, default: false }
}, { timestamps: true });

surveySchema.index({ eventId: 1 });
surveySchema.index({ status: 1 });

module.exports = mongoose.model('Survey', surveySchema);
