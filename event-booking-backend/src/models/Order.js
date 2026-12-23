const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
    memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
    ticketTierId: { type: mongoose.Schema.Types.ObjectId, ref: 'TicketTier' },
    seatId: { type: mongoose.Schema.Types.ObjectId, ref: 'Seat' },
    seatLabel: String,
    zoneName: String,
    zoneColor: String,
    // Multi-seat support
    seatIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Seat' }],
    seatLabels: [String],
    quantity: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    status: { type: String, enum: ['Held', 'Paid', 'Cancelled', 'CheckedIn'], default: 'Held' },
    qrCode: String,
    holdExpiresAt: Date,
    checkinMethod: { type: String, enum: ['QR', 'FACE', 'MANUAL'], default: 'QR' },
    checkinAt: Date,
    refundAmount: { type: Number, default: 0 },
    refundPercent: { type: Number, default: 0 },
    refundStatus: {
        type: String,
        enum: ['NONE', 'PENDING', 'REFUNDED', 'REJECTED'],
        default: 'NONE'
    },
    refundReason: { type: String, default: '' },
    refundAdminNote: { type: String, default: '' },
    refundBankReference: { type: String, default: '' },
    refundedAt: { type: Date },
    cancelledAt: { type: Date }
}, { timestamps: true });

orderSchema.index({ memberId: 1 });
orderSchema.index({ eventId: 1 });

module.exports = mongoose.model('Order', orderSchema);
