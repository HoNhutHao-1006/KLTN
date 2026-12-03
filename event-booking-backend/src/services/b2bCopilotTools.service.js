/**
 * b2bCopilotTools.service.js
 * Bộ 12 công cụ chỉ đọc (Read-only Tools) cho trợ lý đối tác Lumina B2B Copilot.
 *
 * NGUYÊN TẮC CỐ ĐỊNH:
 * 1. Mã tính toàn bộ con số; AI chỉ chọn công cụ và diễn giải kết quả.
 * 2. 100% công cụ CHỈ ĐỌC (không tạo/sửa/xóa bản ghi CSDL).
 * 3. Quyền truy cập kiểm tra nghiêm ngặt ở máy chủ từ phiên đăng nhập (context.user),
 *    TUYỆT ĐỐI không tin partnerId/role do Gemini truyền vào.
 * 4. Đối tác chỉ truy cập được sự kiện của chính mình; tuyệt đối không trả về
 *    giá nhập nhà cung cấp, biên lợi nhuận nội bộ, phân công nhân sự nội bộ,
 *    hoặc dữ liệu của đối tác khác.
 */

const mongoose = require('mongoose');
const { SchemaType } = require('@google/generative-ai');

const Event = require('../models/Event');
const TicketTier = require('../models/TicketTier');
const Order = require('../models/Order');
const Contract = require('../models/Contract');
const Plan = require('../models/Plan');
const EventBudget = require('../models/EventBudget');
const EventSettlement = require('../models/EventSettlement');
const { SeatZone, Seat } = require('../models/Floorplan');
const EventSalesModel = require('../models/salesModel/EventSalesModel');
const SalesModelConfig = require('../models/salesModel/SalesModelConfig');
const SalesLedgerEntry = require('../models/salesModel/SalesLedgerEntry');
const SalesReconciliation = require('../models/salesModel/SalesReconciliation');

// Tái sử dụng hằng số, máy trạng thái và hàm tính sẵn có từ các service nghiệp vụ
const { MODEL_LABELS } = require('./salesModel.service');
const { EVENT_STATUS, EVENT_STATUS_LABELS, ALLOWED_TRANSITIONS } = require('./eventLifecycleEngine');
const { checkVietnamHoliday, isOutdoorEvent } = require('./feasibilityEngine');
const { normalizeRole } = require('../middleware/authGuard');

// ───────────────────────── BẢNG NHÃN TIẾNG VIỆT THUẦN ─────────────────────────
const TOOL_LABELS_VI = {
  getSalesProgress: 'Tiến độ bán vé',
  getSalesBySection: 'Doanh số theo khu vực / hạng vé',
  forecastSales: 'Dự báo bán vé (trung bình trượt)',
  getBreakEven: 'Phân tích điểm hòa vốn',
  getSettlementPreview: 'Tạm tính đối soát theo mô hình A/B/C',
  simulateScenario: 'Mô phỏng kịch bản doanh thu & giá vé',
  comparePlans: 'So sánh các phương án kế hoạch',
  compareWithPastEvents: 'So sánh với sự kiện trước của đối tác',
  getWorkflowStatus: 'Trạng thái quy trình & việc cần làm tiếp',
  getPaymentSchedule: 'Lịch thanh toán hợp đồng',
  getRiskScore: 'Điểm rủi ro sự kiện (có phân rã)',
  getCostVariance: 'Độ lệch dự toán chi phí'
};

const BUDGET_CATEGORY_LABELS_VI = {
  VENUE: 'Địa điểm & Sân bãi',
  CATERING: 'Ẩm thực & Tiệc',
  STAGE: 'Sân khấu & Kết cấu',
  AV: 'Âm thanh, Ánh sáng & Màn hình LED',
  MC: 'Nghệ sĩ & Dẫn chương trình',
  DECORATION: 'Trang trí & Mỹ thuật',
  PRINTING: 'Ấn phẩm & Nhận diện',
  STAFF: 'Điều phối vận hành sự kiện',
  PHOTOGRAPHY: 'Quay chụp & Tư liệu',
  SECURITY: 'An ninh & Y tế hiện trường',
  LIVESTREAM: 'Truyền thông & Phát sóng',
  TRANSPORTATION: 'Vận chuyển & Hậu cần',
  CONTINGENCY: 'Dự phòng phí',
  OTHER: 'Hạng mục khác'
};

const PARTNER_ROLES = new Set(['B2B', 'PARTNER']);
const INTERNAL_VIEW_ROLES = new Set(['ADMIN', 'BIZADMIN', 'BUSINESS_ADMINISTRATOR', 'MANAGER', 'ORGANIZER', 'ACCOUNTANT', 'SALES']);

function nowIso() {
  return new Date().toISOString();
}

function formatVNDateTime(d = new Date()) {
  return new Date(d).toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function toVNDateKey(dateInput) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(dateInput));
}

function roundMoney(n) {
  return Math.round(Number(n) || 0);
}

function roundPct(n, digits = 1) {
  const f = Math.pow(10, digits);
  return Math.round((Number(n) || 0) * f) / f;
}

// ───────────────────────── BƯỚC 2: KIỂM TRA QUYỀN TẠI MÁY CHỦ ─────────────────────────
function resolveSessionActor(sessionUser) {
  if (!sessionUser || (!sessionUser._id && !sessionUser.id)) {
    return null;
  }
  const rawRole = String(sessionUser.role || '').trim();
  const normRole = normalizeRole ? normalizeRole(rawRole) : rawRole.toUpperCase();
  const upperRaw = rawRole.toUpperCase();
  const isPartner = PARTNER_ROLES.has(normRole) || PARTNER_ROLES.has(upperRaw);
  const isInternal = !isPartner && (INTERNAL_VIEW_ROLES.has(normRole) || INTERNAL_VIEW_ROLES.has(upperRaw));
  return {
    id: String(sessionUser._id || sessionUser.id),
    role: normRole || upperRaw,
    rawRole,
    isPartner,
    isInternal,
    name: sessionUser.companyName || sessionUser.fullname || sessionUser.username || 'Đối tác'
  };
}

/**
 * Kiểm tra quyền truy cập sự kiện từ phiên đăng nhập máy chủ.
 * Đối tác B2B chỉ được phép truy cập sự kiện của chính mình (customerId hoặc hợp đồng đứng tên mình).
 */
async function verifyEventAccess(eventId, sessionUser) {
  const actor = resolveSessionActor(sessionUser);
  if (!actor) {
    return {
      allowed: false,
      error: {
        ok: false,
        accessDenied: true,
        code: 'UNAUTHENTICATED',
        message: 'Từ chối truy cập: Vui lòng đăng nhập hợp lệ trước khi tra cứu dữ liệu sự kiện.'
      }
    };
  }

  if (!actor.isPartner && !actor.isInternal) {
    return {
      allowed: false,
      error: {
        ok: false,
        accessDenied: true,
        code: 'FORBIDDEN_ROLE',
        message: 'Từ chối truy cập: Tài khoản hiện tại không có quyền sử dụng trợ lý đối tác B2B.'
      }
    };
  }

  // Nếu không truyền eventId và là đối tác -> tự động chọn sự kiện gần nhất thuộc quyền sở hữu của đối tác đó
  let targetEvent = null;
  if (!eventId || String(eventId).trim() === '') {
    if (actor.isPartner && mongoose.isValidObjectId(actor.id)) {
      const myContracts = await Contract.find({ memberId: actor.id }).select('eventId').lean();
      const contractEventIds = myContracts.map(c => c.eventId).filter(Boolean);
      targetEvent = await Event.findOne({
        $or: [
          { customerId: actor.id },
          ...(contractEventIds.length > 0 ? [{ _id: { $in: contractEventIds } }] : [])
        ]
      }).sort({ updatedAt: -1, createdAt: -1 }).lean();
    }
    if (!targetEvent) {
      return {
        allowed: false,
        error: {
          ok: true,
          enough: false,
          code: 'NO_EVENT_FOUND',
          message: 'Chưa đủ dữ liệu: Tài khoản của bạn hiện chưa có sự kiện nào để tra cứu.'
        }
      };
    }
  } else {
    if (!mongoose.isValidObjectId(String(eventId).trim())) {
      return {
        allowed: false,
        error: {
          ok: false,
          accessDenied: true,
          code: 'INVALID_EVENT_ID',
          message: 'Từ chối truy cập: Mã sự kiện không hợp lệ hoặc bạn không có quyền truy cập.'
        }
      };
    }
    targetEvent = await Event.findById(String(eventId).trim()).lean();
    if (!targetEvent) {
      return {
        allowed: false,
        error: {
          ok: false,
          accessDenied: true,
          code: 'EVENT_NOT_FOUND',
          message: 'Không tìm thấy sự kiện hoặc bạn không có quyền truy cập sự kiện này.'
        }
      };
    }
  }

  // RÀNG BUỘC CỨNG BƯỚC 2: Đối tác chỉ được xem sự kiện của chính mình
  if (actor.isPartner) {
    const directOwner = targetEvent.customerId && String(targetEvent.customerId) === actor.id;
    let contractOwner = false;
    if (!directOwner && mongoose.isValidObjectId(actor.id)) {
      const linkedContract = await Contract.exists({
        eventId: targetEvent._id,
        memberId: actor.id
      });
      contractOwner = Boolean(linkedContract);
    }

    if (!directOwner && !contractOwner) {
      return {
        allowed: false,
        error: {
          ok: false,
          accessDenied: true,
          code: 'FORBIDDEN_OTHER_PARTNER_EVENT',
          message: 'Từ chối truy cập: Bạn không có quyền xem thông tin sự kiện của đối tác khác.'
        }
      };
    }
  }

  return { allowed: true, actor, event: targetEvent };
}

/**
 * Tái sử dụng cách tính dòng tiền sổ cái từ salesModel.service.js (100% chỉ đọc)
 */
function computeLedgerSummaryReadOnly(entries = []) {
  const sum = (type) => entries.filter((e) => e.entryType === type).reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const count = (type) => entries.filter((e) => e.entryType === type).reduce((s, e) => s + (Number(e.quantity) || 0), 0);
  const sales = sum('TICKET_SALE');
  const refunds = sum('TICKET_REFUND');
  const commission = sum('COMMISSION') - sum('COMMISSION_REVERSAL');
  const advances = sum('PAYOUT_ADVANCE');
  const finals = sum('PAYOUT_FINAL');
  const reserveDeposited = sum('RESERVE_DEPOSIT');
  const reserveApplied = sum('RESERVE_APPLIED');
  const reserveReleased = sum('RESERVE_RELEASE');
  const receivableBooked = sum('CUSTOMER_RECEIVABLE');
  const receivableSettled = sum('RECEIVABLE_SETTLED');
  const transferred = advances + finals;
  const held = sales - refunds - commission - transferred + reserveApplied + receivableBooked;
  return {
    ticketsSoldCount: count('TICKET_SALE'),
    refundCount: count('TICKET_REFUND'),
    sales,
    refunds,
    netSales: sales - refunds,
    commission,
    transferred,
    held,
    reserveBalance: reserveDeposited - reserveApplied - reserveReleased,
    receivableBalance: receivableBooked - receivableSettled
  };
}

/**
 * Tái sử dụng phép tính tổng số liệu bán vé và ngân sách đối tác của 1 sự kiện (chỉ đọc)
 */
async function loadEventCoreMetricsReadOnly(event) {
  const eventId = event._id;
  const [tiers, paidOrders, refundedOrders, contract, latestPlan, budgets, salesModelRec, salesCfg] = await Promise.all([
    TicketTier.find({ eventId }).lean(),
    Order.find({ eventId, status: { $in: ['Paid', 'CheckedIn'] } }).lean(),
    Order.find({ eventId, status: 'Cancelled', refundAmount: { $gt: 0 } }).lean(),
    Contract.findOne({ eventId, status: { $ne: 'Cancelled' } }).sort({ createdAt: -1 }).lean(),
    Plan.findOne({ eventId }).sort({ version: -1 }).lean(),
    EventBudget.find({ eventId }).lean(),
    EventSalesModel.findOne({ eventId }).lean(),
    SalesModelConfig.findOne({ key: 'GLOBAL' }).lean()
  ]);

  const tierCapacity = tiers.reduce((s, t) => s + (Number(t.totalQuantity) || 0), 0);
  const totalCapacity = tierCapacity > 0
    ? tierCapacity
    : (Number(event.totalTicketCapacity) || Number(event.venueCapacity) || Number(event.expectedScale) || 0);

  const ordersSoldQty = paidOrders.reduce((s, o) => s + (Number(o.quantity) || 1), 0);
  const ticketsSold = ordersSoldQty > 0 ? ordersSoldQty : (Number(event.ticketsSold) || 0);

  const ordersGross = paidOrders.reduce((s, o) => s + (Number(o.totalAmount) || 0), 0);
  const tierWeightedExpectedGross = tiers.reduce((s, t) => s + (Number(t.price) || 0) * (Number(t.totalQuantity) || 0), 0);
  const avgTierPrice = tierCapacity > 0
    ? tierWeightedExpectedGross / tierCapacity
    : (tiers.length > 0 ? tiers.reduce((s, t) => s + (Number(t.price) || 0), 0) / tiers.length : 0);

  const grossRevenue = ordersGross > 0
    ? ordersGross
    : (ticketsSold > 0 && avgTierPrice > 0 ? roundMoney(ticketsSold * avgTierPrice) : (Number(event.actualRevenue) || 0));

  const avgTicketPrice = ticketsSold > 0 && grossRevenue > 0
    ? roundMoney(grossRevenue / ticketsSold)
    : roundMoney(avgTierPrice);

  const refundAmount = refundedOrders.reduce((s, o) => s + (Number(o.refundAmount) || 0), 0);

  // Tổng chi phí mục tiêu phía đối tác (TUYỆT ĐỐI chỉ dùng giá hợp đồng/dự toán khách hàng, không lấy giá nhập NCC)
  const budgetEstimatedSum = budgets.reduce((s, b) => s + (Number(b.estimatedAmount) || 0), 0);
  const totalTargetCost = roundMoney(
    (contract && Number(contract.totalAmount) > 0 ? Number(contract.totalAmount) : 0) ||
    (latestPlan && Number(latestPlan.totalBudget) > 0 ? Number(latestPlan.totalBudget) : 0) ||
    (budgetEstimatedSum > 0 ? budgetEstimatedSum : 0) ||
    Number(event.contractValue) ||
    Number(event.budgetTotal) ||
    0
  );

  // Xác định mô hình bán vé A / B / C và tỷ lệ hoa hồng
  const rawModel = (salesModelRec && salesModelRec.model) ||
    (event.salesModelSelected === 'MODEL_B' ? 'B' : event.salesModelSelected === 'MODEL_A' ? 'A' : event.ticketModel) ||
    (latestPlan && latestPlan.salesModel) ||
    'A';
  const model = ['A', 'B', 'C'].includes(rawModel) ? rawModel : 'A';

  let commissionRate = 0;
  if (model === 'B') {
    const agencyCond = (salesModelRec?.conditions || []).find(c => c.key === 'AGENCY_CONTRACT');
    if (salesModelRec?.commissionRate != null) commissionRate = Number(salesModelRec.commissionRate);
    else if (agencyCond?.data?.commissionRate != null) commissionRate = Number(agencyCond.data.commissionRate);
    else if (contract?.commissionRate != null) commissionRate = Number(contract.commissionRate);
    else commissionRate = Number(salesCfg?.defaultCommissionRate ?? 10);
  }

  return {
    tiers,
    paidOrders,
    refundedOrders,
    contract,
    latestPlan,
    budgets,
    salesModelRec,
    salesCfg,
    totalCapacity,
    ticketsSold,
    grossRevenue,
    refundAmount,
    netTicketRevenue: Math.max(0, grossRevenue - refundAmount),
    avgTicketPrice,
    tierWeightedExpectedGross,
    totalTargetCost,
    model,
    commissionRate
  };
}

// ═════════════════════════════════════════════════════════════════════════════
// BƯỚC 1: 12 CÔNG CỤ CHỈ ĐỌC (MỖI CÔNG CỤ TRẢ KẾT QUẢ JSON CHUẨN HÓA)
// ═════════════════════════════════════════════════════════════════════════════

/** 1. Tiến độ bán vé tổng thể */
async function getSalesProgress({ eventId } = {}, sessionUser) {
  const access = await verifyEventAccess(eventId, sessionUser);
  if (!access.allowed) return access.error;

  const { event } = access;
  const m = await loadEventCoreMetricsReadOnly(event);
  const calculatedAt = nowIso();

  if (m.totalCapacity <= 0 && m.ticketsSold <= 0 && m.tiers.length === 0) {
    return {
      ok: true,
      enough: false,
      toolName: 'getSalesProgress',
      toolLabel: TOOL_LABELS_VI.getSalesProgress,
      eventId: String(event._id),
      eventTitle: event.title,
      calculatedAt,
      calculatedAtVN: formatVNDateTime(calculatedAt),
      message: 'Chưa đủ dữ liệu bán vé cho sự kiện này.'
    };
  }

  const remainingTickets = Math.max(0, m.totalCapacity - m.ticketsSold);
  const fillRatePct = m.totalCapacity > 0 ? roundPct((m.ticketsSold / m.totalCapacity) * 100, 1) : 0;

  return {
    ok: true,
    enough: true,
    toolName: 'getSalesProgress',
    toolLabel: TOOL_LABELS_VI.getSalesProgress,
    eventId: String(event._id),
    eventTitle: event.title,
    eventDate: event.date,
    calculatedAt,
    calculatedAtVN: formatVNDateTime(calculatedAt),
    ticketsSold: m.ticketsSold,
    totalCapacity: m.totalCapacity,
    remainingTickets,
    fillRatePct,
    grossRevenue: m.grossRevenue,
    refundAmount: m.refundAmount,
    netTicketRevenue: m.netTicketRevenue,
    avgTicketPrice: m.avgTicketPrice,
    paidOrdersCount: m.paidOrders.length
  };
}

/** 2. Doanh số bán vé theo từng khu vực / hạng vé */
async function getSalesBySection({ eventId } = {}, sessionUser) {
  const access = await verifyEventAccess(eventId, sessionUser);
  if (!access.allowed) return access.error;

  const { event } = access;
  const eId = event._id;
  const [tiers, paidOrders, zones, seats] = await Promise.all([
    TicketTier.find({ eventId: eId }).lean(),
    Order.find({ eventId: eId, status: { $in: ['Paid', 'CheckedIn'] } }).lean(),
    SeatZone.find({ eventId: eId }).lean(),
    Seat.find({ eventId: eId }).select('zoneId status').lean()
  ]);

  const calculatedAt = nowIso();
  const sections = [];

  if (tiers.length > 0) {
    const byTierId = new Map();
    for (const o of paidOrders) {
      const key = o.ticketTierId ? String(o.ticketTierId) : (o.zoneName || 'OTHER');
      const cur = byTierId.get(key) || { sold: 0, revenue: 0 };
      cur.sold += Number(o.quantity) || 1;
      cur.revenue += Number(o.totalAmount) || 0;
      byTierId.set(key, cur);
    }

    for (const t of tiers) {
      const tid = String(t._id);
      const stat = byTierId.get(tid) || { sold: 0, revenue: 0 };
      const cap = Number(t.totalQuantity) || 0;
      const availFromTier = t.availableQuantity != null ? Math.max(0, cap - Number(t.availableQuantity)) : 0;
      const sold = Math.max(stat.sold, availFromTier);
      const price = Number(t.price) || 0;
      const revenue = stat.revenue > 0 ? stat.revenue : roundMoney(sold * price);
      const remaining = Math.max(0, cap - sold);
      sections.push({
        sectionName: t.tierName || 'Hạng vé tiêu chuẩn',
        price,
        capacity: cap,
        sold,
        remaining,
        fillRatePct: cap > 0 ? roundPct((sold / cap) * 100, 1) : 0,
        revenue
      });
    }
  } else if (zones.length > 0) {
    for (const z of zones) {
      const zid = String(z._id);
      const zSeats = seats.filter(s => String(s.zoneId) === zid);
      const cap = zSeats.length > 0 ? zSeats.length : (Number(z.rows || 0) * Number(z.seatsPerRow || 0));
      const sold = zSeats.filter(s => s.status === 'booked').length;
      const price = Number(z.price) || 0;
      sections.push({
        sectionName: z.name,
        price,
        capacity: cap,
        sold,
        remaining: Math.max(0, cap - sold),
        fillRatePct: cap > 0 ? roundPct((sold / cap) * 100, 1) : 0,
        revenue: roundMoney(sold * price)
      });
    }
  }

  if (sections.length === 0) {
    return {
      ok: true,
      enough: false,
      toolName: 'getSalesBySection',
      toolLabel: TOOL_LABELS_VI.getSalesBySection,
      eventId: String(eId),
      eventTitle: event.title,
      calculatedAt,
      calculatedAtVN: formatVNDateTime(calculatedAt),
      message: 'Chưa đủ dữ liệu phân khu hoặc hạng vé cho sự kiện này.'
    };
  }

  sections.sort((a, b) => b.revenue - a.revenue || b.fillRatePct - a.fillRatePct);

  return {
    ok: true,
    enough: true,
    toolName: 'getSalesBySection',
    toolLabel: TOOL_LABELS_VI.getSalesBySection,
    eventId: String(eId),
    eventTitle: event.title,
    calculatedAt,
    calculatedAtVN: formatVNDateTime(calculatedAt),
    totalSections: sections.length,
    sections
  };
}

/**
 * 3. Dự báo bán vé bằng trung bình trượt (Moving Average)
 * Quy tắc cứng Bước 1: Thiếu dữ liệu ngày bán thực tế -> trả { enough: false, minDays: N } (tuyệt đối không bịa chuỗi ngày)
 */
async function forecastSales({ eventId, minDays = 3, windowDays = 3 } = {}, sessionUser) {
  const access = await verifyEventAccess(eventId, sessionUser);
  if (!access.allowed) return access.error;

  const { event } = access;
  const requiredMinDays = Math.max(2, Number(minDays) || 3);
  const maWindow = Math.max(2, Number(windowDays) || requiredMinDays);
  const m = await loadEventCoreMetricsReadOnly(event);
  const calculatedAt = nowIso();

  // Gom đơn thực tế đã thanh toán theo từng ngày (múi giờ Việt Nam)
  const dailyMap = new Map();
  for (const o of m.paidOrders) {
    if (!o.createdAt) continue;
    const dKey = toVNDateKey(o.createdAt);
    const cur = dailyMap.get(dKey) || { date: dKey, tickets: 0, revenue: 0 };
    cur.tickets += Number(o.quantity) || 1;
    cur.revenue += Number(o.totalAmount) || 0;
    dailyMap.set(dKey, cur);
  }

  const dailySeries = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  const observedDays = dailySeries.length;

  if (observedDays < requiredMinDays) {
    return {
      ok: true,
      enough: false,
      minDays: requiredMinDays,
      observedDays,
      toolName: 'forecastSales',
      toolLabel: TOOL_LABELS_VI.forecastSales,
      eventId: String(event._id),
      eventTitle: event.title,
      calculatedAt,
      calculatedAtVN: formatVNDateTime(calculatedAt),
      message: `Chưa đủ dữ liệu: Hiện mới có ${observedDays} ngày phát sinh giao dịch vé (cần tối thiểu ${requiredMinDays} ngày để dự báo trung bình trượt).`
    };
  }

  const recentSlice = dailySeries.slice(-maWindow);
  const avgDailyTickets = roundPct(
    recentSlice.reduce((s, d) => s + d.tickets, 0) / recentSlice.length,
    2
  );
  const avgDailyRevenue = roundMoney(
    recentSlice.reduce((s, d) => s + d.revenue, 0) / recentSlice.length
  );

  const eventDateObj = event.date ? new Date(`${event.date}T23:59:59+07:00`) : null;
  const now = new Date();
  const daysRemaining = eventDateObj && !isNaN(eventDateObj.getTime())
    ? Math.max(0, Math.ceil((eventDateObj.getTime() - now.getTime()) / 86400000))
    : 14;

  const remainingCapacity = m.totalCapacity > 0 ? Math.max(0, m.totalCapacity - m.ticketsSold) : Infinity;
  const rawAdditionalTickets = Math.round(avgDailyTickets * daysRemaining);
  const projectedAdditionalTickets = Number.isFinite(remainingCapacity)
    ? Math.min(remainingCapacity, rawAdditionalTickets)
    : rawAdditionalTickets;

  const projectedTotalTickets = m.ticketsSold + projectedAdditionalTickets;
  const unitPriceForProj = m.avgTicketPrice > 0
    ? m.avgTicketPrice
    : (avgDailyTickets > 0 ? roundMoney(avgDailyRevenue / avgDailyTickets) : 0);
  const projectedTotalRevenue = m.grossRevenue + roundMoney(projectedAdditionalTickets * unitPriceForProj);
  const projectedFillRatePct = m.totalCapacity > 0
    ? roundPct((projectedTotalTickets / m.totalCapacity) * 100, 1)
    : null;

  return {
    ok: true,
    enough: true,
    minDays: requiredMinDays,
    observedDays,
    windowDays: recentSlice.length,
    toolName: 'forecastSales',
    toolLabel: TOOL_LABELS_VI.forecastSales,
    eventId: String(event._id),
    eventTitle: event.title,
    eventDate: event.date,
    daysRemaining,
    calculatedAt,
    calculatedAtVN: formatVNDateTime(calculatedAt),
    currentTicketsSold: m.ticketsSold,
    totalCapacity: m.totalCapacity,
    avgDailyTickets,
    avgDailyRevenue,
    projectedAdditionalTickets,
    projectedTotalTickets,
    projectedTotalRevenue,
    projectedFillRatePct,
    dailySeries: dailySeries.slice(-10)
  };
}

/** 4. Tính điểm hòa vốn (Break-even) tái sử dụng công thức chuẩn từ planService & business.engine */
async function getBreakEven({ eventId } = {}, sessionUser) {
  const access = await verifyEventAccess(eventId, sessionUser);
  if (!access.allowed) return access.error;

  const { event } = access;
  const m = await loadEventCoreMetricsReadOnly(event);
  const calculatedAt = nowIso();

  if (m.totalTargetCost <= 0 || m.avgTicketPrice <= 0) {
    return {
      ok: true,
      enough: false,
      toolName: 'getBreakEven',
      toolLabel: TOOL_LABELS_VI.getBreakEven,
      eventId: String(event._id),
      eventTitle: event.title,
      calculatedAt,
      calculatedAtVN: formatVNDateTime(calculatedAt),
      totalTargetCost: m.totalTargetCost,
      avgTicketPrice: m.avgTicketPrice,
      message: 'Chưa đủ dữ liệu: Cần có tổng chi phí mục tiêu/hợp đồng và giá vé bình quân lớn hơn 0 để tính điểm hòa vốn.'
    };
  }

  // Nếu mô hình B (Lumina bán hộ hưởng hoa hồng commissionRate%), doanh thu ròng trên mỗi vé về phía đối tác = avgTicketPrice * (1 - commissionRate/100)
  const effectiveNetPerTicket = m.model === 'B'
    ? Math.max(1, m.avgTicketPrice * (1 - m.commissionRate / 100))
    : m.avgTicketPrice;

  const breakEvenTickets = Math.ceil(m.totalTargetCost / effectiveNetPerTicket);
  const breakEvenGrossRevenue = roundMoney(breakEvenTickets * m.avgTicketPrice);
  const ticketsNeeded = Math.max(0, breakEvenTickets - m.ticketsSold);
  const currentPartnerNetTicketRevenue = m.model === 'B'
    ? roundMoney(m.netTicketRevenue * (1 - m.commissionRate / 100))
    : m.netTicketRevenue;
  const revenueShortfall = Math.max(0, m.totalTargetCost - currentPartnerNetTicketRevenue);
  const breakEvenProgressPct = breakEvenTickets > 0
    ? roundPct(Math.min(100, (m.ticketsSold / breakEvenTickets) * 100), 1)
    : 0;
  const isBreakEvenReached = m.ticketsSold >= breakEvenTickets;
  const exceedsCapacity = m.totalCapacity > 0 && breakEvenTickets > m.totalCapacity;

  return {
    ok: true,
    enough: true,
    toolName: 'getBreakEven',
    toolLabel: TOOL_LABELS_VI.getBreakEven,
    eventId: String(event._id),
    eventTitle: event.title,
    salesModel: m.model,
    commissionRatePct: m.commissionRate,
    calculatedAt,
    calculatedAtVN: formatVNDateTime(calculatedAt),
    totalTargetCost: m.totalTargetCost,
    avgTicketPrice: m.avgTicketPrice,
    effectiveNetPerTicket: roundMoney(effectiveNetPerTicket),
    breakEvenTickets,
    breakEvenGrossRevenue,
    currentTicketsSold: m.ticketsSold,
    totalCapacity: m.totalCapacity,
    ticketsNeeded,
    revenueShortfall,
    breakEvenProgressPct,
    isBreakEvenReached,
    exceedsCapacity,
    formulaText: m.model === 'B'
      ? `Số vé hòa vốn = ceil(Tổng ngân sách ${m.totalTargetCost.toLocaleString('vi-VN')} ₫ / Giá vé ròng sau hoa hồng ${roundMoney(effectiveNetPerTicket).toLocaleString('vi-VN')} ₫) = ${breakEvenTickets} vé`
      : `Số vé hòa vốn = ceil(Tổng ngân sách ${m.totalTargetCost.toLocaleString('vi-VN')} ₫ / Giá vé bình quân ${m.avgTicketPrice.toLocaleString('vi-VN')} ₫) = ${breakEvenTickets} vé`
  };
}

/** 5. Tạm tính đối soát theo mô hình A / B / C (100% chỉ đọc, tái sử dụng công thức salesModel & settlementClosureEngine) */
async function getSettlementPreview({ eventId } = {}, sessionUser) {
  const access = await verifyEventAccess(eventId, sessionUser);
  if (!access.allowed) return access.error;

  const { event } = access;
  const eId = event._id;
  const [m, ledgerEntries, sentRecons, existingSettlement] = await Promise.all([
    loadEventCoreMetricsReadOnly(event),
    SalesLedgerEntry.find({ eventId: eId }).sort({ seq: 1 }).lean(),
    SalesReconciliation.find({ eventId: eId, status: 'SENT_TO_CUSTOMER' }).sort({ periodNo: -1 }).lean(),
    EventSettlement.findOne({ eventId: eId }).lean()
  ]);

  const calculatedAt = nowIso();
  const model = m.model;
  const modelLabel = MODEL_LABELS[model] || `Mô hình ${model}`;
  const ledgerSummary = ledgerEntries.length > 0 ? computeLedgerSummaryReadOnly(ledgerEntries) : null;

  const grossTicketRevenue = ledgerSummary && ledgerSummary.sales > 0 ? ledgerSummary.sales : m.grossRevenue;
  const refundAmount = ledgerSummary ? ledgerSummary.refunds : m.refundAmount;
  const netTicketRevenue = Math.max(0, grossTicketRevenue - refundAmount);

  // Khoản thanh toán hợp đồng dịch vụ tổ chức (nếu có)
  const schedule = m.contract?.paymentSchedule || [];
  const paidScheduleSum = schedule.filter(s => s.status === 'PAID').reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
  const contractTotal = Number(m.contract?.totalAmount || event.contractValue || 0);
  const contractPaid = paidScheduleSum > 0
    ? paidScheduleSum
    : ((event.depositConfirmed ? Number(event.depositAmount || 0) : 0) + (event.finalPaymentConfirmed ? Number(event.finalPaymentAmount || 0) : 0));
  const contractRemaining = Math.max(0, contractTotal - contractPaid);

  let preview = {};
  if (model === 'A') {
    preview = {
      receivingAccountOwner: 'Đối tác (tiền vé vào trực tiếp tài khoản của đối tác)',
      partnerDirectTicketRevenue: netTicketRevenue,
      serviceContractTotal: contractTotal,
      serviceContractPaid: contractPaid,
      serviceContractRemaining: contractRemaining,
      estimatedPartnerNetAfterContract: netTicketRevenue - contractTotal
    };
  } else if (model === 'B') {
    const commissionAmount = roundMoney((netTicketRevenue * m.commissionRate) / 100);
    const alreadyTransferred = ledgerSummary ? ledgerSummary.transferred : 0;
    const netTicketForPartner = Math.max(0, netTicketRevenue - commissionAmount);
    const remainingEscrowPayable = Math.max(0, netTicketForPartner - alreadyTransferred);
    preview = {
      receivingAccountOwner: 'Tài khoản thu hộ tách biệt do Lumina đối soát theo kỳ',
      commissionRatePct: m.commissionRate,
      luminaCommissionAmount: commissionAmount,
      netTicketForPartner,
      alreadyTransferredToPartner: alreadyTransferred,
      remainingEscrowPayableToPartner: remainingEscrowPayable,
      reserveBalance: ledgerSummary ? ledgerSummary.reserveBalance : 0,
      reconciliationCountSent: sentRecons.length
    };
  } else {
    preview = {
      receivingAccountOwner: 'Tài khoản Lumina (mô hình Lumina tự sản xuất)',
      netTicketRevenue,
      settlementStatus: existingSettlement?.status || 'CHƯA QUYẾT TOÁN'
    };
  }

  return {
    ok: true,
    enough: true,
    toolName: 'getSettlementPreview',
    toolLabel: TOOL_LABELS_VI.getSettlementPreview,
    eventId: String(eId),
    eventTitle: event.title,
    calculatedAt,
    calculatedAtVN: formatVNDateTime(calculatedAt),
    salesModel: model,
    salesModelLabel: modelLabel,
    ticketsSold: m.ticketsSold,
    grossTicketRevenue,
    refundAmount,
    netTicketRevenue,
    settlementStatus: existingSettlement?.status || 'TẠM TÍNH TRỰC TUYẾN',
    ...preview
  };
}

/**
 * 6. Mô phỏng kịch bản (What-if) bằng công thức toán học tất định trong mã:
 * Tham số: { discountPct, extraAttendees, salesRateChangePct }
 */
async function simulateScenario(
  { eventId, discountPct = 0, extraAttendees = 0, salesRateChangePct = 0 } = {},
  sessionUser
) {
  const access = await verifyEventAccess(eventId, sessionUser);
  if (!access.allowed) return access.error;

  const { event } = access;
  const m = await loadEventCoreMetricsReadOnly(event);
  const calculatedAt = nowIso();

  const dPct = Math.max(-100, Math.min(90, Number(discountPct) || 0));
  const extra = Math.round(Number(extraAttendees) || 0);
  const ratePct = Math.max(-100, Math.min(300, Number(salesRateChangePct) || 0));

  const baseTickets = m.ticketsSold > 0 ? m.ticketsSold : m.totalCapacity;
  const baseUnitPrice = m.avgTicketPrice;

  if (baseTickets <= 0 || baseUnitPrice <= 0) {
    return {
      ok: true,
      enough: false,
      toolName: 'simulateScenario',
      toolLabel: TOOL_LABELS_VI.simulateScenario,
      eventId: String(event._id),
      eventTitle: event.title,
      calculatedAt,
      calculatedAtVN: formatVNDateTime(calculatedAt),
      message: 'Chưa đủ dữ liệu giá vé hoặc sản lượng cơ sở để chạy mô phỏng kịch bản.'
    };
  }

  // Công thức tất định trong mã:
  // 1) Giá vé bình quân mới = round(Giá vé bình quân hiện tại × (1 - discountPct / 100))
  // 2) Sản lượng vé kịch bản = clamp(round(Sản lượng cơ sở × (1 + salesRateChangePct / 100)) + extraAttendees, 0, totalCapacity)
  // 3) Doanh thu gộp kịch bản = Sản lượng vé kịch bản × Giá vé bình quân mới
  const simulatedUnitPrice = roundMoney(baseUnitPrice * (1 - dPct / 100));
  const rawSimulatedTickets = Math.round(baseTickets * (1 + ratePct / 100)) + extra;
  const simulatedTickets = m.totalCapacity > 0
    ? Math.min(m.totalCapacity, Math.max(0, rawSimulatedTickets))
    : Math.max(0, rawSimulatedTickets);

  const baseGrossRevenue = roundMoney(baseTickets * baseUnitPrice);
  const simulatedGrossRevenue = roundMoney(simulatedTickets * simulatedUnitPrice);
  const revenueDelta = simulatedGrossRevenue - baseGrossRevenue;
  const revenueDeltaPct = baseGrossRevenue > 0 ? roundPct((revenueDelta / baseGrossRevenue) * 100, 2) : 0;

  // Quy đổi theo mô hình A/B và điểm hòa vốn mới
  const effectiveNetUnit = m.model === 'B'
    ? simulatedUnitPrice * (1 - m.commissionRate / 100)
    : simulatedUnitPrice;
  const simulatedPartnerNetRevenue = m.model === 'B'
    ? roundMoney(simulatedGrossRevenue * (1 - m.commissionRate / 100))
    : simulatedGrossRevenue;

  const newBreakEvenTickets = m.totalTargetCost > 0 && effectiveNetUnit > 0
    ? Math.ceil(m.totalTargetCost / effectiveNetUnit)
    : null;
  const ticketsNeededForSameRevenue = simulatedUnitPrice > 0
    ? Math.ceil(baseGrossRevenue / simulatedUnitPrice)
    : null;

  return {
    ok: true,
    enough: true,
    toolName: 'simulateScenario',
    toolLabel: TOOL_LABELS_VI.simulateScenario,
    eventId: String(event._id),
    eventTitle: event.title,
    calculatedAt,
    calculatedAtVN: formatVNDateTime(calculatedAt),
    inputs: {
      discountPct: dPct,
      extraAttendees: extra,
      salesRateChangePct: ratePct
    },
    baseline: {
      baseTickets,
      totalCapacity: m.totalCapacity,
      baseUnitPrice,
      baseGrossRevenue,
      totalTargetCost: m.totalTargetCost
    },
    simulated: {
      simulatedTickets,
      cappedByCapacity: m.totalCapacity > 0 && rawSimulatedTickets > m.totalCapacity,
      simulatedUnitPrice,
      simulatedGrossRevenue,
      simulatedPartnerNetRevenue,
      revenueDelta,
      revenueDeltaPct,
      newBreakEvenTickets,
      reachesBreakEven: newBreakEvenTickets != null ? simulatedTickets >= newBreakEvenTickets : null,
      ticketsNeededForSameRevenue
    },
    formulaText: `Giá mới = ${baseUnitPrice.toLocaleString('vi-VN')} × (1 - ${dPct}%) = ${simulatedUnitPrice.toLocaleString('vi-VN')} ₫; Vé kịch bản = ${simulatedTickets.toLocaleString('vi-VN')} vé; Doanh thu kịch bản = ${simulatedTickets.toLocaleString('vi-VN')} × ${simulatedUnitPrice.toLocaleString('vi-VN')} = ${simulatedGrossRevenue.toLocaleString('vi-VN')} ₫ (Chênh lệch: ${revenueDelta >= 0 ? '+' : ''}${revenueDelta.toLocaleString('vi-VN')} ₫, tức ${revenueDeltaPct >= 0 ? '+' : ''}${revenueDeltaPct}%).`
  };
}

/** 7. So sánh các phương án kế hoạch của sự kiện (ẩn 100% giá nhập NCC, biên lợi nhuận & phân công nội bộ) */
async function comparePlans({ eventId } = {}, sessionUser) {
  const access = await verifyEventAccess(eventId, sessionUser);
  if (!access.allowed) return access.error;

  const { event } = access;
  const plans = await Plan.find({ eventId: event._id }).sort({ version: 1 }).lean();
  const calculatedAt = nowIso();

  if (!plans || plans.length === 0) {
    return {
      ok: true,
      enough: false,
      toolName: 'comparePlans',
      toolLabel: TOOL_LABELS_VI.comparePlans,
      eventId: String(event._id),
      eventTitle: event.title,
      calculatedAt,
      calculatedAtVN: formatVNDateTime(calculatedAt),
      message: 'Chưa đủ dữ liệu: Sự kiện hiện chưa có các phiên bản hoặc phương án kế hoạch để đối chiếu.'
    };
  }

  // Lọc nghiêm ngặt theo quy tắc getClientPlanView của planService.js (chỉ giá trọn gói báo khách, ẩn subTasks/supplier/cost gốc)
  const sanitizedPlans = plans.map((p) => {
    const totalClientBudget = Number(p.totalBudget) ||
      (p.items || []).reduce((s, it) => s + (Number(it.cost) || 0) + (Number(it.contingency) || 0), 0);
    const expectedRevenue = Number(p.financialPlan?.expectedRevenue) ||
      (p.ticketTiers || []).reduce((s, t) => s + (Number(t.price) || 0) * (Number(t.quantity) || 0), 0);
    const totalSeats = (p.ticketTiers || []).reduce((s, t) => s + (Number(t.quantity) || 0), 0);
    const breakEvenTickets = Number(p.financialPlan?.breakEvenTickets) ||
      (totalClientBudget > 0 && expectedRevenue > 0 && totalSeats > 0
        ? Math.ceil(totalClientBudget / (expectedRevenue / totalSeats))
        : 0);

    return {
      planId: String(p._id),
      version: p.version,
      title: p.title,
      status: p.status,
      salesModel: p.salesModel || 'A',
      totalClientPrice: roundMoney(totalClientBudget),
      expectedTicketRevenue: roundMoney(expectedRevenue),
      estimatedNetSurplus: roundMoney(expectedRevenue - totalClientBudget),
      totalPlannedTickets: totalSeats,
      breakEvenTickets,
      itemCount: (p.items || []).length,
      milestoneCount: (p.timeline || []).length
    };
  });

  return {
    ok: true,
    enough: true,
    toolName: 'comparePlans',
    toolLabel: TOOL_LABELS_VI.comparePlans,
    eventId: String(event._id),
    eventTitle: event.title,
    calculatedAt,
    calculatedAtVN: formatVNDateTime(calculatedAt),
    planCount: sanitizedPlans.length,
    plans: sanitizedPlans
  };
}

/** 8. So sánh hiệu quả giữa các sự kiện của chính đối tác (chặn tuyệt đối nếu truyền partnerId của đối tác khác) */
async function compareWithPastEvents({ partnerId } = {}, sessionUser) {
  const actor = resolveSessionActor(sessionUser);
  if (!actor) {
    return {
      ok: false,
      accessDenied: true,
      code: 'UNAUTHENTICATED',
      message: 'Từ chối truy cập: Vui lòng đăng nhập hợp lệ.'
    };
  }

  // RÀNG BUỘC QUYỀN BƯỚC 2: Đối tác không bao giờ được truyền partnerId của người khác
  if (actor.isPartner && partnerId && String(partnerId).trim() !== '' && String(partnerId).trim() !== actor.id) {
    return {
      ok: false,
      accessDenied: true,
      code: 'FORBIDDEN_OTHER_PARTNER',
      message: 'Từ chối truy cập: Bạn không có quyền xem lịch sử sự kiện của đối tác khác.'
    };
  }

  const effectivePartnerId = actor.isPartner ? actor.id : (partnerId || actor.id);
  const calculatedAt = nowIso();

  if (!mongoose.isValidObjectId(String(effectivePartnerId))) {
    return {
      ok: true,
      enough: false,
      toolName: 'compareWithPastEvents',
      toolLabel: TOOL_LABELS_VI.compareWithPastEvents,
      calculatedAt,
      calculatedAtVN: formatVNDateTime(calculatedAt),
      message: 'Chưa đủ dữ liệu lịch sử sự kiện của đối tác.'
    };
  }

  const partnerContracts = await Contract.find({ memberId: effectivePartnerId }).select('eventId totalAmount').lean();
  const contractEventIds = partnerContracts.map(c => c.eventId).filter(Boolean);

  const events = await Event.find({
    $or: [
      { customerId: effectivePartnerId },
      ...(contractEventIds.length > 0 ? [{ _id: { $in: contractEventIds } }] : [])
    ]
  }).sort({ date: -1 }).lean();

  if (events.length < 2) {
    return {
      ok: true,
      enough: false,
      toolName: 'compareWithPastEvents',
      toolLabel: TOOL_LABELS_VI.compareWithPastEvents,
      eventCount: events.length,
      calculatedAt,
      calculatedAtVN: formatVNDateTime(calculatedAt),
      message: `Chưa đủ dữ liệu: Hiện đối tác có ${events.length} sự kiện trên hệ thống (cần tối thiểu 2 sự kiện để so sánh lịch sử).`
    };
  }

  const summaries = [];
  for (const ev of events.slice(0, 8)) {
    const m = await loadEventCoreMetricsReadOnly(ev);
    const fillRatePct = m.totalCapacity > 0 ? roundPct((m.ticketsSold / m.totalCapacity) * 100, 1) : 0;
    const normSt = EVENT_STATUS[ev.lifecycleStatus] || EVENT_STATUS[ev.status] || ev.lifecycleStatus || ev.status;
    summaries.push({
      eventId: String(ev._id),
      title: ev.title,
      date: ev.date,
      statusLabel: EVENT_STATUS_LABELS[normSt] || String(normSt || 'Đang triển khai'),
      ticketsSold: m.ticketsSold,
      totalCapacity: m.totalCapacity,
      fillRatePct,
      grossRevenue: m.grossRevenue,
      totalTargetCost: m.totalTargetCost
    });
  }

  const avgFillRatePct = roundPct(summaries.reduce((s, x) => s + x.fillRatePct, 0) / summaries.length, 1);
  const avgGrossRevenue = roundMoney(summaries.reduce((s, x) => s + x.grossRevenue, 0) / summaries.length);

  return {
    ok: true,
    enough: true,
    toolName: 'compareWithPastEvents',
    toolLabel: TOOL_LABELS_VI.compareWithPastEvents,
    calculatedAt,
    calculatedAtVN: formatVNDateTime(calculatedAt),
    eventCount: summaries.length,
    avgFillRatePct,
    avgGrossRevenue,
    events: summaries
  };
}

/** 9. Trạng thái quy trình hiện tại, việc cần làm tiếp & bên chịu trách nhiệm (tái sử dụng eventLifecycleEngine) */
async function getWorkflowStatus({ eventId } = {}, sessionUser) {
  const access = await verifyEventAccess(eventId, sessionUser);
  if (!access.allowed) return access.error;

  const { event } = access;
  const calculatedAt = nowIso();

  const rawStatus = event.lifecycleStatus || event.status || 'SUBMITTED';
  const normalizedCode = EVENT_STATUS[rawStatus] || rawStatus;
  const statusLabel = EVENT_STATUS_LABELS[normalizedCode] || rawStatus;
  const nextCodes = ALLOWED_TRANSITIONS[normalizedCode] || [];
  const nextValidSteps = nextCodes
    .filter(c => c !== EVENT_STATUS.CANCELLED)
    .map(c => ({ code: c, label: EVENT_STATUS_LABELS[c] || c }));

  // Xác định việc cần làm tiếp theo và bên chịu trách nhiệm theo đúng Swimlane 4 làn của eventLifecycleEngine
  const WORKFLOW_GUIDANCE = {
    SUBMITTED: {
      nextAction: 'Tiếp nhận và thẩm định yêu cầu tổ chức sự kiện của đối tác',
      responsibleParty: 'Nhân viên tổ chức (Lumina)',
      suggestedScreen: 'dashboard'
    },
    UNDER_REVIEW: {
      nextAction: 'Lập kế hoạch sơ bộ và gửi 3 phương án báo giá cho đối tác',
      responsibleParty: 'Nhân viên tổ chức (Lumina)',
      suggestedScreen: 'quotations'
    },
    QUOTED: {
      nextAction: 'Xem xét kế hoạch / báo giá, chọn phương án phù hợp và ký xác nhận hợp đồng',
      responsibleParty: 'Đối tác (Khách hàng)',
      suggestedScreen: 'quotations'
    },
    AWAITING_DEPOSIT: {
      nextAction: 'Thực hiện thanh toán khoản đặt cọc và xác nhận chứng từ cọc trên hệ thống',
      responsibleParty: 'Đối tác thanh toán • Kế toán Lumina xác nhận',
      suggestedScreen: 'contracts'
    },
    DEPOSITED_CONFIRMED: {
      nextAction: 'Triển khai đặt sân bãi, thiết bị và hoàn thiện kế hoạch tổ chức chi tiết',
      responsibleParty: 'Nhân viên tổ chức (Lumina)',
      suggestedScreen: 'milestones'
    },
    PROCUREMENT_PLACED: {
      nextAction: 'Hoàn thiện bảng kế hoạch chi tiết trình Quản lý phê duyệt',
      responsibleParty: 'Nhân viên tổ chức (Lumina)',
      suggestedScreen: 'milestones'
    },
    DETAILED_PLANNING: {
      nextAction: 'Hoàn tất các mốc chi tiết và trình Ban Quản lý phê duyệt',
      responsibleParty: 'Nhân viên tổ chức (Lumina)',
      suggestedScreen: 'milestones'
    },
    PLAN_PENDING_APPROVAL: {
      nextAction: 'Thẩm định và phê duyệt kế hoạch tổ chức chi tiết',
      responsibleParty: 'Ban Quản lý (Lumina)',
      suggestedScreen: 'milestones'
    },
    PLAN_NEEDS_REVISION: {
      nextAction: 'Điều chỉnh lại kế hoạch tổ chức theo yêu cầu rà soát',
      responsibleParty: 'Nhân viên tổ chức (Lumina)',
      suggestedScreen: 'milestones'
    },
    PLAN_APPROVED: {
      nextAction: 'Hoàn tất điều kiện mở bán vé và vận hành hiện trường sự kiện',
      responsibleParty: 'Nhân viên tổ chức (Lumina)',
      suggestedScreen: 'live-event-day'
    },
    OPERATING: {
      nextAction: 'Theo dõi vận hành ngày diễn, bán vé/soát vé và hoàn tất chương trình',
      responsibleParty: 'Nhân viên tổ chức (Lumina) & Đối tác',
      suggestedScreen: 'live-event-day'
    },
    AWAITING_ACCEPTANCE: {
      nextAction: 'Kiểm tra kết quả thực hiện và ký biên bản nghiệm thu sự kiện',
      responsibleParty: 'Đối tác (Khách hàng)',
      suggestedScreen: 'post-event-report'
    },
    ACCEPTED_BY_PARTNER: {
      nextAction: 'Thanh toán phần giá trị hợp đồng còn lại sau nghiệm thu',
      responsibleParty: 'Đối tác (Khách hàng)',
      suggestedScreen: 'contracts'
    },
    AWAITING_FINAL_PAYMENT: {
      nextAction: 'Hoàn tất thanh toán đợt cuối và Kế toán xác nhận thu đủ',
      responsibleParty: 'Đối tác & Kế toán (Lumina)',
      suggestedScreen: 'contracts'
    },
    FULLY_PAID: {
      nextAction: 'Thực hiện đối soát doanh thu vé và lập bảng quyết toán sự kiện',
      responsibleParty: 'Kế toán (Lumina)',
      suggestedScreen: 'revenue-settlement'
    },
    SETTLEMENT_AUDIT: {
      nextAction: 'Hoàn thiện bảng đối soát doanh thu và trình duyệt quyết toán',
      responsibleParty: 'Kế toán (Lumina)',
      suggestedScreen: 'revenue-settlement'
    },
    SETTLEMENT_PENDING_APPROVAL: {
      nextAction: 'Phê duyệt báo cáo quyết toán cuối kỳ',
      responsibleParty: 'Ban Quản lý (Lumina)',
      suggestedScreen: 'revenue-settlement'
    },
    SETTLEMENT_APPROVED: {
      nextAction: 'Hoàn tất lưu trữ hồ sơ và đóng sự kiện',
      responsibleParty: 'Nhân viên tổ chức / Kế toán (Lumina)',
      suggestedScreen: 'post-event-report'
    },
    CLOSED: {
      nextAction: 'Sự kiện đã hoàn tất và đóng hồ sơ lưu trữ (chế độ chỉ đọc)',
      responsibleParty: 'Không phát sinh thêm thao tác',
      suggestedScreen: 'post-event-report'
    }
  };

  const guide = WORKFLOW_GUIDANCE[normalizedCode] || {
    nextAction: 'Theo dõi tiến độ triển khai hoặc liên hệ Nhân viên tổ chức phụ trách',
    responsibleParty: 'Nhân viên tổ chức (Lumina)',
    suggestedScreen: 'dashboard'
  };

  return {
    ok: true,
    enough: true,
    toolName: 'getWorkflowStatus',
    toolLabel: TOOL_LABELS_VI.getWorkflowStatus,
    eventId: String(event._id),
    eventTitle: event.title,
    eventDate: event.date,
    calculatedAt,
    calculatedAtVN: formatVNDateTime(calculatedAt),
    currentStatusCode: normalizedCode,
    currentStatusLabel: statusLabel,
    completionPercent: Number(event.completionPercent) || 0,
    nextActionRequired: guide.nextAction,
    responsibleParty: guide.responsibleParty,
    suggestedScreen: guide.suggestedScreen,
    nextValidSteps,
    gates: {
      contractSigned: Boolean(event.contractSigned),
      depositConfirmed: Boolean(event.depositConfirmed),
      ticketingEnabled: Boolean(event.ticketingEnabled),
      acceptedByPartner: Boolean(event.acceptedByPartner),
      finalPaymentConfirmed: Boolean(event.finalPaymentConfirmed)
    }
  };
}

/** 10. Lịch thanh toán hợp đồng của sự kiện */
async function getPaymentSchedule({ eventId } = {}, sessionUser) {
  const access = await verifyEventAccess(eventId, sessionUser);
  if (!access.allowed) return access.error;

  const { event } = access;
  const contract = await Contract.findOne({ eventId: event._id, status: { $ne: 'Cancelled' } })
    .sort({ createdAt: -1 })
    .lean();
  const calculatedAt = nowIso();

  if (!contract && !Number(event.depositAmount) && !Number(event.contractValue)) {
    return {
      ok: true,
      enough: false,
      toolName: 'getPaymentSchedule',
      toolLabel: TOOL_LABELS_VI.getPaymentSchedule,
      eventId: String(event._id),
      eventTitle: event.title,
      calculatedAt,
      calculatedAtVN: formatVNDateTime(calculatedAt),
      message: 'Chưa đủ dữ liệu: Sự kiện hiện chưa có hợp đồng hoặc lịch thanh toán được ghi nhận.'
    };
  }

  const now = new Date();
  let installments = [];
  if (contract && Array.isArray(contract.paymentSchedule) && contract.paymentSchedule.length > 0) {
    installments = contract.paymentSchedule.map((item, idx) => {
      const due = item.dueDate ? new Date(item.dueDate) : null;
      const isOverdue = item.status !== 'PAID' && due && due < now;
      const statusVi = item.status === 'PAID'
        ? 'Đã thanh toán'
        : (item.status === 'OVERDUE' || isOverdue ? 'Quá hạn thanh toán' : 'Chưa đến hạn / Chờ thanh toán');
      return {
        installment: item.installment || idx + 1,
        percentage: Number(item.percentage) || null,
        amount: roundMoney(item.amount),
        description: item.description || `Đợt thanh toán ${idx + 1}`,
        dueDate: due ? toVNDateKey(due) : null,
        paidDate: item.paidDate ? toVNDateKey(item.paidDate) : null,
        status: isOverdue ? 'OVERDUE' : (item.status || 'PENDING'),
        statusLabel: statusVi
      };
    });
  } else {
    const totalVal = roundMoney(contract?.totalAmount || event.contractValue || event.depositAmount || 0);
    const depAmt = roundMoney(event.depositAmount || totalVal * 0.5);
    const finAmt = Math.max(0, totalVal - depAmt);
    installments = [
      {
        installment: 1,
        percentage: totalVal > 0 ? roundPct((depAmt / totalVal) * 100, 1) : 50,
        amount: depAmt,
        description: 'Đặt cọc kích hoạt triển khai hợp đồng',
        dueDate: null,
        paidDate: event.depositConfirmedAt ? toVNDateKey(event.depositConfirmedAt) : null,
        status: event.depositConfirmed ? 'PAID' : 'PENDING',
        statusLabel: event.depositConfirmed ? 'Đã thanh toán' : 'Chờ thanh toán'
      },
      ...(finAmt > 0 ? [{
        installment: 2,
        percentage: totalVal > 0 ? roundPct((finAmt / totalVal) * 100, 1) : 50,
        amount: finAmt,
        description: 'Tất toán giá trị hợp đồng sau nghiệm thu',
        dueDate: event.date || null,
        paidDate: event.finalPaymentConfirmedAt ? toVNDateKey(event.finalPaymentConfirmedAt) : null,
        status: event.finalPaymentConfirmed ? 'PAID' : 'PENDING',
        statusLabel: event.finalPaymentConfirmed ? 'Đã thanh toán' : 'Chờ thanh toán'
      }] : [])
    ];
  }

  const totalContractAmount = roundMoney(
    contract?.totalAmount || installments.reduce((s, x) => s + x.amount, 0)
  );
  const paidAmount = roundMoney(
    installments.filter(x => x.status === 'PAID').reduce((s, x) => s + x.amount, 0)
  );
  const remainingAmount = Math.max(0, totalContractAmount - paidAmount);
  const overdueInstallments = installments.filter(x => x.status === 'OVERDUE');
  const nextInstallment = installments.find(x => x.status !== 'PAID') || null;

  return {
    ok: true,
    enough: true,
    toolName: 'getPaymentSchedule',
    toolLabel: TOOL_LABELS_VI.getPaymentSchedule,
    eventId: String(event._id),
    eventTitle: event.title,
    calculatedAt,
    calculatedAtVN: formatVNDateTime(calculatedAt),
    contractId: contract ? String(contract._id) : null,
    contractStatus: contract?.status || (event.depositConfirmed ? 'Deposited' : 'Pending'),
    totalContractAmount,
    paidAmount,
    remainingAmount,
    overdueCount: overdueInstallments.length,
    nextInstallment,
    installments
  };
}

/**
 * 11. Điểm rủi ro sự kiện có phân rã từng yếu tố (tái sử dụng công thức business.engine & feasibilityEngine,
 *     lọc sạch tên nhà cung cấp nội bộ và tồn kho thiết bị nội bộ)
 */
async function getRiskScore({ eventId } = {}, sessionUser) {
  const access = await verifyEventAccess(eventId, sessionUser);
  if (!access.allowed) return access.error;

  const { event } = access;
  const m = await loadEventCoreMetricsReadOnly(event);
  const calculatedAt = nowIso();

  const evDate = event.date ? new Date(`${event.date}T18:00:00+07:00`) : null;
  const daysRemaining = evDate && !isNaN(evDate.getTime())
    ? Math.ceil((evDate.getTime() - Date.now()) / 86400000)
    : 30;

  const breakdown = [];
  let totalRiskScore = 0;

  // Yếu tố 1: Tiến độ tiêu thụ vé so với quỹ thời gian còn lại (tối đa 35 điểm)
  if (m.totalCapacity > 0) {
    const soldPct = (m.ticketsSold / m.totalCapacity) * 100;
    let pts = 0;
    let reason = `Đã tiêu thụ ${m.ticketsSold}/${m.totalCapacity} vé (${roundPct(soldPct, 1)}%), còn ${Math.max(0, daysRemaining)} ngày đến ngày diễn.`;
    if (daysRemaining <= 14 && soldPct < 50) {
      pts = 35;
      reason += ' Tốc độ tiêu thụ chậm so với mốc cận ngày diễn (≤ 14 ngày nhưng dưới 50% công suất).';
    } else if (daysRemaining <= 30 && soldPct < 40) {
      pts = 25;
      reason += ' Tỷ lệ lấp đầy dưới 40% khi còn dưới 30 ngày.';
    } else if (soldPct < 25) {
      pts = 15;
      reason += ' Tỷ lệ mở bán giai đoạn đầu cần theo dõi thêm.';
    }
    totalRiskScore += pts;
    breakdown.push({
      factor: 'Tiến độ tiêu thụ vé',
      points: pts,
      maxPoints: 35,
      severity: pts >= 25 ? 'CAO' : pts >= 15 ? 'TRUNG BÌNH' : 'AN TOÀN',
      reason
    });
  }

  // Yếu tố 2: Thủ tục hợp đồng, đặt cọc & pháp lý mở bán (tối đa 30 điểm)
  {
    let pts = 0;
    const issues = [];
    if (!event.contractSigned && (!m.contract || !['Approved', 'Deposited', 'Paid'].includes(m.contract.status))) {
      pts += 15;
      issues.push('Hợp đồng tổ chức chưa hoàn tất ký kết');
    }
    if (!event.depositConfirmed && (!m.contract || !['Deposited', 'Paid'].includes(m.contract.status))) {
      pts += 15;
      issues.push('Khoản đặt cọc chưa được xác nhận hoàn tất');
    }
    totalRiskScore += pts;
    breakdown.push({
      factor: 'Hồ sơ hợp đồng & đặt cọc',
      points: pts,
      maxPoints: 30,
      severity: pts >= 20 ? 'CAO' : pts > 0 ? 'TRUNG BÌNH' : 'AN TOÀN',
      reason: issues.length > 0 ? issues.join('; ') : 'Hợp đồng và đặt cọc đã được xác nhận đầy đủ.'
    });
  }

  // Yếu tố 3: Độ lệch ngân sách dự án của đối tác (tối đa 25 điểm)
  if (m.budgets.length > 0) {
    const totalEst = m.budgets.reduce((s, b) => s + (Number(b.estimatedAmount) || 0), 0);
    const totalAct = m.budgets.reduce((s, b) => s + (Number(b.actualAmount) || 0), 0);
    const overrunPct = totalEst > 0 ? ((totalAct - totalEst) / totalEst) * 100 : 0;
    const pts = overrunPct > 10 ? 25 : overrunPct > 0 ? 12 : 0;
    totalRiskScore += pts;
    breakdown.push({
      factor: 'Kiểm soát dự toán ngân sách',
      points: pts,
      maxPoints: 25,
      severity: pts >= 20 ? 'CAO' : pts > 0 ? 'TRUNG BÌNH' : 'AN TOÀN',
      reason: overrunPct > 0
        ? `Chi phí thực tế đang cao hơn dự toán ${roundPct(overrunPct, 1)}%.`
        : 'Chi phí thực hiện nằm trong phạm vi dự toán được duyệt.'
    });
  }

  // Yếu tố 4: Điều kiện địa điểm ngoài trời & trùng kỳ nghỉ lễ (tái sử dụng feasibilityEngine, tối đa 10 điểm)
  {
    const outdoor = isOutdoorEvent(event);
    const holiday = evDate ? checkVietnamHoliday(evDate) : null;
    let pts = 0;
    const notes = [];
    if (outdoor) {
      pts += 6;
      notes.push('Sự kiện tổ chức ngoài trời cần phương án che chắn thời tiết dự phòng');
    }
    if (holiday) {
      pts += 4;
      notes.push(`Gần dịp ${holiday.holidayName} (cần chủ động điều tiết lưu lượng khách)`);
    }
    totalRiskScore += pts;
    breakdown.push({
      factor: 'Bối cảnh địa điểm & lịch diễn',
      points: pts,
      maxPoints: 10,
      severity: pts >= 8 ? 'TRUNG BÌNH' : 'AN TOÀN',
      reason: notes.length > 0 ? notes.join('; ') : 'Địa điểm trong nhà, ngày diễn thuận lợi.'
    });
  }

  totalRiskScore = Math.min(100, totalRiskScore);
  const riskLevel = totalRiskScore >= 60 ? 'CAO' : totalRiskScore >= 35 ? 'TRUNG BÌNH' : 'THẤP';

  return {
    ok: true,
    enough: true,
    toolName: 'getRiskScore',
    toolLabel: TOOL_LABELS_VI.getRiskScore,
    eventId: String(event._id),
    eventTitle: event.title,
    eventDate: event.date,
    daysRemaining,
    calculatedAt,
    calculatedAtVN: formatVNDateTime(calculatedAt),
    totalRiskScore,
    maxScore: 100,
    riskLevel,
    breakdown
  };
}

/** 12. Độ lệch chi phí dự toán so với thực tế (chỉ hiển thị hạng mục ngân sách đối tác, không lộ giá nhập NCC) */
async function getCostVariance({ eventId } = {}, sessionUser) {
  const access = await verifyEventAccess(eventId, sessionUser);
  if (!access.allowed) return access.error;

  const { event } = access;
  const budgets = await EventBudget.find({ eventId: event._id }).lean();
  const calculatedAt = nowIso();

  if (!budgets || budgets.length === 0) {
    return {
      ok: true,
      enough: false,
      toolName: 'getCostVariance',
      toolLabel: TOOL_LABELS_VI.getCostVariance,
      eventId: String(event._id),
      eventTitle: event.title,
      calculatedAt,
      calculatedAtVN: formatVNDateTime(calculatedAt),
      message: 'Chưa đủ dữ liệu: Sự kiện hiện chưa có bảng đối chiếu chi phí thực tế theo từng hạng mục dự toán.'
    };
  }

  const items = budgets.map((b) => {
    const est = roundMoney(b.estimatedAmount);
    const act = roundMoney(b.actualAmount);
    const variance = act - est;
    const variancePct = est > 0 ? roundPct((variance / est) * 100, 1) : 0;
    return {
      categoryCode: b.category,
      categoryLabel: BUDGET_CATEGORY_LABELS_VI[b.category] || b.category,
      description: b.description || '',
      estimatedAmount: est,
      actualAmount: act,
      variance,
      variancePct,
      statusLabel: variance > 0 ? 'Vượt dự toán' : variance < 0 ? 'Tiết kiệm hơn dự toán' : 'Đúng dự toán'
    };
  });

  const totalEstimated = items.reduce((s, i) => s + i.estimatedAmount, 0);
  const totalActual = items.reduce((s, i) => s + i.actualAmount, 0);
  const totalVariance = totalActual - totalEstimated;
  const totalVariancePct = totalEstimated > 0 ? roundPct((totalVariance / totalEstimated) * 100, 1) : 0;
  const overrunItems = items.filter(i => i.variance > 0);

  return {
    ok: true,
    enough: true,
    toolName: 'getCostVariance',
    toolLabel: TOOL_LABELS_VI.getCostVariance,
    eventId: String(event._id),
    eventTitle: event.title,
    calculatedAt,
    calculatedAtVN: formatVNDateTime(calculatedAt),
    totalEstimated,
    totalActual,
    totalVariance,
    totalVariancePct,
    overrunCount: overrunItems.length,
    items
  };
}

// ───────────────────────── ĐĂNG KÝ BỘ CÔNG CỤ & KHAI BÁO GEMINI FUNCTION CALLING ─────────────────────────
const TOOL_HANDLERS = {
  getSalesProgress,
  getSalesBySection,
  forecastSales,
  getBreakEven,
  getSettlementPreview,
  simulateScenario,
  comparePlans,
  compareWithPastEvents,
  getWorkflowStatus,
  getPaymentSchedule,
  getRiskScore,
  getCostVariance
};

const GEMINI_FUNCTION_DECLARATIONS = [
  {
    name: 'getSalesProgress',
    description: 'Lấy tiến độ bán vé hiện tại của sự kiện: số vé đã bán, tổng sức chứa, tỷ lệ lấp đầy %, doanh thu gộp, tiền hoàn vé và giá vé bình quân.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        eventId: { type: SchemaType.STRING, description: 'Mã sự kiện cần tra cứu (bỏ trống để lấy sự kiện hiện tại của đối tác).' }
      }
    }
  },
  {
    name: 'getSalesBySection',
    description: 'Lấy số lượng vé đã bán, vé còn trống, tỷ lệ lấp đầy và doanh thu chi tiết theo từng khu vực hoặc hạng vé của sự kiện.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        eventId: { type: SchemaType.STRING, description: 'Mã sự kiện cần tra cứu.' }
      }
    }
  },
  {
    name: 'forecastSales',
    description: 'Dự báo sản lượng vé và doanh thu đến ngày diễn bằng phương pháp trung bình trượt (Moving Average) từ lịch sử bán vé theo ngày. Nếu chưa đủ ngày dữ liệu sẽ trả về enough=false.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        eventId: { type: SchemaType.STRING, description: 'Mã sự kiện cần dự báo.' },
        minDays: { type: SchemaType.NUMBER, description: 'Số ngày có dữ liệu tối thiểu (mặc định 3).' }
      }
    }
  },
  {
    name: 'getBreakEven',
    description: 'Tính điểm hòa vốn của sự kiện: số vé cần bán để hòa vốn, doanh thu hòa vốn, số vé còn thiếu để đạt hòa vốn và tiến độ hòa vốn hiện tại.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        eventId: { type: SchemaType.STRING, description: 'Mã sự kiện cần tính điểm hòa vốn.' }
      }
    }
  },
  {
    name: 'getSettlementPreview',
    description: 'Xem tạm tính đối soát doanh thu vé và dòng tiền theo đúng mô hình bán vé A (Khách tự bán), B (Lumina bán hộ) hoặc C của sự kiện.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        eventId: { type: SchemaType.STRING, description: 'Mã sự kiện cần xem tạm tính đối soát.' }
      }
    }
  },
  {
    name: 'simulateScenario',
    description: 'Mô phỏng kịch bản thay đổi giá vé hoặc sản lượng khách bằng công thức toán học chính xác (ví dụ: giảm giá 10%, tăng thêm 200 khách, tốc độ bán tăng 15%).',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        eventId: { type: SchemaType.STRING, description: 'Mã sự kiện cần mô phỏng.' },
        discountPct: { type: SchemaType.NUMBER, description: 'Phần trăm giảm giá vé (ví dụ: 10 nghĩa là giảm giá 10%; âm nghĩa là tăng giá).' },
        extraAttendees: { type: SchemaType.NUMBER, description: 'Số lượng vé/khách tăng hoặc giảm thêm tuyệt đối.' },
        salesRateChangePct: { type: SchemaType.NUMBER, description: 'Phần trăm thay đổi sản lượng vé bán được (ví dụ: 15 nghĩa là tăng 15% lượng vé).' }
      }
    }
  },
  {
    name: 'comparePlans',
    description: 'So sánh các phiên bản hoặc phương án kế hoạch tổ chức của sự kiện về tổng chi phí báo giá, doanh thu kỳ vọng và điểm hòa vốn.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        eventId: { type: SchemaType.STRING, description: 'Mã sự kiện cần so sánh các phương án kế hoạch.' }
      }
    }
  },
  {
    name: 'compareWithPastEvents',
    description: 'So sánh sự kiện hiện tại với các sự kiện trước đây của chính đối tác về tỷ lệ lấp đầy và doanh thu vé.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        partnerId: { type: SchemaType.STRING, description: 'Mã đối tác (hệ thống luôn đối chiếu với tài khoản phiên đăng nhập).' }
      }
    }
  },
  {
    name: 'getWorkflowStatus',
    description: 'Tra cứu trạng thái hiện tại của sự kiện trong quy trình 16 bước, công việc cần làm tiếp theo và bên chịu trách nhiệm thực hiện.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        eventId: { type: SchemaType.STRING, description: 'Mã sự kiện cần kiểm tra trạng thái quy trình.' }
      }
    }
  },
  {
    name: 'getPaymentSchedule',
    description: 'Tra cứu lịch thanh toán hợp đồng của sự kiện: tổng giá trị hợp đồng, số tiền đã thanh toán, còn lại và chi tiết từng đợt thanh toán.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        eventId: { type: SchemaType.STRING, description: 'Mã sự kiện cần xem lịch thanh toán.' }
      }
    }
  },
  {
    name: 'getRiskScore',
    description: 'Tính điểm rủi ro tổng hợp (thang 0–100) của sự kiện kèm bảng phân rã chi tiết từng yếu tố cấu thành rủi ro.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        eventId: { type: SchemaType.STRING, description: 'Mã sự kiện cần đánh giá điểm rủi ro.' }
      }
    }
  },
  {
    name: 'getCostVariance',
    description: 'Kiểm tra độ lệch giữa ngân sách dự toán và chi phí thực tế theo từng hạng mục của sự kiện.',
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        eventId: { type: SchemaType.STRING, description: 'Mã sự kiện cần xem độ lệch chi phí.' }
      }
    }
  }
];

/**
 * Thực thi 1 công cụ theo tên với ngữ cảnh người dùng lấy từ phiên đăng nhập máy chủ.
 */
async function executeCopilotTool(toolName, rawArgs = {}, sessionUser, defaultEventId = null) {
  const fn = TOOL_HANDLERS[toolName];
  if (!fn) {
    return {
      ok: false,
      code: 'UNKNOWN_TOOL',
      toolName,
      message: `Công cụ "${toolName}" không tồn tại trong danh mục được phép.`
    };
  }

  const safeArgs = { ...(rawArgs && typeof rawArgs === 'object' ? rawArgs : {}) };
  if (!safeArgs.eventId && defaultEventId && toolName !== 'compareWithPastEvents') {
    safeArgs.eventId = defaultEventId;
  }

  return await fn(safeArgs, sessionUser);
}

module.exports = {
  TOOL_LABELS_VI,
  TOOL_HANDLERS,
  GEMINI_FUNCTION_DECLARATIONS,
  executeCopilotTool,
  verifyEventAccess,
  getSalesProgress,
  getSalesBySection,
  forecastSales,
  getBreakEven,
  getSettlementPreview,
  simulateScenario,
  comparePlans,
  compareWithPastEvents,
  getWorkflowStatus,
  getPaymentSchedule,
  getRiskScore,
  getCostVariance
};
