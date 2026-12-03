const mongoose = require('mongoose');

const operationalChecklistSchema = new mongoose.Schema({
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    isDoorOpenApproved: { type: Boolean, default: false },
    approvedBy: { type: String },
    items: [{
        phase: { type: String, enum: ['PHASE_1_SETUP', 'PHASE_2_READINESS', 'PHASE_3_SHOWTIME'], required: true },
        department: { type: String, enum: ['STAGE_TECH', 'AUDIO_LIGHT', 'RECEPTION_SECURITY', 'FB_CATERING', 'MEDIA_LIVE'], required: true },
        taskTitle: { type: String, required: true },
        assigneeName: { type: String, default: 'Đội trưởng bộ phận' },
        isDone: { type: Boolean, default: false },
        isCritical: { type: Boolean, default: true },
        checkedAt: { type: Date }
    }]
}, { timestamps: true });

operationalChecklistSchema.index({ eventId: 1 });

module.exports = mongoose.model('OperationalChecklist', operationalChecklistSchema);
