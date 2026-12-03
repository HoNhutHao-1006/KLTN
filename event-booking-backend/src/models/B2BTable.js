const mongoose = require('mongoose');

const b2bTableSchema = new mongoose.Schema({
    eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    tableNumber: { type: Number, required: true },
    tableName: { type: String, required: true }, // e.g. "Bàn VIP 01 - Ban Giám Đốc", "Bàn 02 - Khối Đối Tác"
    capacity: { type: Number, default: 10 },
    shape: { type: String, enum: ['ROUND', 'RECTANGULAR', 'THEATER_ROW'], default: 'ROUND' },
    zone: { type: String, enum: ['VIP_STAGE', 'FRONT_ROW', 'MAIN_HALL', 'BALCONY'], default: 'MAIN_HALL' },
    dietaryTag: { type: String, enum: ['STANDARD', 'VEGETARIAN', 'HALAL', 'NO_ALCOHOL'], default: 'STANDARD' },
    assignedGuests: [{
        guestId: { type: String },
        name: { type: String, required: true },
        company: { type: String },
        roleOrTitle: { type: String },
        vipLevel: { type: String, enum: ['VVIP', 'VIP', 'GUEST', 'CREW'], default: 'GUEST' },
        dietary: { type: String },
        seatNumber: { type: Number },
        isCheckedIn: { type: Boolean, default: false }
    }]
}, { timestamps: true });

b2bTableSchema.index({ eventId: 1, tableNumber: 1 });

module.exports = mongoose.model('B2BTable', b2bTableSchema);
