const mongoose = require('mongoose');
const Order = require('../models/Order');
const Event = require('../models/Event');
const User = require('../models/User');
const TicketTier = require('../models/TicketTier');
const { Seat } = require('../models/Floorplan');
const RefundRequest = require('../models/RefundRequest');
const TicketLedger = require('../models/TicketLedger');
const LedgerEntry = require('../models/LedgerEntry');
const Transaction = require('../models/Transaction');
const AuditLog = require('../models/AuditLog');
const EventPaymentConfig = require('../models/EventPaymentConfig');
const PartnerPaymentAccount = require('../models/PartnerPaymentAccount');
const PaymentIntent = require('../models/PaymentIntent');

function normalizeRoleUpper(role) {
  return String(role || '').trim().toUpperCase();
}

/**
 * Tính chính sách hoàn vé chuẩn Lumina EMS theo khoảng cách ngày tới sự kiện:
 * - Sự kiện bị hủy/hoãn bởi BTC: Hoàn 100%
 * - Trước ngày diễn >= 7 ngày: Hoàn 100%
 * - Trước ngày diễn từ 3 đến 6 ngày: Hoàn 50% (phí hủy cận ngày 50%)
 * - Sát ngày diễn < 3 ngày (hoặc đã diễn ra): 0% (không đủ điều kiện hoàn tiền)
 */
function calculateRefundPolicyForEvent(event, orderTotalAmount, now = new Date()) {
  const total = Math.max(0, Math.round(Number(orderTotalAmount) || 0));
  const evStatus = String(event?.status || '').toUpperCase();
  const lcStatus = String(event?.lifecycleStatus || '').toUpperCase();
  const isEventCancelled = evStatus === 'CANCELLED' || lcStatus === 'CANCELLED' || evStatus === 'POSTPONED' || lcStatus === 'POSTPONED';

  let daysBeforeEvent = 0;
  if (event?.date) {
    const evDateStr = String(event.date).trim().slice(0, 10);
    const evTime = new Date(`${evDateStr}T00:00:00+07:00`).getTime();
    const todayStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(now);
    const todayTime = new Date(`${todayStr}T00:00:00+07:00`).getTime();
    if (!isNaN(evTime) && !isNaN(todayTime)) {
      daysBeforeEvent = Math.round((evTime - todayTime) / (1000 * 60 * 60 * 24));
    }
  }

  if (isEventCancelled) {
    return {
      eligible: true,
      daysBeforeEvent,
      refundPercent: 100,
      refundAmount: total,
      feeAmount: 0,
      policyCode: 'EVENT_CANCELLED_100',
      policyLabel: 'Sự kiện thay đổi lịch bởi BTC — Hoàn 100% giá trị vé'
    };
  }

  if (daysBeforeEvent >= 7) {
    return {
      eligible: true,
      daysBeforeEvent,
      refundPercent: 100,
      refundAmount: total,
      feeAmount: 0,
      policyCode: 'BEFORE_7_DAYS_100',
      policyLabel: `Trước ngày diễn ${daysBeforeEvent} ngày (≥ 7 ngày) — Hoàn 100%`
    };
  }

  if (daysBeforeEvent >= 3) {
    const refundAmount = Math.round(total * 0.5);
    return {
      eligible: true,
      daysBeforeEvent,
      refundPercent: 50,
      refundAmount,
      feeAmount: Math.max(0, total - refundAmount),
      policyCode: 'BEFORE_3_DAYS_50',
      policyLabel: `Trước ngày diễn ${daysBeforeEvent} ngày (từ 3–6 ngày) — Hoàn 50%`
    };
  }

  return {
    eligible: false,
    daysBeforeEvent,
    refundPercent: 0,
    refundAmount: 0,
    feeAmount: total,
    policyCode: 'UNDER_3_DAYS_0',
    policyLabel: daysBeforeEvent >= 0
      ? `Chỉ còn ${daysBeforeEvent} ngày trước giờ diễn (< 3 ngày) — Không đủ điều kiện hoàn vé theo quy định`
      : 'Sự kiện đã diễn ra — Không áp dụng hoàn vé'
  };
}

/**
 * 1. Xem trước mức tiền được hoàn & điều kiện hoàn vé trước khi khách gửi yêu cầu
 */
async function previewTicketRefund({ orderId }) {
  const order = await Order.findById(orderId);
  if (!order) throw new Error('Không tìm thấy đơn vé.');

  const [event, member] = await Promise.all([
    order.eventId ? Event.findById(order.eventId) : null,
    order.memberId ? User.findById(order.memberId) : null
  ]);

  if (order.status === 'CheckedIn') {
    return {
      orderId: String(order._id),
      eligible: false,
      daysBeforeEvent: 0,
      orderAmount: order.totalAmount,
      refundPercent: 0,
      refundAmount: 0,
      feeAmount: order.totalAmount,
      policyLabel: 'Vé đã soát vào cổng (Checked-in) — Không thể hoàn vé',
      suggestedBankName: member?.bankName || '',
      suggestedBankAccount: member?.bankAccount || '',
      suggestedAccountHolder: (member?.fullname || member?.username || '').toUpperCase()
    };
  }

  if (order.status !== 'Paid') {
    return {
      orderId: String(order._id),
      eligible: false,
      daysBeforeEvent: 0,
      orderAmount: order.totalAmount,
      refundPercent: 0,
      refundAmount: 0,
      feeAmount: 0,
      policyLabel: `Đơn đang ở trạng thái "${order.status}" — Chỉ vé đã thanh toán mới áp dụng hoàn tiền`,
      suggestedBankName: member?.bankName || '',
      suggestedBankAccount: member?.bankAccount || '',
      suggestedAccountHolder: (member?.fullname || member?.username || '').toUpperCase()
    };
  }

  const calc = calculateRefundPolicyForEvent(event, order.totalAmount);
  return {
    orderId: String(order._id),
    eventTitle: event?.title || 'Sự kiện Lumina EMS',
    eventDate: event?.date || '',
    eligible: calc.eligible,
    daysBeforeEvent: calc.daysBeforeEvent,
    orderAmount: order.totalAmount,
    refundPercent: calc.refundPercent,
    refundAmount: calc.refundAmount,
    feeAmount: calc.feeAmount,
    policyLabel: calc.policyLabel,
    suggestedBankName: member?.bankName || '',
    suggestedBankAccount: member?.bankAccount || '',
    suggestedAccountHolder: (member?.fullname || member?.username || '').toUpperCase()
  };
}

/**
 * 2. Khách hàng gửi yêu cầu hoàn vé (lưu vào bảng refundrequests, chờ Kế toán đối chiếu & chuyển khoản hoàn)
 */
async function createCustomerRefundRequest({
  orderId,
  bankName,
  bankAccount,
  accountHolder,
  reason,
  actor = null,
  io = null
}) {
  const order = await Order.findById(orderId);
  if (!order) throw new Error('Không tìm thấy đơn vé cần hoàn.');

  const callerId = actor?._id || actor?.id;
  const callerRole = normalizeRoleUpper(actor?.role);
  if (callerId && callerRole === 'MEMBER' && String(order.memberId) !== String(callerId)) {
    throw new Error('Bạn chỉ được phép gửi yêu cầu hoàn cho vé thuộc tài khoản của chính mình.');
  }

  if (order.status === 'CheckedIn') {
    throw new Error('Vé đã được soát QR check-in vào cổng, không thể yêu cầu hoàn tiền.');
  }
  if (order.status !== 'Paid') {
    throw new Error('Chỉ những vé đã thanh toán thành công mới có thể gửi yêu cầu hoàn tiền.');
  }

  const existingPending = await RefundRequest.findOne({
    orderId: order._id,
    status: { $in: ['Pending', 'Approved'] }
  });
  if (existingPending) {
    throw new Error('Đơn vé này đã có yêu cầu hoàn tiền đang chờ Kế toán xử lý.');
  }

  const cleanBank = String(bankName || '').trim();
  const cleanAcc = String(bankAccount || '').trim();
  const cleanHolder = String(accountHolder || '').trim().toUpperCase();
  const cleanReason = String(reason || '').trim();

  if (!cleanBank || !cleanAcc || !cleanHolder) {
    throw new Error('Vui lòng nhập đầy đủ Tên ngân hàng, Số tài khoản và Tên chủ tài khoản để nhận tiền hoàn.');
  }
  if (cleanReason.length < 5) {
    throw new Error('Vui lòng nhập lý do yêu cầu hoàn vé (tối thiểu 5 ký tự).');
  }

  const event = await Event.findById(order.eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện của đơn vé.');

  const calc = calculateRefundPolicyForEvent(event, order.totalAmount);
  if (!calc.eligible || calc.refundAmount <= 0) {
    throw new Error(calc.policyLabel);
  }

  // Lưu thông tin ngân hàng mặc định cho hồ sơ khách hàng nếu chưa có
  if (order.memberId) {
    try {
      await User.updateOne(
        { _id: order.memberId, $or: [{ bankAccount: { $exists: false } }, { bankAccount: '' }] },
        { $set: { bankName: cleanBank, bankAccount: cleanAcc } }
      );
    } catch (_) {}
  }

  const reqDoc = await RefundRequest.create({
    orderId: order._id,
    eventId: event._id,
    memberId: order.memberId,
    orderAmount: order.totalAmount,
    refundPercent: calc.refundPercent,
    amount: calc.refundAmount,
    feeAmount: calc.feeAmount,
    daysBeforeEvent: calc.daysBeforeEvent,
    policyLabel: calc.policyLabel,
    bankName: cleanBank,
    bankAccount: cleanAcc,
    accountHolder: cleanHolder,
    reason: cleanReason,
    status: 'Pending'
  });

  order.refundStatus = 'PENDING';
  order.refundPercent = calc.refundPercent;
  order.refundReason = cleanReason;
  order.refundAdminNote = '';
  await order.save();

  try {
    await AuditLog.create({
      action: 'REQUEST_TICKET_REFUND',
      entityType: 'RefundRequest',
      entityId: String(reqDoc._id),
      eventId: event._id,
      performedBy: order.memberId,
      performerName: cleanHolder,
      performerRole: 'MEMBER',
      previousState: { orderStatus: 'Paid', refundStatus: 'NONE' },
      newState: {
        refundStatus: 'PENDING',
        refundPercent: calc.refundPercent,
        refundAmount: calc.refundAmount,
        bankName: cleanBank,
        bankAccount: cleanAcc
      },
      reason: cleanReason
    });
  } catch (_) {}

  if (io) {
    io.emit('ticket-refund-requested', {
      requestId: String(reqDoc._id),
      orderId: String(order._id),
      eventId: String(event._id),
      amount: calc.refundAmount
    });
  }

  return reqDoc;
}

/**
 * 3. Khách hàng tự rút lại yêu cầu hoàn vé khi Kế toán chưa xử lý (giữ lại vé đi xem bình thường)
 */
async function withdrawCustomerRefundRequest({ orderId, actor = null }) {
  const order = await Order.findById(orderId);
  if (!order) throw new Error('Không tìm thấy đơn vé.');

  const callerId = actor?._id || actor?.id;
  const callerRole = normalizeRoleUpper(actor?.role);
  if (callerId && callerRole === 'MEMBER' && String(order.memberId) !== String(callerId)) {
    throw new Error('Bạn không có quyền thao tác trên vé của người khác.');
  }

  const pendingReq = await RefundRequest.findOne({ orderId: order._id, status: 'Pending' });
  if (!pendingReq) {
    throw new Error('Không có yêu cầu hoàn vé nào đang ở trạng thái chờ xử lý để rút lại.');
  }

  pendingReq.status = 'Cancelled';
  pendingReq.adminNote = 'Khách hàng tự rút yêu cầu hoàn vé';
  pendingReq.processedAt = new Date();
  await pendingReq.save();

  order.refundStatus = 'NONE';
  order.refundReason = '';
  await order.save();

  return true;
}

/**
 * 4. Kế toán xác nhận ĐÃ CHUYỂN KHOẢN HOÀN TIỀN (APPROVE) hoặc TỪ CHỐI (REJECT)
 * - Chỉ vai trò ACCOUNTANT (hoặc ADMIN hệ thống khi kiểm thử quản trị) được phép xác nhận chi hoàn.
 * - Khi APPROVE:
 *   + Đổi RefundRequest -> Processed, Order -> Cancelled + refundStatus: REFUNDED
 *   + Mở khóa toàn bộ ghế Seat -> available + trả kho TicketTier
 *   + Ghi bút toán ÂM bất biến vào cả LedgerEntry (loai: 'HOAN_VE') và TicketLedger ('TICKET_REFUND')
 *   + Cập nhật doanh thu thuần đối tác (salesModel.service) + ghi AuditLog
 */
async function accountantProcessRefundRequest({
  requestId,
  action,
  bankReference = '',
  adminNote = '',
  actor = null,
  io = null
}) {
  if (!actor || (!actor.id && !actor._id && !actor.role)) {
    throw new Error('Yêu cầu đăng nhập tài khoản Kế toán để xử lý hoàn tiền vé.');
  }

  let actorDoc = null;
  const actorId = actor._id || actor.id;
  if (actorId && mongoose.Types.ObjectId.isValid(String(actorId))) {
    try {
      actorDoc = await User.findById(actorId).lean();
    } catch (_) {}
  }

  const effectiveRole = normalizeRoleUpper(actorDoc?.role || actor.role);
  if (effectiveRole !== 'ACCOUNTANT') {
    throw new Error('Chỉ vai trò Kế toán (ACCOUNTANT) mới có quyền xác nhận chi hoàn tiền hoặc từ chối yêu cầu hoàn vé.');
  }

  const actorName = actorDoc?.fullname || actorDoc?.username || actor.fullname || actor.username || 'Kế toán';
  const normAction = String(action || '').trim().toUpperCase();
  if (!['APPROVE', 'REJECT'].includes(normAction)) {
    throw new Error('Hành động xử lý không hợp lệ (chỉ chấp nhận APPROVE hoặc REJECT).');
  }

  const reqDoc = await RefundRequest.findById(requestId);
  if (!reqDoc) throw new Error('Không tìm thấy yêu cầu hoàn vé.');
  if (reqDoc.status !== 'Pending') {
    throw new Error(`Yêu cầu hoàn vé này đã được xử lý trước đó (Trạng thái: ${reqDoc.status}). Mỗi yêu cầu chỉ xử lý một lần.`);
  }

  const order = await Order.findById(reqDoc.orderId);
  if (!order) throw new Error('Không tìm thấy đơn hàng gốc của yêu cầu hoàn vé.');

  if (normAction === 'REJECT') {
    const cleanNote = String(adminNote || '').trim();
    if (cleanNote.length < 5) {
      throw new Error('Từ chối hoàn vé bắt buộc phải ghi rõ lý do phản hồi cho khách hàng (tối thiểu 5 ký tự).');
    }

    reqDoc.status = 'Rejected';
    reqDoc.adminNote = cleanNote;
    reqDoc.processedBy = actorDoc?._id || (mongoose.Types.ObjectId.isValid(String(actorId)) ? actorId : null);
    reqDoc.processedByName = actorName;
    reqDoc.processedAt = new Date();
    await reqDoc.save();

    order.refundStatus = 'REJECTED';
    order.refundAdminNote = cleanNote;
    await order.save();

    try {
      await AuditLog.create({
        action: 'ACCOUNTANT_REJECT_TICKET_REFUND',
        entityType: 'RefundRequest',
        entityId: String(reqDoc._id),
        eventId: order.eventId,
        performedBy: reqDoc.processedBy,
        performerName: actorName,
        performerRole: effectiveRole,
        previousState: { status: 'Pending' },
        newState: { status: 'Rejected', adminNote: cleanNote },
        reason: cleanNote
      });
    } catch (_) {}

    if (io) {
      io.emit('ticket-refund-updated', {
        requestId: String(reqDoc._id),
        orderId: String(order._id),
        memberId: order.memberId ? String(order.memberId) : '',
        status: 'Rejected'
      });
    }

    return reqDoc;
  }

  // ═══ NHÁNH APPROVE: KẾ TOÁN XÁC NHẬN ĐÃ CHUYỂN KHOẢN HOÀN TIỀN ═══
  if (order.status === 'CheckedIn') {
    throw new Error('Không thể chi hoàn: Vé này đã được soát vào cổng sự kiện!');
  }
  if (order.status !== 'Paid') {
    throw new Error(`Đơn vé không ở trạng thái Đã thanh toán (Hiện tại: ${order.status}).`);
  }

  const now = new Date();
  const cleanRef = String(bankReference || '').trim() || `RF-${String(reqDoc._id).slice(-6).toUpperCase()}`;
  const cleanNote = String(adminNote || '').trim() || `Kế toán đã chuyển khoản hoàn ${reqDoc.refundPercent}% về ${reqDoc.bankName} ${reqDoc.bankAccount}`;

  // Chốt nguyên tử trạng thái RefundRequest (đảm bảo mỗi đơn chỉ chi hoàn đúng 1 lần)
  const claimedReq = await RefundRequest.findOneAndUpdate(
    { _id: reqDoc._id, status: 'Pending' },
    {
      $set: {
        status: 'Processed',
        bankReference: cleanRef,
        adminNote: cleanNote,
        processedBy: actorDoc?._id || (mongoose.Types.ObjectId.isValid(String(actorId)) ? actorId : null),
        processedByName: actorName,
        processedAt: now
      }
    },
    { new: true }
  );
  if (!claimedReq) {
    throw new Error('Yêu cầu hoàn vé vừa được xác nhận ở phiên khác.');
  }

  const refundAmount = Math.round(Number(claimedReq.amount) || 0);

  // 1. Đổi trạng thái Order sang Cancelled + REFUNDED và vô hiệu hóa vé
  order.status = 'Cancelled';
  order.refundStatus = 'REFUNDED';
  order.refundAmount = refundAmount;
  order.refundPercent = claimedReq.refundPercent;
  order.refundAdminNote = cleanNote;
  order.refundBankReference = cleanRef;
  order.refundedAt = now;
  order.cancelledAt = now;
  await order.save();

  // 2. Giải phóng toàn bộ ghế về 'available' & cộng trả kho TicketTier
  const allSeatIds = Array.isArray(order.seatIds) && order.seatIds.length > 0
    ? order.seatIds
    : (order.seatId ? [order.seatId] : []);

  for (const sid of allSeatIds) {
    await Seat.findByIdAndUpdate(sid, {
      $set: { status: 'available', heldBy: null, heldUntil: null }
    });
    if (io) {
      io.emit('seat-updated', {
        seatId: String(sid),
        status: 'available',
        eventId: order.eventId ? String(order.eventId) : ''
      });
    }
  }

  if (order.ticketTierId) {
    await TicketTier.findByIdAndUpdate(order.ticketTierId, {
      $inc: { availableQuantity: order.quantity || 1 }
    });
  }

  // 3. Ghi bút toán ÂM bất biến vào TicketLedger
  const event = await Event.findById(order.eventId);
  try {
    const lastTicketLedger = await TicketLedger.findOne({ eventId: order.eventId }).sort({ createdAt: -1 });
    const prevBal = lastTicketLedger ? Number(lastTicketLedger.balanceAfter || 0) : 0;
    await TicketLedger.create({
      eventId: order.eventId,
      orderId: order._id,
      ticketTierId: order.ticketTierId,
      entryType: 'TICKET_REFUND',
      amount: -refundAmount,
      balanceAfter: prevBal - refundAmount,
      model: event?.ticketModel || 'A',
      note: `Hoàn vé ${claimedReq.refundPercent}% (${cleanRef}) về ${claimedReq.bankName} ${claimedReq.bankAccount}: ${claimedReq.reason}`,
      recordedBy: claimedReq.processedBy
    });
  } catch (_) {}

  // 4. Ghi bút toán ÂM bất biến vào LedgerEntry (loai: 'HOAN_VE') phục vụ đối soát cổng SePay & Kế toán
  try {
    const payIntent = await PaymentIntent.findOne({ orderId: order._id }).sort({ createdAt: -1 }).lean();
    let partnerId = event?.customerId || event?.organizerId || order.memberId;
    if (!partnerId) {
      const evCfg = await EventPaymentConfig.findOne({ eventId: order.eventId }).populate('accountId').lean();
      partnerId = evCfg?.accountId?.partnerId;
    }
    if (!partnerId) {
      const anyAcc = await PartnerPaymentAccount.findOne().lean();
      partnerId = anyAcc?.partnerId || claimedReq.processedBy || order.memberId;
    }

    if (partnerId && order.eventId) {
      await LedgerEntry.create({
        loai: 'HOAN_VE',
        eventId: order.eventId,
        partnerId,
        orderId: order._id,
        intentId: payIntent?._id || undefined,
        soTien: -refundAmount,
        thamChieu: cleanRef,
        trangThaiDoiSoat: 'DA_DOI_SOAT',
        doiSoatBoi: claimedReq.processedBy || undefined,
        doiSoatLuc: now,
        ghiChu: `Hoàn vé ${claimedReq.refundPercent}% đơn #${String(order._id).slice(-6)} cho ${claimedReq.accountHolder} (${claimedReq.bankName} - ${claimedReq.bankAccount})`,
        taoLuc: now
      });
    }
  } catch (_) {}

  // 5. Ghi Transaction hoàn tiền & đồng bộ quyết toán mô hình B/C
  try {
    await Transaction.create({
      orderId: order._id,
      memberId: order.memberId,
      eventId: order.eventId,
      amount: refundAmount,
      currency: 'VND',
      gateway: 'bank_transfer',
      gatewayTransactionId: cleanRef,
      status: 'REFUNDED',
      notes: cleanNote
    });
  } catch (_) {}

  try {
    const salesModelService = require('./salesModel.service');
    if (salesModelService?.onOrderChanged) {
      await salesModelService.onOrderChanged(order);
    }
  } catch (_) {}

  // 6. Ghi Nhật ký kiểm toán AuditLog (ai, lúc nào, số tiền, mã tham chiếu)
  try {
    await AuditLog.create({
      action: 'ACCOUNTANT_CONFIRM_TICKET_REFUND',
      entityType: 'RefundRequest',
      entityId: String(claimedReq._id),
      eventId: order.eventId,
      performedBy: claimedReq.processedBy,
      performerName: actorName,
      performerRole: effectiveRole,
      previousState: { status: 'Pending', orderStatus: 'Paid' },
      newState: {
        status: 'Processed',
        orderStatus: 'Cancelled',
        refundAmount,
        refundPercent: claimedReq.refundPercent,
        bankReference: cleanRef
      },
      reason: cleanNote
    });
  } catch (_) {}

  if (io) {
    io.emit('ticket-refund-updated', {
      requestId: String(claimedReq._id),
      orderId: String(order._id),
      memberId: order.memberId ? String(order.memberId) : '',
      status: 'Processed',
      refundAmount
    });
  }

  return claimedReq;
}

/**
 * 5. Danh sách yêu cầu hoàn vé đầy đủ thông tin (dành cho Kế toán / Quản lý hoặc Khách hàng xem yêu cầu của mình)
 */
async function listTicketRefundRequests({ status = '', eventId = '', memberId = '', actor = null }) {
  const query = {};
  if (status && status !== 'ALL') query.status = status;
  if (eventId) query.eventId = eventId;

  const callerRole = normalizeRoleUpper(actor?.role);
  const callerId = actor?._id || actor?.id;
  if (callerRole === 'MEMBER' && callerId) {
    query.memberId = callerId;
  } else if (memberId) {
    query.memberId = memberId;
  }

  const list = await RefundRequest.find(query).sort({ createdAt: -1 }).limit(200).lean();
  if (list.length === 0) return [];

  const orderIds = [...new Set(list.map(r => String(r.orderId)).filter(Boolean))];
  const eventIds = [...new Set(list.map(r => String(r.eventId)).filter(Boolean))];
  const memberIds = [...new Set(list.map(r => String(r.memberId)).filter(Boolean))];

  const [orders, events, members] = await Promise.all([
    Order.find({ _id: { $in: orderIds } }).lean(),
    Event.find({ _id: { $in: eventIds } }).lean(),
    User.find({ _id: { $in: memberIds } }).lean()
  ]);

  const orderMap = new Map(orders.map(o => [String(o._id), o]));
  const eventMap = new Map(events.map(e => [String(e._id), e]));
  const memberMap = new Map(members.map(u => [String(u._id), u]));

  // Nếu bản ghi cũ chưa lưu eventId trực tiếp thì tra qua order.eventId
  const missingEventIds = orders
    .map(o => String(o.eventId || ''))
    .filter(eid => eid && !eventMap.has(eid));
  if (missingEventIds.length > 0) {
    const extraEvents = await Event.find({ _id: { $in: missingEventIds } }).lean();
    extraEvents.forEach(e => eventMap.set(String(e._id), e));
  }

  return list.map(r => {
    const ord = orderMap.get(String(r.orderId)) || {};
    const ev = eventMap.get(String(r.eventId || ord.eventId || '')) || {};
    const mem = memberMap.get(String(r.memberId)) || {};
    const seatLabels = Array.isArray(ord.seatLabels) && ord.seatLabels.length > 0
      ? ord.seatLabels.join(', ')
      : (ord.seatLabel || 'Tự do');

    return {
      id: String(r._id),
      orderId: String(r.orderId),
      eventId: String(r.eventId || ord.eventId || ''),
      eventTitle: ev.title || 'Sự kiện Lumina EMS',
      eventDate: ev.date || '',
      memberId: String(r.memberId),
      memberName: mem.fullname || mem.username || r.accountHolder || 'Khách hàng',
      memberEmail: mem.email || '',
      zoneName: ord.zoneName || 'Vé tiêu chuẩn',
      seatLabel: seatLabels,
      quantity: ord.quantity || 1,
      orderAmount: r.orderAmount || ord.totalAmount || r.amount,
      refundPercent: r.refundPercent != null ? r.refundPercent : 100,
      amount: r.amount,
      feeAmount: r.feeAmount || 0,
      daysBeforeEvent: r.daysBeforeEvent || 0,
      policyLabel: r.policyLabel || '',
      bankName: r.bankName || '',
      bankAccount: r.bankAccount || '',
      accountHolder: r.accountHolder || '',
      reason: r.reason || '',
      status: r.status,
      bankReference: r.bankReference || '',
      adminNote: r.adminNote || '',
      processedByName: r.processedByName || '',
      processedAt: r.processedAt ? new Date(r.processedAt).toISOString() : '',
      createdAt: r.createdAt ? new Date(r.createdAt).toISOString() : ''
    };
  });
}

const HIGH_VALUE_SINGLE_THRESHOLD = 5000000; // >= 5 triệu VND / đơn lẻ
const HIGH_VALUE_BATCH_THRESHOLD = 20000000; // >= 20 triệu VND / lô chi hoàn

/**
 * KẾ TOÁN XỬ LÝ HOÀN VÉ HÀNG LOẠT THEO LÔ (BATCH PAYOUT / BATCH REJECT)
 * Dùng khi sự kiện phát sinh số lượng lớn yêu cầu hoàn vé hoặc hoàn hàng loạt qua Ủy nhiệm chi lô ngân hàng.
 */
async function accountantBatchProcessRefundRequests({
  requestIds,
  action,
  batchBankReference,
  adminNote,
  actor,
  io
}) {
  const actorId = actor?.id || actor?._id;
  let actorRole = normalizeRoleUpper(actor?.role);
  let actorName = actor?.fullname || actor?.fullName || actor?.username || 'Kế toán';
  let actorDoc = null;

  if (actorId && mongoose.Types.ObjectId.isValid(String(actorId))) {
    actorDoc = await User.findById(actorId).select('role fullname username').lean();
    if (actorDoc) {
      actorRole = normalizeRoleUpper(actorDoc.role) || actorRole;
      actorName = actorDoc.fullname || actorDoc.username || actorName;
    }
  }

  if (actorRole !== 'ACCOUNTANT') {
    throw new Error('Từ chối truy cập: Chỉ vai trò Kế toán mới được phép duyệt chi lô hoàn tiền vé.');
  }

  const uniqueIds = Array.from(
    new Set((Array.isArray(requestIds) ? requestIds : []).map(x => String(x || '').trim()).filter(Boolean))
  );
  if (uniqueIds.length === 0) {
    throw new Error('Danh sách lô hoàn vé đang trống. Vui lòng chọn ít nhất 1 yêu cầu đang chờ chi hoàn.');
  }

  const normAction = String(action || '').trim().toUpperCase();
  if (!['APPROVE', 'REJECT'].includes(normAction)) {
    throw new Error('Hành động xử lý lô không hợp lệ (chỉ chấp nhận APPROVE hoặc REJECT).');
  }

  const pendingDocs = await RefundRequest.find({ _id: { $in: uniqueIds }, status: 'Pending' }).lean();
  if (pendingDocs.length === 0) {
    throw new Error('Không có yêu cầu nào ở trạng thái Chờ chi hoàn trong danh sách đã chọn.');
  }

  const plannedTotalAmount = pendingDocs.reduce((sum, d) => sum + Number(d.amount || 0), 0);
  const maxSingleAmount = pendingDocs.reduce((mx, d) => Math.max(mx, Number(d.amount || 0)), 0);
  const isHighValueBatch =
    plannedTotalAmount >= HIGH_VALUE_BATCH_THRESHOLD || maxSingleAmount >= HIGH_VALUE_SINGLE_THRESHOLD;

  const cleanBatchRef = String(batchBankReference || '').trim();
  if (normAction === 'APPROVE' && !cleanBatchRef) {
    throw new Error('Duyệt chi theo lô bắt buộc nhập Mã lô Ủy nhiệm chi / Mã giao dịch ngân hàng để đối soát sổ cái.');
  }
  if (normAction === 'REJECT' && String(adminNote || '').trim().length < 5) {
    throw new Error('Từ chối hoàn vé theo lô bắt buộc nhập rõ lý do phản hồi cho khách hàng (tối thiểu 5 ký tự).');
  }

  let processedCount = 0;
  let skippedCount = 0;
  let totalAmount = 0;
  const processedIds = [];
  const errors = [];

  for (let i = 0; i < uniqueIds.length; i += 1) {
    const reqId = uniqueIds[i];
    const perItemBankRef =
      normAction === 'APPROVE'
        ? (uniqueIds.length === 1 ? cleanBatchRef : `${cleanBatchRef}-${String(i + 1).padStart(3, '0')}`)
        : '';
    try {
      const doneDoc = await accountantProcessRefundRequest({
        requestId: reqId,
        action: normAction,
        bankReference: perItemBankRef,
        adminNote,
        actor,
        io
      });
      processedCount += 1;
      processedIds.push(String(doneDoc._id));
      if (normAction === 'APPROVE') {
        totalAmount += Number(doneDoc.amount || 0);
      }
    } catch (err) {
      skippedCount += 1;
      errors.push(`#${reqId.slice(-6).toUpperCase()}: ${err.message}`);
    }
  }

  try {
    await AuditLog.create({
      action: normAction === 'APPROVE' ? 'ACCOUNTANT_BATCH_CONFIRM_TICKET_REFUND' : 'ACCOUNTANT_BATCH_REJECT_TICKET_REFUND',
      entityType: 'RefundBatch',
      entityId: cleanBatchRef || `BATCH-${Date.now()}`,
      performedBy: actorDoc?._id || (mongoose.Types.ObjectId.isValid(String(actorId)) ? actorId : undefined),
      performerName: actorName,
      performerRole: actorRole,
      previousState: { requestedCount: uniqueIds.length },
      newState: {
        action: normAction,
        processedCount,
        skippedCount,
        totalAmount,
        batchReference: cleanBatchRef,
        isHighValueBatch
      },
      reason: String(adminNote || '').trim() || `Xử lý lô hoàn vé (${processedCount}/${uniqueIds.length} đơn)`
    });
  } catch (_) {}

  return {
    batchReference: cleanBatchRef || '',
    action: normAction,
    requestedCount: uniqueIds.length,
    processedCount,
    skippedCount,
    totalAmount,
    isHighValueBatch,
    processedIds,
    errors
  };
}

module.exports = {
  HIGH_VALUE_SINGLE_THRESHOLD,
  HIGH_VALUE_BATCH_THRESHOLD,
  calculateRefundPolicyForEvent,
  previewTicketRefund,
  createCustomerRefundRequest,
  withdrawCustomerRefundRequest,
  accountantProcessRefundRequest,
  accountantBatchProcessRefundRequests,
  listTicketRefundRequests
};
