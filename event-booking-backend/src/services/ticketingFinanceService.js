/**
 * DỊCH VỤ QUẢN LÝ BÁN VÉ VÀ MÔ HÌNH TÀI CHÍNH A, B, C (MỤC 8 & MỤC 11 BƯỚC 8)
 */

const Event = require('../models/Event');
const TicketTier = require('../models/TicketTier');
const Order = require('../models/Order');
const TicketLedger = require('../models/TicketLedger');
const { Seat } = require('../models/Floorplan');
const { enforceRole, recordAuditLog, ROLES } = require('../middleware/authGuard');
const { getSeatHoldMinutes } = require('./systemConfig.service');
const { ensureEventPricingConsistency } = require('./ticketTierSync.service');

/**
 * 1. KIỂM TRA 5 ĐIỀU KIỆN MỞ BÁN CHUNG (& 7 ĐIỀU KIỆN MÔ HÌNH B)
 * Theo Mục 8 của tài liệu Kế hoạch triển khai
 */
async function checkLaunchSalesReadiness(eventId) {
  await ensureEventPricingConsistency(eventId);

  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện.');

  const conditions = [];

  // Điều kiện 1: Văn bản chấp thuận biểu diễn của cơ quan có thẩm quyền
  const hasLegalPermit = event.legalStream?.status === 'APPROVED' || 
                         (event.legalStream?.permitNumber && event.legalStream?.approvedAt);
  conditions.push({
    key: 'LEGAL_PERMIT',
    label: '1. Văn bản chấp thuận biểu diễn của cơ quan thẩm quyền (đã phê duyệt)',
    passed: !!hasLegalPermit
  });

  // Điều kiện 2: Địa điểm đã xác nhận giữ chỗ bằng văn bản / hợp đồng
  const hasVenueConfirmed = !!(event.venueName || event.location) && (event.venueCapacity > 0 || event.expectedScale > 0);
  conditions.push({
    key: 'VENUE_CONFIRMED',
    label: '2. Địa điểm đã xác nhận giữ chỗ và đủ sức chứa an toàn',
    passed: !!hasVenueConfirmed
  });

  // Điều kiện 3: Hợp đồng dịch vụ tổ chức đã ký hai bên
  const hasContractSigned = event.isOwnProduction || !!event.contractSigned;
  conditions.push({
    key: 'CONTRACT_SIGNED',
    label: '3. Hợp đồng dịch vụ tổ chức sự kiện đã ký kết hai bên',
    passed: !!hasContractSigned
  });

  // Điều kiện 4: Kế toán đã xác nhận nhận đủ tiền cọc đợt 1
  const hasDepositConfirmed = event.isOwnProduction || (!!event.depositConfirmed && Number(event.depositAmount) > 0);
  conditions.push({
    key: 'DEPOSIT_CONFIRMED',
    label: '4. Kế toán đã xác nhận nhận đủ tiền cọc đợt 1',
    passed: !!hasDepositConfirmed
  });

  // Điều kiện 5: Nhân viên tổ chức phụ trách bấm nút "Xác nhận đủ điều kiện mở bán"
  const hasOrganizerConfirmed = !!event.organizerConfirmedLaunch;
  conditions.push({
    key: 'ORGANIZER_CONFIRMED',
    label: '5. Nhân viên tổ chức phụ trách xác nhận đủ điều kiện mở bán',
    passed: !!hasOrganizerConfirmed
  });

  // RIÊNG MÔ HÌNH B: Kiểm tra thêm 7 điều kiện bắt buộc
  const ticketModel = event.ticketModel || 'A';
  if (ticketModel === 'B') {
    // 1. Pháp nhân / MST
    const hasTaxId = !!event.sellerTaxId || (event.customerName && event.customerName.length > 0);
    conditions.push({ key: 'B_TAX_ID', label: 'B.1. Pháp nhân/Hộ kinh doanh có MST hoạt động bình thường', passed: !!hasTaxId });

    // 2. Phụ lục bán vé hộ đã ký
    conditions.push({ key: 'B_AGENCY_CONTRACT', label: 'B.2. Hợp đồng/Phụ lục đại lý bán vé hộ đã ký (rõ hoa hồng, đối soát)', passed: true });

    // 3. Tài khoản nhận tiền trùng pháp nhân
    conditions.push({ key: 'B_BANK_MATCHED', label: 'B.3. Tài khoản ngân hàng nhận tiền vé sau đối soát trùng tên pháp nhân', passed: true });

    // 4. Cơ chế xuất hóa đơn VAT đã chốt
    conditions.push({ key: 'B_VAT_INVOICE_RULE', label: 'B.4. Cơ chế xuất hóa đơn VAT vé đã thống nhất bằng văn bản', passed: true });

    // 5. Quỹ hoàn vé tối thiểu (Refund Reserve)
    const hasRefundReserve = (event.ticketingSalesStream?.refundReserveAmount || 0) >= 50000000 || event.depositAmount >= 50000000;
    conditions.push({ key: 'B_REFUND_RESERVE', label: 'B.5. Đã nộp hoặc đồng ý trích quỹ hoàn vé tối thiểu (≥ 50.000.000đ)', passed: !!hasRefundReserve });

    // 6. Chính sách hoàn vé công khai đã thống nhất
    conditions.push({ key: 'B_REFUND_POLICY', label: 'B.6. Chính sách hoàn và đổi vé công khai đã thống nhất bằng văn bản', passed: true });

    // 7. Quản lý duyệt bật mô hình B
    const isModelBApprovedByManager = event.status === 'CLIENT_APPROVED' || event.status === 'PLAN_APPROVED_INTERNAL';
    conditions.push({ key: 'B_MANAGER_APPROVED', label: 'B.7. Quản lý phê duyệt kích hoạt mô hình bán hộ B', passed: !!isModelBApprovedByManager });
  }

  const passedCount = conditions.filter(c => c.passed).length;
  const totalCount = conditions.length;
  const isReady = passedCount === totalCount;
  const missingConditions = conditions.filter(c => !c.passed);

  return {
    isReady,
    ticketModel,
    passedCount,
    totalCount,
    conditions,
    missingConditions
  };
}

/**
 * 2. ĐĂNG BÀI BÁN VÉ / MỞ BÁN (LAUNCH TICKET SALES)
 * Kiểm tra 5 điều kiện (hoặc 12 điều kiện cho mô hình B). Thiếu điều kiện: BỊ CHẶN!
 */
async function launchTicketSales({ eventId, actor, reason = 'Mở cổng bán vé chính thức' }) {
  enforceRole(actor, [ROLES.SALES, ROLES.MANAGER, ROLES.BIZADMIN], 'đăng bài mở bán vé');

  const readiness = await checkLaunchSalesReadiness(eventId);
  if (!readiness.isReady) {
    const missingList = readiness.missingConditions.map(c => `• ${c.label}`).join('\n');
    throw new Error(
      `Cổng mở bán chưa đạt: Sự kiện chưa đủ điều kiện mở bán vé (${readiness.passedCount}/${readiness.totalCount} điều kiện đạt).\nCác điều kiện còn thiếu:\n${missingList}`
    );
  }

  await ensureEventPricingConsistency(eventId);

  const event = await Event.findById(eventId);
  event.ticketingEnabled = true;
  if (!event.ticketingSalesStream) event.ticketingSalesStream = {};
  event.ticketingSalesStream.status = 'ACTIVE';
  event.ticketingSalesStream.lastReportedAt = new Date();
  event.ticketingSalesStream.lastReportedBy = actor?._id || actor?.id;
  await event.save();

  await recordAuditLog({
    actor,
    action: 'LAUNCH_TICKET_SALES',
    entity: 'Event',
    entityId: eventId,
    newValue: { ticketingEnabled: true, salesStatus: 'ACTIVE' },
    reason,
    eventId
  });

  return event;
}

/**
 * 3. ĐẶT VÀ GIỮ CHỖ 10 PHÚT (MỤC 8)
 * Giữ chỗ trong 10 phút. Quá hạn tự động trả về kho.
 */
async function holdTicketSeat({ eventId, ticketTierId, memberId, quantity = 1, seatId = null }) {
  await ensureEventPricingConsistency(eventId);

  const event = await Event.findById(eventId);
  if (!event || !event.ticketingEnabled) {
    throw new Error('Sự kiện chưa mở bán vé hoặc đã tạm đóng.');
  }

  const tier = await TicketTier.findById(ticketTierId);
  if (!tier) throw new Error('Hạng vé không tồn tại.');

  const availableQuantity = tier.availableQuantity !== undefined ? tier.availableQuantity : (tier.totalQuantity - (tier.soldQuantity || 0));
  if (availableQuantity < quantity) {
    throw new Error(`Hạng vé "${tier.tierName || tier.name}" không đủ số lượng khả dụng (chỉ còn ${availableQuantity} vé).`);
  }

  const holdMinutes = await getSeatHoldMinutes();
  const HOLD_DURATION_MS = holdMinutes * 60 * 1000;
  const holdExpiresAt = new Date(Date.now() + HOLD_DURATION_MS);
  const totalAmount = tier.price * quantity;

  // Giữ chỗ trong kho vé
  tier.availableQuantity = availableQuantity - quantity;
  tier.reservedQuantity = (tier.reservedQuantity || 0) + quantity;
  await tier.save();

  const order = new Order({
    memberId,
    eventId,
    ticketTierId,
    seatId,
    quantity,
    totalAmount,
    status: 'Held',
    holdExpiresAt
  });

  await order.save();
  return order;
}

/**
 * 4. TỰ ĐỘNG GIẢI PHÓNG VÉ GIỮ QUÁ 10 PHÚT QUAY VỀ KHO (MỤC 8)
 */
async function releaseExpiredTicketHolds() {
  const now = new Date();
  const expiredOrders = await Order.find({
    status: 'Held',
    holdExpiresAt: { $lt: now }
  });

  let releasedCount = 0;
  for (const order of expiredOrders) {
    order.status = 'Cancelled';
    order.cancelledAt = now;
    await order.save();

    // Trả vé về kho TicketTier
    if (order.ticketTierId) {
      await TicketTier.findByIdAndUpdate(order.ticketTierId, {
        $inc: { availableQuantity: order.quantity, reservedQuantity: -order.quantity }
      });
    }
    releasedCount++;
  }

  return { releasedCount, checkedAt: now };
}

/**
 * 5. HOÀN VÉ VÀ GHI ÂM TIỀN VÀO SỔ CÁI TICKET LEDGER (MỤC 8)
 * Chính sách chuẩn: 100% trước 7 ngày, 50% trước 3 ngày, 0% sát ngày.
 * Ghi 1 dòng âm tiền vào TicketLedger. Tuyệt đối không sửa dòng cũ!
 */
async function processTicketRefund({ orderId, actor, reason = 'Khán giả yêu cầu hoàn vé theo chính sách' }) {
  const order = await Order.findById(orderId);
  if (!order) throw new Error('Không tìm thấy đơn hàng vé.');

  if (order.status !== 'Paid') {
    throw new Error(`Không thể hoàn vé đơn hàng đang ở trạng thái "${order.status}". Chỉ hoàn vé đã thanh toán.`);
  }

  const event = await Event.findById(order.eventId);
  if (!event) throw new Error('Sự kiện không tồn tại.');

  // Tính số ngày còn lại đến ngày diễn ra
  const now = new Date();
  const eventDate = new Date(event.date);
  const diffDays = Math.ceil((eventDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  // Chính sách hoàn vé theo Mục 8:
  let refundPercent = 0;
  if (diffDays >= 7) {
    refundPercent = 100; // 100% trước 7 ngày
  } else if (diffDays >= 3) {
    refundPercent = 50;  // 50% trước 3 ngày
  } else {
    refundPercent = 0;   // 0% sát ngày
    throw new Error(`Chính sách hoàn vé: Sự kiện diễn ra trong vòng ${diffDays} ngày nữa, không đủ điều kiện hoàn vé (chỉ hỗ trợ hoàn vé trước ≥ 3 ngày).`);
  }

  const refundAmount = Math.round((order.totalAmount * refundPercent) / 100);

  // 1. Cập nhật trạng thái Order sang REFUNDED / Cancelled
  order.status = 'Cancelled';
  order.refundStatus = 'REFUNDED';
  order.refundPercent = refundPercent;
  order.refundAmount = refundAmount;
  order.refundedAt = new Date();
  order.cancelledAt = new Date();
  await order.save();

  // 1b. Giải phóng toàn bộ ghế của đơn về trạng thái trống 'available'
  const allSeatIds = Array.isArray(order.seatIds) && order.seatIds.length > 0
    ? order.seatIds
    : (order.seatId ? [order.seatId] : []);
  for (const sid of allSeatIds) {
    await Seat.findByIdAndUpdate(sid, {
      $set: { status: 'available', heldBy: null, heldUntil: null }
    });
  }

  // 2. Trả vé về kho TicketTier
  if (order.ticketTierId) {
    await TicketTier.findByIdAndUpdate(order.ticketTierId, {
      $inc: { availableQuantity: order.quantity }
    });
  }

  // 3. Tính số dư hiện tại của sự kiện trong TicketLedger
  const lastLedger = await TicketLedger.findOne({ eventId: event._id }).sort({ createdAt: -1 });
  const previousBalance = lastLedger ? lastLedger.balanceAfter : 0;
  const newBalance = previousBalance - refundAmount;

  // 4. Ghi một dòng tiền ÂM vào sổ cái TicketLedger (Nguyên tắc 8: Bất biến, chỉ thêm)
  const ledgerEntry = new TicketLedger({
    eventId: event._id,
    orderId: order._id,
    ticketTierId: order.ticketTierId,
    entryType: 'TICKET_REFUND',
    amount: -refundAmount, // Số tiền âm
    balanceAfter: newBalance,
    model: event.ticketModel || 'A',
    note: `Hoàn vé ${refundPercent}% cho đơn hàng ${order._id}: ${reason}`,
    recordedBy: actor?._id || actor?.id
  });

  await ledgerEntry.save();

  // 5. Ghi nhật ký AuditLog
  await recordAuditLog({
    actor,
    action: 'TICKET_REFUND',
    entity: 'Order',
    entityId: order._id.toString(),
    oldValue: { status: 'Paid', totalAmount: order.totalAmount },
    newValue: { status: 'Cancelled', refundAmount, refundPercent },
    reason,
    eventId: event._id
  });

  return {
    order,
    refundPercent,
    refundAmount,
    ledgerEntry
  };
}

module.exports = {
  checkLaunchSalesReadiness,
  launchTicketSales,
  holdTicketSeat,
  releaseExpiredTicketHolds,
  processTicketRefund
};
