const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
    eventCode: { type: String, unique: true, sparse: true },
    organizerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
    title: { type: String, required: true },
    titleEn: { type: String, default: '' },
    date: { type: String, required: true }, // Format YYYY-MM-DD
    endDate: { type: String },              // Format YYYY-MM-DD
    requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'EventRequest' },
    venueId: { type: mongoose.Schema.Types.ObjectId, ref: 'Location' },
    ownerStaffId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    isOwnProduction: { type: Boolean, default: false }, // Cờ Lumina tự sản xuất (Mục 3)
    ticketModel: { type: String, enum: ['A', 'B', 'C', 'NONE', ''], default: 'A' },
    modelLockedAt: { type: Date },
    goNoGoDecision: {
        decision: { type: String, enum: ['GO', 'NO_GO', 'PENDING'], default: 'PENDING' },
        decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        decidedAt: { type: Date },
        reason: { type: String, default: '' }
    },
    status: { 
        type: String, 
        enum: [
            // 16 BƯỚC CHUẨN QUY TRÌNH LUMINA EMS (SWIMLANE 4 LÀN)
            'SUBMITTED', 'REJECTED_BY_ORGANIZER', 'UNDER_REVIEW', 'QUOTED',
            'REJECTED_BY_PARTNER', 'AWAITING_DEPOSIT', 'DEPOSITED_CONFIRMED',
            'PROCUREMENT_PLACED', 'DETAILED_PLANNING', 'PLAN_PENDING_APPROVAL',
            'PLAN_NEEDS_REVISION', 'PLAN_APPROVED', 'OPERATING',
            'AWAITING_ACCEPTANCE', 'ACCEPTED_BY_PARTNER', 'AWAITING_FINAL_PAYMENT',
            'FULLY_PAID', 'SETTLEMENT_AUDIT', 'SETTLEMENT_PENDING_APPROVAL',
            'SETTLEMENT_APPROVED', 'CLOSED', 'CANCELLED',
            // Tương thích ngược
            'REQUESTED', 'SCREENED', 'REJECTED',
            'PLAN_DRAFT', 'PLAN_PENDING_MANAGER', 'PLAN_APPROVED_INTERNAL', 'PLAN_SENT_CLIENT',
            'CLIENT_APPROVED', 'EXECUTING',
            'READY', 'ONGOING', 'COMPLETED', 'SETTLEMENT',
            'Pending', 'Approved', 'Rejected', 'Locked', 'RevisionRequested'
        ],
        default: 'SUBMITTED' 
    },
    coverImg: String,
    description: { type: String, default: '' },
    location: String,
    venueName: String,
    venueCapacity: { type: Number, default: 0 },
    expectedScale: { type: Number, default: 0 },
    venueCoordinates: {
        latitude: { type: Number, default: 10.7997 },
        longitude: { type: Number, default: 106.6667 }
    },
    eventType: { 
        type: String, 
        // 5 Loại hình sự kiện chuẩn Lumina EMS (Mục 1 & 3): Đại nhạc hội, Concert, Liveshow, Fan meeting, Sự kiện bán vé khác
        enum: ['MUSIC_FESTIVAL', 'CONCERT', 'LIVESHOW', 'FAN_MEETING', 'TICKETING_OTHER', 'PUBLIC', 'PRIVATE', 'OTHER'], 
        default: 'MUSIC_FESTIVAL' 
    },
    type: {
        type: String,
        enum: ['MUSIC_FESTIVAL', 'CONCERT', 'LIVESHOW', 'FAN_MEETING', 'TICKETING_OTHER'],
        default: 'MUSIC_FESTIVAL'
    },
    eventSubType: String,
    ticketingEnabled: { type: Boolean, default: true },
    ticketsSold: { type: Number, default: 0 },
    totalTicketCapacity: { type: Number, default: 0 },

    // Operating Times
    doorsOpenTime: { type: String, default: '17:00' },
    startTime: { type: String, default: '18:00' },
    endTime: { type: String, default: '21:30' },
    teardownEndTime: { type: String, default: '23:30' },

    // Stakeholders & Roles
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    customerName: { type: String, default: '' },
    clientOriginalRfqId: { type: mongoose.Schema.Types.ObjectId, ref: 'RFQ' },
    clientQuotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'RFQQuotation' },
    
    projectLeadId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    creativeLeadId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    productionLeadId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    operationLeadId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    financeLeadId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    liaisonLeadId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    mediaLeadId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // Legacy owner references
    salesOwner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    eventOwner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    accountingOwner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    contractId: { type: mongoose.Schema.Types.ObjectId, ref: 'Contract' },
    contractValue: { type: Number, default: 0 },

    // Financials & Contingency
    budgetTotal: { type: Number, default: 0 },
    contingencyRate: { type: Number, default: 10 }, // 5% - 10%
    contingencyBudget: { type: Number, default: 0 },
    breakEvenPoint: { type: Number, default: 0 },
    estimatedRevenue: { type: Number, default: 0 },
    actualRevenue: { type: Number, default: 0 },
    guestCount: { type: Number, default: 0 },

    // Lifecycle Status Machine
    lifecycleStatus: { 
        type: String, 
        enum: [
            // 16 BƯỚC CHUẨN QUY TRÌNH LUMINA EMS (SWIMLANE 4 LÀN)
            'SUBMITTED', 'REJECTED_BY_ORGANIZER', 'UNDER_REVIEW', 'QUOTED',
            'REJECTED_BY_PARTNER', 'AWAITING_DEPOSIT', 'DEPOSITED_CONFIRMED',
            'PROCUREMENT_PLACED', 'DETAILED_PLANNING', 'PLAN_PENDING_APPROVAL',
            'PLAN_NEEDS_REVISION', 'PLAN_APPROVED', 'OPERATING',
            'AWAITING_ACCEPTANCE', 'ACCEPTED_BY_PARTNER', 'AWAITING_FINAL_PAYMENT',
            'FULLY_PAID', 'SETTLEMENT_AUDIT', 'SETTLEMENT_PENDING_APPROVAL',
            'SETTLEMENT_APPROVED', 'CLOSED', 'CANCELLED',
            // Tương thích ngược
            'REQUESTED', 'SCREENED', 'REJECTED',
            'PLAN_DRAFT', 'PLAN_PENDING_MANAGER', 'PLAN_APPROVED_INTERNAL', 'PLAN_SENT_CLIENT', 'CLIENT_APPROVED',
            'EXECUTING', 'READY', 'ONGOING', 'COMPLETED', 'SETTLEMENT',
            'DRAFT', 'FEASIBILITY_PENDING', 'APPROVAL_PENDING', 'APPROVED', 'LOCKED', 'TICKETING', 'UPCOMING', 'LIVE', 'POSTPONED',
            'LEAD', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'CONTRACT_PENDING', 'CONFIRMED', 'PLANNING', 'PREPARATION', 'IN_PROGRESS'
        ],
        default: 'SUBMITTED' 
    },
    lifecycleHistory: [{
        fromStatus: String,
        toStatus: String,
        changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        reason: String,
        changedAt: { type: Date, default: Date.now }
    }],

    // Readiness & D-day Tracking
    readinessScore: { type: Number, default: 0, min: 0, max: 100 },
    overdueTasksCount: { type: Number, default: 0 },
    priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'], default: 'MEDIUM' },
    completionPercent: { type: Number, default: 0 },
    riskLevel: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'], default: 'LOW' },
    reviewNote: { type: String, default: '' },
    requiresPartnerReapproval: { type: Boolean, default: false },
    partnerReapprovalReason: { type: String, default: '' },
    targetGoals: { type: String, default: '' },
  // Nội dung bài đăng bán vé (JSON: lineup, chương trình, chính sách, lưu ý...) do Nhân viên bán vé soạn
  salesPostContent: { type: String, default: '' },

    // Plan Locking Gate
    isPlanLocked: { type: Boolean, default: false },
    lockedAt: { type: Date },
    lockedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    lockReason: { type: String, default: '' },

    // Target Audience
    targetAudiences: [{
        groupName: { type: String, required: true }, // VIP, Đối tác, Nội bộ, Đại lý, Báo chí, Nghệ sĩ
        expectedCount: { type: Number, default: 0 },
        expectations: String,
        dressCode: String,
        gate: String,
        ticketType: String,
        privileges: String,
        focalPoint: String
    }],

    // Concept & Experience
    concept: {
        theme: { type: String, default: '' },
        keyVisualUrl: { type: String, default: '' },
        colorPalette: [{ type: String }],
        openingMusicCue: { type: String, default: '' },
        mcScriptUrl: { type: String, default: '' },
        giftDescription: { type: String, default: '' },
        interactiveActivities: { type: String, default: '' },
        approvalRound: { type: Number, default: 1 },
        approvalNotes: { type: String, default: '' }
    },

    // Seatmap
    seatMapUrl: { type: String, default: '' },
    seatMapConfig: { type: mongoose.Schema.Types.Mixed },

    // D-1 Checklist (8 items)
    dDayChecklist: [{
        key: { type: String, required: true },
        title: { type: String, required: true },
        isDone: { type: Boolean, default: false },
        checkedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        checkedAt: { type: Date },
        notes: { type: String, default: '' }
    }],

    // ── 10 GIAI ĐOẠN LUMINA EMS & 2 LUỒNG SONG SONG ──
    currentStageIndex: { type: Number, default: 0, min: 0, max: 9 },
    currentStageCode: {
        type: String,
        enum: [
            'STAGE_0_REQUEST',
            'STAGE_1_SCREENING',
            'STAGE_2_PROPOSAL_CONTRACT',
            'STAGE_3_DETAILED_PLAN',
            'STAGE_5_TICKET_LAUNCH',
            'STAGE_6_PRODUCTION_PREP',
            'STAGE_7_SETUP_REHEARSAL',
            'STAGE_8_EVENT_DAY',
            'STAGE_9_POST_EVENT',
            'STAGE_CLOSED'
        ],
        default: 'STAGE_0_REQUEST'
    },

    // Thông tin Báo giá & Hợp đồng (Giai đoạn 2)
    contractSigned: { type: Boolean, default: false },
    contractSignedAt: { type: Date },
    depositConfirmed: { type: Boolean, default: false },
    depositConfirmedAt: { type: Date },
    depositAmount: { type: Number, default: 0 },
    depositConfirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    proposalId: { type: mongoose.Schema.Types.ObjectId, ref: 'EventProposal' },
    partnerReapprovalRequired: { type: Boolean, default: false },
    acceptedByPartner: { type: Boolean, default: false },
    acceptedByPartnerAt: { type: Date },
    acceptedByPartnerSignature: { type: String, default: '' },
    acceptanceFeedback: { type: String, default: '' },
    acceptanceRating: { type: Number, default: 5 },
    finalPaymentConfirmed: { type: Boolean, default: false },
    finalPaymentConfirmedAt: { type: Date },
    finalPaymentAmount: { type: Number, default: 0 },
    finalPaymentConfirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    vendorPayoutAudited: { type: Boolean, default: false },
    vendorPayoutAuditedAt: { type: Date },
    vendorPayoutAuditedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    settlementPreparedAt: { type: Date },
    settlementApprovedAt: { type: Date },
    settlementApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    salesModelSelected: { type: String, enum: ['MODEL_A', 'MODEL_B', 'NONE'], default: 'NONE' },
    sellerTaxId: { type: String, default: '' },
    sellerName: { type: String, default: '' },

    // Luồng Pháp lý song song (Giai đoạn 4: Chạy song song 3 đến 5)
    legalStream: {
        status: { type: String, enum: ['NOT_STARTED', 'IN_PROGRESS', 'APPROVED', 'REJECTED'], default: 'NOT_STARTED' },
        permitNumber: { type: String, default: '' },
        fileUrl: { type: String, default: '' },
        approvedAt: { type: Date },
        approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        notes: { type: String, default: '' }
    },

    // Xác nhận Đủ điều kiện mở bán từ Nhân viên tổ chức (Giai đoạn 5)
    organizerConfirmedLaunch: { type: Boolean, default: false },
    organizerConfirmedAt: { type: Date },
    organizerConfirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    // Luồng Bán vé và theo dõi song song (Giai đoạn 5b: Chạy song song 5 đến 9)
    ticketingSalesStream: {
        status: { type: String, enum: ['NOT_OPEN', 'ACTIVE', 'SLOW_WARNING', 'CLOSED'], default: 'NOT_OPEN' },
        ticketsSold: { type: Number, default: 0 },
        ticketsRevenue: { type: Number, default: 0 },
        refundRequestsCount: { type: Number, default: 0 },
        groupSalesCount: { type: Number, default: 0 },
        salesPacePercent: { type: Number, default: 0 },
        slowSalesAlert: { type: Boolean, default: false },
        slowSalesReason: { type: String, default: '' },
        lastReportedAt: { type: Date },
        lastReportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
    },

    // D-7 Checklist (Giai đoạn 6: 5 hạng mục)
    checklistD7: [{
        key: { type: String, required: true },
        title: { type: String, required: true },
        isDone: { type: Boolean, default: false },
        checkedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        checkedAt: { type: Date },
        notes: { type: String, default: '' }
    }],

    // Go / No-Go Checklist & Quyết định (Giai đoạn 8)
    goNoGoChecklist: [{
        key: { type: String, required: true },
        title: { type: String, required: true },
        isPassed: { type: Boolean, default: false },
        notes: { type: String, default: '' }
    }],
    goNoGoDecision: {
        decision: { type: String, enum: ['PENDING', 'GO', 'NO_GO'], default: 'PENDING' },
        decisionTime: { type: String, default: '14:00' }, // Giờ cố định ngày diễn
        decidedAt: { type: Date },
        decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        notes: { type: String, default: '' }
    },

    // Post-Event Checklist & Bàn giao nghiệm thu (Giai đoạn 9)
    postEvent: {
        materialsReturned: { type: Boolean, default: false },
        mediaAssetsStored: { type: Boolean, default: false },
        costReportFinalized: { type: Boolean, default: false },
        supplierAcceptanceDone: { type: Boolean, default: false },
        surveyCompleted: { type: Boolean, default: false },
        kpiEvaluated: { type: Boolean, default: false },
        lessonsLearned: { type: String, default: '' }
    },

    // Bàn giao mặt bằng & tài sản (Mục 9.2 & Bước 10)
    handoverReport: {
        status: { type: String, enum: ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED'], default: 'NOT_STARTED' },
        notes: { type: String, default: '' },
        photos: [{ type: String }],
        completedAt: { type: Date },
        completedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
    },

    // Nghiệm thu nhà cung cấp (Mục 9.2 & Bước 10)
    supplierAcceptances: [{
        supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'SupplierProfile' },
        supplierName: { type: String, required: true },
        category: { type: String, default: '' },
        status: { type: String, enum: ['PENDING', 'PASSED', 'FAILED'], default: 'PENDING' },
        rating: { type: Number, min: 1, max: 10, default: 10 },
        notes: { type: String, default: '' },
        evaluatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        evaluatedAt: { type: Date }
    }],

    // Đóng sự kiện và khóa dữ liệu chỉ xem (Read-Only)
    isClosedReadOnly: { type: Boolean, default: false },
    closedAt: { type: Date },
    closedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

// ── BẢO VỆ CHẶT CHẼ SỰ KIỆN ĐÃ ĐÓNG (MỤC 11 - BƯỚC 10) ──
// Sau khi Quản lý đóng sự kiện (CLOSED), toàn bộ dữ liệu chuyển Read-only (cấm sửa, cấm xóa)
eventSchema.post('init', function () {
    this._originalStatus = this.lifecycleStatus || this.status;
});

eventSchema.pre('save', function () {
    if (!this.isNew) {
        // Nếu sự kiện đã đóng từ trước và không phải là thao tác đóng trong lần save này
        if (this.isClosedReadOnly && !this.isModified('isClosedReadOnly') && !this.isModified('lifecycleStatus') && !this.isModified('status')) {
            throw new Error('SỰ KIỆN ĐÃ ĐÓNG (CLOSED): Toàn bộ dữ liệu sự kiện đã chuyển sang chế độ Chỉ xem (Read-only). Không được sửa đổi hoặc xóa bất kỳ thông tin nào nữa!');
        }
    }
});

eventSchema.pre(['updateOne', 'findOneAndUpdate'], async function () {
    const docToUpdate = await this.model.findOne(this.getQuery());
    if (docToUpdate && (docToUpdate.lifecycleStatus === 'CLOSED' || docToUpdate.isClosedReadOnly)) {
        const update = this.getUpdate();
        const isClosingTransition = update?.lifecycleStatus === 'CLOSED' || 
                                    update?.status === 'CLOSED' || 
                                    update?.$set?.lifecycleStatus === 'CLOSED' ||
                                    update?.$set?.status === 'CLOSED' ||
                                    update?.$set?.isClosedReadOnly === true;
        if (!isClosingTransition) {
            throw new Error('SỰ KIỆN ĐÃ ĐÓNG (CLOSED): Toàn bộ dữ liệu sự kiện đã chuyển sang chế độ Chỉ xem (Read-only). Không được sửa đổi hoặc xóa bất kỳ thông tin nào nữa!');
        }
    }
});

eventSchema.pre(['deleteOne', 'findOneAndDelete', 'remove'], async function () {
    const docToDelete = await this.model.findOne(this.getQuery());
    if (docToDelete && (docToDelete.lifecycleStatus === 'CLOSED' || docToDelete.isClosedReadOnly)) {
        throw new Error('SỰ KIỆN ĐÃ ĐÓNG (CLOSED): Không thể xóa sự kiện đã đóng!');
    }
});

eventSchema.index({ organizerId: 1 });
eventSchema.index({ status: 1 });
eventSchema.index({ lifecycleStatus: 1 });
eventSchema.index({ date: 1 });
eventSchema.index({ projectLeadId: 1 });

module.exports = mongoose.model('Event', eventSchema);
