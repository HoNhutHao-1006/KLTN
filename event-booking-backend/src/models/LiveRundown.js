const mongoose = require('mongoose');

const liveRundownSchema = new mongoose.Schema({
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    cues: [{
        order: { type: Number, required: true },
        startTime: { type: String, required: true }, // e.g. "18:00"
        durationMinutes: { type: Number, default: 15 },
        activityTitle: { type: String, required: true },
        phase: { type: String, enum: ['PRE_SHOW', 'OPENING', 'KEYNOTE', 'AWARD_CEREMONY', 'TEA_BREAK', 'CLOSING'], default: 'KEYNOTE' },
        picName: { type: String, default: 'Ban Tổ Chức' },
        audioCue: { type: String, default: 'Nhạc nền trang trọng (BGM 01)' },
        lightingCue: { type: String, default: 'Spotlight sân khấu trung tâm' },
        screenCue: { type: String, default: 'Slide Keynote & Visual LED 4K' },
        status: { type: String, enum: ['NOT_STARTED', 'IN_PROGRESS', 'DONE', 'DELAYED'], default: 'NOT_STARTED' },
        actualStartTime: { type: String },
        notes: { type: String }
    }]
}, { timestamps: true });

liveRundownSchema.index({ eventId: 1 });

module.exports = mongoose.model('LiveRundown', liveRundownSchema);
