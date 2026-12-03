/**
 * SỔ CÁI DÒNG TIỀN VÉ TICKET LEDGER (MỤC 8 & MỤC 11 BƯỚC 8)
 * Nguyên tắc 8: Sổ dòng tiền chỉ THÊM (Append-only), không sửa, không xóa.
 * Mọi thay đổi dữ liệu dòng tiền đều ghi nhật ký kế toán minh bạch.
 */

const mongoose = require('mongoose');

const ticketLedgerSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  ticketTierId: { type: mongoose.Schema.Types.ObjectId, ref: 'TicketTier' },
  
  // Loại bút toán sổ cái
  entryType: {
    type: String,
    enum: [
      'TICKET_SALE',        // Thu tiền bán vé (+)
      'TICKET_REFUND',      // Hoàn tiền trả vé (-)
      'COMMISSION_FEE',     // Hoa hồng bán hộ Lumina
      'PAYOUT_TO_CLIENT',   // Đối soát trả tiền cho khách
      'REFUND_RESERVE'      // Quỹ dự phòng hoàn vé
    ],
    required: true
  },

  // Số tiền ghi sổ (nguyên đồng, âm hoặc dương)
  amount: { type: Number, required: true },
  
  // Số dư lũy kế sau giao dịch
  balanceAfter: { type: Number, required: true },

  // Mô hình bán vé áp dụng (A, B, C)
  model: { type: String, enum: ['A', 'B', 'C'], required: true },

  note: { type: String, default: '' },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now, immutable: true }
}, { timestamps: { createdAt: true, updatedAt: false } }); // Không cho updatedAt

// Chặn tuyệt đối việc chỉnh sửa hoặc xóa dòng tiền đã ghi (Nguyên tắc 8)
ticketLedgerSchema.pre('updateOne', function() {
  throw new Error('Nguyên tắc 8: Sổ dòng tiền vé TicketLedger là bất biến (Append-only). Không được sửa dòng đã ghi!');
});

ticketLedgerSchema.pre('findOneAndUpdate', function() {
  throw new Error('Nguyên tắc 8: Sổ dòng tiền vé TicketLedger là bất biến (Append-only). Không được sửa dòng đã ghi!');
});

ticketLedgerSchema.pre('deleteOne', function() {
  throw new Error('Nguyên tắc 8: Sổ dòng tiền vé TicketLedger là bất biến (Append-only). Không được xóa dữ liệu sổ cái!');
});

ticketLedgerSchema.pre('findOneAndDelete', function() {
  throw new Error('Nguyên tắc 8: Sổ dòng tiền vé TicketLedger là bất biến (Append-only). Không được xóa dữ liệu sổ cái!');
});

module.exports = mongoose.model('TicketLedger', ticketLedgerSchema);

