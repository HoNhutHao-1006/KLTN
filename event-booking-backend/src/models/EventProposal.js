const mongoose = require('mongoose');

const statusHistorySchema = new mongoose.Schema({
    fromStatus: { type: String, required: true },
    toStatus: { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    changedByName: { type: String, default: '' },
    changedByRole: { type: String, default: '' },
    changedAt: { type: Date, default: Date.now },
    note: { type: String, default: '' }
}, { _id: false });

const eventProposalSchema = new mongoose.Schema({
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    eventType: { type: String, default: 'Hội thảo / Conference' },
    expectedDate: { type: String, required: true },
    endDate: { type: String }, // Optional end date if multi-day
    expectedLocation: { type: String, required: true },
    budget: { type: Number, default: 0 },
    guestCount: { type: Number, default: 100 },
    contactName: { type: String, default: '' },
    contactPhone: { type: String, default: '' },
    contactEmail: { type: String, default: '' },
    status: { 
        type: String, 
        enum: [
            'DRAFT', 'SUBMITTED', 'REJECTED_BY_ORGANIZER', 'UNDER_REVIEW', 
            'QUOTED', 'REVISION_REQUESTED', 'REJECTED_BY_PARTNER', 'AWAITING_DEPOSIT', 'DEPOSITED_CONFIRMED',
            'ACCEPTED', 'REJECTED', 'CANCELLED', 'EXPIRED',
            // Legacy backwards-compatibility
            'Pending', 'Approved'
        ], 
        default: 'SUBMITTED' 
    },
    reviewNote: { type: String, default: '' },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    
    // Yêu cầu điều chỉnh báo giá từ đối tác (S1)
    revisionCount: { type: Number, default: 0 },
    maxRevisionsAllowed: { type: Number, default: 3 },
    revisionNote: { type: String, default: '' },
    
    // Official quotations created and approved by staff
    quotationPlans: { type: mongoose.Schema.Types.Mixed, default: null },
    quotedAt: { type: Date },
    quotedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    
    // Lưu trữ lịch sử các phiên bản báo giá đã phát hành (S1)
    quotationVersions: [{
        version: { type: Number, required: true },
        quotationPlans: { type: mongoose.Schema.Types.Mixed },
        quotedAt: { type: Date },
        quotedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        reviewNote: { type: String, default: '' },
        revisionNote: { type: String, default: '' },
        requestedAt: { type: Date }
    }],
    
    // Audit Log: Record every single state transition
    statusHistory: [statusHistorySchema]
}, { timestamps: true });

eventProposalSchema.index({ memberId: 1 });
eventProposalSchema.index({ status: 1 });
eventProposalSchema.index({ expectedDate: 1, expectedLocation: 1 });

module.exports = mongoose.model('EventProposal', eventProposalSchema);
