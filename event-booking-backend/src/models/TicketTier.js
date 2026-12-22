const mongoose = require('mongoose');

const ticketTierSchema = new mongoose.Schema({
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    tierName: { type: String, required: true },
    price: { type: Number, required: true },
    originalPrice: { type: Number, default: 0 },
    discountPercent: { type: Number, default: 0 },
    totalQuantity: { type: Number, required: true },
    availableQuantity: { type: Number, required: true },
    reservedQuantity: { type: Number, default: 0 },
    zone: { type: String, default: 'Khu vực tự do' }, // Khu trên sơ đồ
    salePhase: { 
        type: String, 
        enum: ['EARLY_BIRD', 'STANDARD', 'LAST_MINUTE'], 
        default: 'STANDARD' 
    },
    saleStartDate: { type: Date },
    saleEndDate: { type: Date },
    discountRule: { type: String, default: '' },
    discountApproverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    description: { type: String, default: '' }
}, { timestamps: true });

ticketTierSchema.index({ eventId: 1, tierName: 1 });

module.exports = mongoose.model('TicketTier', ticketTierSchema);
