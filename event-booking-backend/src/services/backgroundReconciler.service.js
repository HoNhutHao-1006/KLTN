/**
 * Tác vụ nền an toàn khi khởi động lại (Idempotent Background Reconciler)
 * Phù hợp với Render Free (máy chủ có thể ngủ và thức dậy bất kỳ lúc nào):
 * - Sử dụng cập nhật nguyên tử (findOneAndUpdate kèm điều kiện trạng thái) để không bao giờ cộng trả kho vé 2 lần.
 * - Chạy ngay 1 lần sau khi kết nối MongoDB và định kỳ mỗi 60 giây.
 */
const mongoose = require('mongoose');
const { runPaymentExpiryJob } = require('./sepayPayment.service');

let isReconciling = false;

async function reconcileBackgroundTasks(io) {
  if (isReconciling || mongoose.connection.readyState !== 1) return;
  isReconciling = true;

  try {
    const now = new Date();

    // 1. Giải phóng các PaymentIntent SePay hết hạn (nguyên tử)
    await runPaymentExpiryJob();

    // 2. Giải phóng các đơn giữ ghế trực tiếp (Order.status = 'Held' đã quá hạn holdExpiresAt)
    const Order = require('../models/Order');
    const { Seat } = require('../models/Floorplan');
    const TicketTier = require('../models/TicketTier');
    const CaLam = require('../models/CaLam');

    const expiredOrders = await Order.find({
      status: 'Held',
      holdExpiresAt: { $ne: null, $lt: now }
    }).limit(100);

    for (const ord of expiredOrders) {
      const claimed = await Order.findOneAndUpdate(
        { _id: ord._id, status: 'Held' },
        { $set: { status: 'Cancelled', cancelledAt: now } },
        { new: true }
      );
      if (!claimed) continue;

      const seatIds = Array.isArray(claimed.seatIds) && claimed.seatIds.length > 0
        ? claimed.seatIds
        : (claimed.seatId ? [claimed.seatId] : []);

      for (const sid of seatIds) {
        const updatedSeat = await Seat.findOneAndUpdate(
          { _id: sid, status: 'held' },
          { $set: { status: 'available', heldBy: null, heldUntil: null } },
          { new: true }
        );
        if (updatedSeat && io) {
          io.emit('seat-updated', {
            seatId: String(updatedSeat._id),
            status: 'available',
            eventId: updatedSeat.eventId ? String(updatedSeat.eventId) : undefined
          });
        }
      }

      if (claimed.ticketTierId) {
        const qty = claimed.quantity || 1;
        await TicketTier.updateOne(
          { _id: claimed.ticketTierId },
          { $inc: { availableQuantity: qty, reservedQuantity: -qty } }
        );
      }
    }

    // 3. Giải phóng các ghế mồ côi bị kẹt trạng thái 'held' quá hạn heldUntil
    const orphanSeats = await Seat.find({
      status: 'held',
      heldUntil: { $ne: null, $lt: now }
    }).limit(200);

    for (const s of orphanSeats) {
      const freed = await Seat.findOneAndUpdate(
        { _id: s._id, status: 'held', heldUntil: { $lt: now } },
        { $set: { status: 'available', heldBy: null, heldUntil: null } },
        { new: true }
      );
      if (freed && io) {
        io.emit('seat-updated', {
          seatId: String(freed._id),
          status: 'available',
          eventId: freed.eventId ? String(freed.eventId) : undefined
        });
      }
    }

    // 4. Đánh dấu quá hạn các lời mời phân ca đã vượt hạn trả lời (idempotent)
    await CaLam.updateMany(
      { assignmentStatus: 'cho_phan_hoi', hanTraLoi: { $ne: null, $lt: now } },
      { $set: { assignmentStatus: 'qua_han', trangThai: 'qua_han' } }
    );
  } catch (err) {
    console.error('[Background Reconciler Error]:', err.message);
  } finally {
    isReconciling = false;
  }
}

module.exports = { reconcileBackgroundTasks };
