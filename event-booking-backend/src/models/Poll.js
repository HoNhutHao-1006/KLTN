const mongoose = require('mongoose');

const pollSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  question: { type: String, required: true },
  options: [{ 
    optionId: String, 
    text: String, 
    voteCount: { type: Number, default: 0 } 
  }],
  votes: [{ 
    guestId: String, 
    guestName: String, 
    selectedOptionId: String, 
    votedAt: Date 
  }],
  isActive: { type: Boolean, default: true },
  totalVotes: { type: Number, default: 0 },
  result: String,
  status: { type: String, enum: ['DRAFT', 'ACTIVE', 'CLOSED'], default: 'DRAFT' }
}, { timestamps: true });

pollSchema.index({ eventId: 1 });

module.exports = mongoose.model('Poll', pollSchema);
