/**
 * Dịch vụ "Mô hình bán vé" (A / B / C) cho từng sự kiện.
 *
 *  A – Khách tự bán: khách là chủ tài khoản nhận tiền và xuất hóa đơn vé; Lumina thu phí hệ thống & dịch vụ.
 *  B – Lumina bán hộ: tiền vé vào tài khoản thu hộ riêng, Lumina hưởng hoa hồng, đối soát theo kỳ,
 *      chuyển tiền cho khách sau ngày diễn (cho phép ứng trước có điều kiện), hủy show hoàn từ khoản đang giữ.
 *  C – Lumina tự bán: chỉ hiện khi bật cờ cấu hình "Lumina tự sản xuất".
 *
 * A và B dùng chung hệ thống vé (TicketTier / Order); khác ở chủ tài khoản nhận tiền,
 * bên xuất hóa đơn và quy trình đối soát.
 * Sổ dòng tiền chỉ thêm không sửa; mọi thay đổi ghi nhật ký (ai, lúc nào, cũ, mới, lý do).
 */
const crypto = require('crypto');
const mongoose = require('mongoose');

const Event = require('../models/Event');
const Order = require('../models/Order');
const TicketTier = require('../models/TicketTier');
const User = require('../models/User');
const PartnerProfile = require('../models/PartnerProfile');
const Contract = require('../models/Contract');
const Notification = require('../models/Notification');

const EventSalesModel = require('../models/salesModel/EventSalesModel');
const { B_CONDITION_KEYS } = require('../models/salesModel/EventSalesModel');
const SalesLedgerEntry = require('../models/salesModel/SalesLedgerEntry');
const SalesAuditLog = require('../models/salesModel/SalesAuditLog');
const SalesReconciliation = require('../models/salesModel/SalesReconciliation');
const SalesPayout = require('../models/salesModel/SalesPayout');
const SalesModelConfig = require('../models/salesModel/SalesModelConfig');

// ───────────────────────── Vai trò ─────────────────────────
const ROLES = {
  OPERATE: ['ORGANIZER', 'EVENT_COORDINATOR', 'SALES', 'MANAGER', 'BUSINESS_ADMINISTRATOR', 'EXECUTIVE', 'ADMIN'],
  MANAGER: ['MANAGER', 'BUSINESS_ADMINISTRATOR', 'EXECUTIVE'],
  FINANCE: ['ACCOUNTANT'],
  CONFIG: ['MANAGER', 'BUSINESS_ADMINISTRATOR', 'ACCOUNTANT', 'ADMIN'],
  INTERNAL: ['ORGANIZER', 'EVENT_COORDINATOR', 'SALES', 'MANAGER', 'BUSINESS_ADMINISTRATOR', 'EXECUTIVE', 'ADMIN', 'ACCOUNTANT']
};

const MODEL_LABELS = {
  A: 'A – Khách tự bán (phí hệ thống & dịch vụ)',
  B: 'B – Lumina bán hộ (hoa hồng trên vé bán được)',
  C: 'C – Lumina tự bán'
};

const CONDITION_META = {
  AGENCY_CONTRACT: {
    label: 'Hợp đồng đại lý / ủy quyền bán vé đã ký',
    hint: 'Ghi rõ vé thuộc khách, mức hoa hồng, kỳ đối soát, ai chịu hoàn vé khi hủy.',
    submitRoles: ROLES.OPERATE, verifyRoles: ROLES.MANAGER, requiresFile: true
  },
  REFUND_RESERVE: {
    label: 'Quỹ hoàn vé / bảo đảm tương đương đã ghi nhận',
    hint: 'Mức tối thiểu theo tham số cấu hình.',
    submitRoles: [...ROLES.OPERATE, ...ROLES.FINANCE], verifyRoles: ROLES.FINANCE, requiresFile: true
  },
  ESCROW_ACCOUNT: {
    label: 'Tài khoản thu hộ riêng (tách biệt tiền của Lumina)',
    hint: 'Ngân hàng, số tài khoản, tên tài khoản thu hộ.',
    submitRoles: [...ROLES.OPERATE, ...ROLES.FINANCE], verifyRoles: ROLES.FINANCE, requiresFile: false
  },
  INVOICE_METHOD: {
    label: 'Tài chính đã xác nhận cách xuất hóa đơn',
    hint: 'Vé do khách (người bán) xuất hóa đơn; hoa hồng do Lumina xuất hóa đơn.',
    submitRoles: ROLES.FINANCE, verifyRoles: ROLES.FINANCE, requiresFile: false
  },
  SELLER_PROFILE: {
    label: 'Hồ sơ người bán đầy đủ (pháp nhân, MST, người đại diện)',
    hint: 'Kiểm tra tự động từ hồ sơ đối tác.',
    submitRoles: [], verifyRoles: [], requiresFile: false, auto: true
  },
  PERMIT_HOLDER: {
    label: 'Đã thống nhất người đứng tên xin giấy phép biểu diễn',
    hint: 'Khách hay Lumina đứng tên; đính kèm biên bản thống nhất nếu có.',
    submitRoles: ROLES.OPERATE, verifyRoles: ROLES.MANAGER, requiresFile: false
  }
};

const LEGAL_TYPE_LABELS = {
  COMPANY: 'Pháp nhân (doanh nghiệp)',
  HOUSEHOLD_BUSINESS: 'Hộ kinh doanh',
  INDIVIDUAL: 'Cá nhân (không được làm người bán)'
};

const TAX_CODE_REGEX = /^(\d{10}|\d{10}-\d{3}|\d{12}|\d{13})$/;

// ───────────────────────── Tiện ích ─────────────────────────
const toId = (v) => (v ? v.toString() : null);
const round = (n) => Math.round(Number(n) || 0);

async function getActor(context, allowedRoles) {
  const u = context && context.user;
  if (!u || !u.id) throw new Error('Bạn cần đăng nhập để thực hiện thao tác này.');
  if (allowedRoles && !allowedRoles.includes(u.role)) {
    throw new Error(`Vai trò ${u.role} không có quyền thực hiện thao tác này.`);
  }
  let name = u.username || '';
  try {
    const dbUser = await User.findById(u.id).select('fullname username');
    if (dbUser) name = dbUser.fullname || dbUser.username;
  } catch (e) { /* ignore */ }
  return { id: u.id, role: u.role, name: name || u.role };
}

function requireReason(reason, label = 'Lý do') {
  if (!reason || String(reason).trim().length < 5) {
    throw new Error(`${label} là bắt buộc (tối thiểu 5 ký tự).`);
  }
  return String(reason).trim();
}

async function audit(eventId, entityType, entityId, action, actor, oldValue, newValue, reason) {
  await SalesAuditLog.create({
    eventId: eventId || undefined,
    entityType,
    entityId: entityId ? String(entityId) : '',
    action,
    actorId: actor && actor.id && mongoose.isValidObjectId(actor.id) ? actor.id : undefined,
    actorName: (actor && actor.name) || 'SYSTEM',
    actorRole: (actor && actor.role) || 'SYSTEM',
    oldValue: oldValue === undefined ? null : oldValue,
    newValue: newValue === undefined ? null : newValue,
    reason: reason || ''
  });
}

async function getConfig() {
  let cfg = await SalesModelConfig.findOne({ key: 'GLOBAL' });
  if (!cfg) cfg = await SalesModelConfig.create({ key: 'GLOBAL' });
  return cfg;
}

async function getOrCreateRecord(eventId) {
  if (!mongoose.isValidObjectId(eventId)) throw new Error('Mã sự kiện không hợp lệ.');
  let rec = await EventSalesModel.findOne({ eventId });
  if (!rec) {
    const event = await Event.findById(eventId).select('_id customerId');
    if (!event) throw new Error('Không tìm thấy sự kiện.');
    rec = await EventSalesModel.create({ eventId, sellerUserId: event.customerId || undefined });
  }
  // Bổ sung điều kiện còn thiếu (khi danh sách điều kiện thay đổi)
  const existing = new Set(rec.conditions.map((c) => c.key));
  let changed = false;
  B_CONDITION_KEYS.forEach((key) => {
    if (!existing.has(key)) { rec.conditions.push({ key }); changed = true; }
  });
  if (changed) await rec.save();
  return rec;
}

function getCondition(rec, key) {
  return rec.conditions.find((c) => c.key === key);
}

function eventDateOf(event) {
  const d = event.endDate || event.date;
  const dt = d ? new Date(`${d}T23:59:59`) : null;
  return dt && !isNaN(dt.getTime()) ? dt : null;
}

// ───────────────────────── Người bán (khách) ─────────────────────────
async function loadSeller(sellerUserId) {
  if (!sellerUserId) return null;
  const [user, profile] = await Promise.all([
    User.findById(sellerUserId).select('fullname username email phone companyName taxCode businessAddress role'),
    PartnerProfile.findOne({ userId: sellerUserId })
  ]);
  if (!user) return null;
  return {
    userId: toId(user._id),
    displayName: user.fullname || user.username,
    email: (profile && profile.email) || user.email || '',
    phone: (profile && profile.phone) || user.phone || '',
    companyName: (profile && profile.companyName && profile.companyName !== 'Đơn vị tổ chức / Đối tác' ? profile.companyName : '') || user.companyName || '',
    taxCode: (profile && profile.taxCode) || user.taxCode || '',
    address: (profile && profile.address) || user.businessAddress || '',
    legalEntityType: (profile && profile.legalEntityType) || '',
    legalRepresentative: (profile && profile.legalRepresentative) || '',
    representativeTitle: (profile && profile.representativeTitle) || '',
    businessLicenseUrl: (profile && profile.businessLicenseUrl) || '',
    businessLicenseFileName: (profile && profile.businessLicenseFileName) || '',
    verificationStatus: (profile && profile.verificationStatus) || 'PENDING'
  };
}

/** Điều kiện tối thiểu để làm người bán (áp dụng cho cả A và B). */
function checkSellerBasic(seller) {
  const missing = [];
  if (!seller) {
    missing.push('Sự kiện chưa gắn khách hàng (người bán)');
    return { valid: false, missing };
  }
  if (!['COMPANY', 'HOUSEHOLD_BUSINESS'].includes(seller.legalEntityType)) {
    missing.push(seller.legalEntityType === 'INDIVIDUAL'
      ? 'Khách là cá nhân – không được làm người bán (cần pháp nhân hoặc hộ kinh doanh có MST)'
      : 'Chưa khai loại hình: pháp nhân hoặc hộ kinh doanh');
  }
  if (!seller.taxCode) missing.push('Thiếu mã số thuế (MST)');
  else if (!TAX_CODE_REGEX.test(seller.taxCode.trim())) missing.push('MST không đúng định dạng (10 hoặc 13 số, dạng 0123456789-001)');
  if (!seller.companyName) missing.push('Thiếu tên người bán in trên hóa đơn');
  if (!seller.address) missing.push('Thiếu địa chỉ người bán in trên hóa đơn');
  return { valid: missing.length === 0, missing };
}

/** Hồ sơ người bán đầy đủ cho mô hình B (thêm người đại diện). */
function checkSellerFull(seller) {
  const basic = checkSellerBasic(seller);
  const missing = [...basic.missing];
  if (seller && !seller.legalRepresentative) missing.push('Thiếu người đại diện theo pháp luật / chủ hộ');
  return { valid: missing.length === 0, missing };
}

// ───────────────────────── Doanh thu dự kiến & quỹ hoàn vé ─────────────────────────
async function expectedGrossOf(event) {
  const tiers = await TicketTier.find({ eventId: event._id }).select('price totalQuantity');
  const fromTiers = tiers.reduce((s, t) => s + (t.price || 0) * (t.totalQuantity || 0), 0);
  return fromTiers > 0 ? fromTiers : (event.estimatedRevenue || 0);
}

function requiredReserveOf(expectedGross, cfg) {
  return Math.max(round(cfg.refundReserveMinAmount), round((expectedGross * (cfg.refundReserveRate || 0)) / 100));
}

// ───────────────────────── Đánh giá điều kiện B ─────────────────────────
function evaluateBEligibility(rec, seller, requiredReserve) {
  const items = B_CONDITION_KEYS.map((key) => {
    const c = getCondition(rec, key) || { key, status: 'MISSING' };
    const meta = CONDITION_META[key];
    let met = c.status === 'VERIFIED';
    let missing = [];
    let status = c.status;
    let fileUrl = c.fileUrl;
    let fileName = c.fileName;

    if (key === 'SELLER_PROFILE') {
      const full = checkSellerFull(seller);
      met = full.valid;
      missing = full.missing;
      status = met ? 'VERIFIED' : 'MISSING';
      fileUrl = (seller && seller.businessLicenseUrl) || '';
      fileName = (seller && seller.businessLicenseFileName) || '';
    } else if (!met) {
      if (c.status === 'MISSING') missing.push(`Chưa nộp: ${meta.label}`);
      if (c.status === 'SUBMITTED') missing.push(`Đã nộp, chờ ${key === 'AGENCY_CONTRACT' || key === 'PERMIT_HOLDER' ? 'Quản lý' : 'Tài chính'} xác nhận`);
      if (c.status === 'REJECTED') missing.push(`Bị từ chối: ${c.rejectReason || 'cần nộp lại'}`);
    }
    if (key === 'REFUND_RESERVE' && met) {
      const amount = Number((c.data && c.data.amount) || 0);
      if (amount < requiredReserve) {
        met = false;
        status = 'SUBMITTED';
        missing.push(`Quỹ hoàn vé ${amount.toLocaleString('vi-VN')}đ thấp hơn mức yêu cầu ${requiredReserve.toLocaleString('vi-VN')}đ`);
      }
    }
    return {
      key, label: meta.label, hint: meta.hint, status, met, missing,
      fileUrl: fileUrl || '', fileName: fileName || '', note: c.note || '',
      dataJson: JSON.stringify(c.data || {}),
      submittedByName: c.submittedByName || '', submittedAt: c.submittedAt ? c.submittedAt.toISOString() : null,
      verifiedByName: c.verifiedByName || '', verifiedAt: c.verifiedAt ? c.verifiedAt.toISOString() : null,
      rejectReason: c.rejectReason || '',
      auto: !!meta.auto
    };
  });

  const conditionsMet = items.every((i) => i.met);
  const managerOk = !!(rec.managerApproval && rec.managerApproval.approved);
  const financeOk = !!(rec.financeApproval && rec.financeApproval.approved);
  const missing = [];
  items.filter((i) => !i.met).forEach((i) => missing.push(`${i.label}: ${i.missing.join('; ') || 'chưa đạt'}`));
  if (!managerOk) missing.push('Quản lý chưa duyệt (kèm lý do)');
  if (!financeOk) missing.push('Tài chính chưa duyệt (kèm lý do)');

  return { items, conditionsMet, managerOk, financeOk, eligible: conditionsMet && managerOk && financeOk, missing };
}

/** Khi hồ sơ điều kiện thay đổi, các phê duyệt trước đó mất hiệu lực. */
async function revokeApprovalsIfAny(rec, actor, why) {
  const had = (rec.managerApproval && rec.managerApproval.approved) || (rec.financeApproval && rec.financeApproval.approved);
  if (!had) return;
  const old = { managerApproval: rec.managerApproval, financeApproval: rec.financeApproval };
  rec.managerApproval = {};
  rec.financeApproval = {};
  await audit(rec.eventId, 'APPROVAL', rec._id, 'APPROVALS_REVOKED', actor, old, null, why);
}

// ───────────────────────── Sổ dòng tiền (append-only, hash chain) ─────────────────────────
function hashEntry(payload) {
  return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}

function entryPayload(e) {
  return {
    eventId: toId(e.eventId), seq: e.seq, entryType: e.entryType, amount: e.amount, quantity: e.quantity || 0,
    account: e.account, sourceType: e.sourceType || '', sourceId: e.sourceId || '',
    idempotencyKey: e.idempotencyKey || null, description: e.description || '',
    createdBy: toId(e.createdBy), recordedAt: new Date(e.recordedAt).toISOString(), prevHash: e.prevHash || ''
  };
}

async function appendLedger(eventId, entry, actor) {
  const amount = round(entry.amount);
  if (!(amount > 0)) return null;
  if (entry.idempotencyKey) {
    const existed = await SalesLedgerEntry.findOne({ idempotencyKey: entry.idempotencyKey });
    if (existed) return existed;
  }
  for (let attempt = 0; attempt < 6; attempt++) {
    const last = await SalesLedgerEntry.findOne({ eventId }).sort({ seq: -1 });
    const doc = {
      eventId,
      seq: last ? last.seq + 1 : 1,
      entryType: entry.entryType,
      amount,
      quantity: entry.quantity || 0,
      account: entry.account || (['COMMISSION', 'COMMISSION_REVERSAL'].includes(entry.entryType) ? 'LUMINA' : 'ESCROW'),
      sourceType: entry.sourceType || '',
      sourceId: entry.sourceId ? String(entry.sourceId) : '',
      idempotencyKey: entry.idempotencyKey || undefined,
      description: entry.description || '',
      createdBy: actor && actor.id && mongoose.isValidObjectId(actor.id) ? actor.id : undefined,
      createdByName: (actor && actor.name) || 'SYSTEM',
      recordedAt: new Date(),
      prevHash: last ? last.hash : 'GENESIS'
    };
    doc.hash = hashEntry(entryPayload(doc));
    try {
      return await SalesLedgerEntry.create(doc);
    } catch (err) {
      if (err && err.code === 11000) {
        if (entry.idempotencyKey) {
          const existed = await SalesLedgerEntry.findOne({ idempotencyKey: entry.idempotencyKey });
          if (existed) return existed;
        }
        continue; // tranh chấp seq – thử lại
      }
      throw err;
    }
  }
  throw new Error('Không ghi được sổ dòng tiền (tranh chấp ghi đồng thời). Vui lòng thử lại.');
}

async function verifyLedgerChain(eventId) {
  const entries = await SalesLedgerEntry.find({ eventId }).sort({ seq: 1 });
  let prev = 'GENESIS';
  for (const e of entries) {
    if (e.prevHash !== prev) return { valid: false, brokenAtSeq: e.seq, count: entries.length };
    if (hashEntry(entryPayload(e)) !== e.hash) return { valid: false, brokenAtSeq: e.seq, count: entries.length };
    prev = e.hash;
  }
  return { valid: true, brokenAtSeq: null, count: entries.length };
}

function computeBalances(entries) {
  const sum = (type) => entries.filter((e) => e.entryType === type).reduce((s, e) => s + e.amount, 0);
  const count = (type) => entries.filter((e) => e.entryType === type).reduce((s, e) => s + (e.quantity || 0), 0);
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
    sales, refunds, netSales: sales - refunds, commission, advances, finals, transferred,
    held,
    reserveBalance: reserveDeposited - reserveApplied - reserveReleased,
    reserveDeposited, reserveApplied, reserveReleased,
    receivableBalance: receivableBooked - receivableSettled
  };
}

async function balancesOf(eventId) {
  const entries = await SalesLedgerEntry.find({ eventId }).sort({ seq: 1 });
  return computeBalances(entries);
}

function commissionRateOf(rec, cfg) {
  if (rec.commissionRate != null) return rec.commissionRate;
  const c = getCondition(rec, 'AGENCY_CONTRACT');
  const r = c && c.data && c.data.commissionRate;
  return r != null && r !== '' ? Number(r) : cfg.defaultCommissionRate;
}

/** Ghi bút toán vé bán / hoàn cho một đơn (idempotent). */
async function recordOrderEntries(order, actor) {
  const wasPaid = ['Paid', 'CheckedIn'].includes(order.status) || (order.status === 'Cancelled' && (order.refundAmount || 0) > 0);
  if (!wasPaid) return;
  await appendLedger(order.eventId, {
    entryType: 'TICKET_SALE', amount: order.totalAmount, quantity: order.quantity || 1,
    sourceType: 'ORDER', sourceId: order._id, idempotencyKey: `sale:${order._id}`,
    description: `Bán ${order.quantity || 1} vé ${order.zoneName || ''} – đơn #${order._id.toString().slice(-6)}`
  }, actor);
  if (order.status === 'Cancelled' && (order.refundAmount || 0) > 0) {
    await appendLedger(order.eventId, {
      entryType: 'TICKET_REFUND', amount: order.refundAmount, quantity: order.quantity || 1,
      sourceType: 'ORDER', sourceId: order._id, idempotencyKey: `refund:${order._id}`,
      description: `Hoàn vé đơn #${order._id.toString().slice(-6)}`
    }, actor);
  }
}

async function syncOrdersToLedger(eventId, actor) {
  const rec = await EventSalesModel.findOne({ eventId });
  if (!rec || !['B', 'C'].includes(rec.model)) return;
  const orders = await Order.find({
    eventId,
    $or: [{ status: { $in: ['Paid', 'CheckedIn'] } }, { status: 'Cancelled', refundAmount: { $gt: 0 } }]
  });
  for (const o of orders) await recordOrderEntries(o, actor);
}

/** Hook gọi từ luồng thanh toán / hủy đơn của hệ thống vé chung. Không ném lỗi ra ngoài. */
async function onOrderChanged(order) {
  try {
    if (!order || !order.eventId) return;
    const rec = await EventSalesModel.findOne({ eventId: order.eventId }).select('model');
    if (!rec || !['B', 'C'].includes(rec.model)) return;
    await recordOrderEntries(order, null);
  } catch (err) {
    console.error('[SalesModel] Lỗi ghi sổ dòng tiền cho đơn', order && order._id, err.message);
  }
}

/** Bù phần âm của tiền đang giữ: dùng quỹ hoàn vé trước, phần thiếu ghi công nợ phải thu từ khách. */
async function coverShortfall(eventId, actor, reasonPrefix, keyPrefix) {
  const b = await balancesOf(eventId);
  if (b.held >= 0) return { reserveApplied: 0, receivable: 0 };
  let shortfall = -b.held;
  const useReserve = Math.min(shortfall, Math.max(0, b.reserveBalance));
  if (useReserve > 0) {
    await appendLedger(eventId, {
      entryType: 'RESERVE_APPLIED', amount: useReserve, sourceType: 'SHORTFALL',
      idempotencyKey: `${keyPrefix}:reserve`, description: `${reasonPrefix}: dùng quỹ hoàn vé bù thiếu hụt`
    }, actor);
    shortfall -= useReserve;
  }
  if (shortfall > 0) {
    await appendLedger(eventId, {
      entryType: 'CUSTOMER_RECEIVABLE', amount: shortfall, sourceType: 'SHORTFALL',
      idempotencyKey: `${keyPrefix}:receivable`, description: `${reasonPrefix}: phần thiếu ghi công nợ phải thu từ khách theo hợp đồng`
    }, actor);
  }
  return { reserveApplied: useReserve, receivable: shortfall };
}

// ───────────────────────── Hợp đồng đã ký? ─────────────────────────
async function contractSignedEvidence(rec, event) {
  if (rec.model === 'B') {
    const c = getCondition(rec, 'AGENCY_CONTRACT');
    if (c && c.status === 'VERIFIED') return 'Hợp đồng đại lý/ủy quyền đã ký và được xác nhận';
  }
  const contract = await Contract.findOne({ eventId: event._id }).sort({ createdAt: -1 });
  if (contract && ((contract.signedByCustomer && contract.signedByCompany) || ['Approved', 'Deposited', 'Paid'].includes(contract.status))) {
    return `Hợp đồng dịch vụ #${contract._id.toString().slice(-6)} (${contract.status})`;
  }
  return null;
}

// ───────────────────────── Định dạng trả về ─────────────────────────
const iso = (d) => (d ? new Date(d).toISOString() : null);

function formatLedger(e) {
  return {
    id: toId(e._id), seq: e.seq, entryType: e.entryType, amount: e.amount, quantity: e.quantity || 0,
    account: e.account, sourceType: e.sourceType, sourceId: e.sourceId, description: e.description,
    createdByName: e.createdByName, recordedAt: iso(e.recordedAt), hash: e.hash, prevHash: e.prevHash
  };
}

function formatRecon(r, event) {
  return {
    id: toId(r._id), eventId: toId(r.eventId), eventTitle: event ? event.title : null,
    periodNo: r.periodNo, periodStart: iso(r.periodStart), periodEnd: iso(r.periodEnd),
    ticketsSoldCount: r.ticketsSoldCount, ticketsSoldAmount: r.ticketsSoldAmount,
    refundCount: r.refundCount, refundAmount: r.refundAmount,
    commissionAmount: r.commissionAmount, commissionToBook: r.commissionToBook, transferredAmount: r.transferredAmount,
    cumulativeSales: r.cumulativeSales, cumulativeRefunds: r.cumulativeRefunds,
    cumulativeCommission: r.cumulativeCommission, cumulativeTransferred: r.cumulativeTransferred,
    heldBalance: r.heldBalance, reserveBalance: r.reserveBalance, receivableBalance: r.receivableBalance,
    commissionRate: r.commissionRate, status: r.status,
    preparedByName: r.preparedByName, approvedByName: r.approvedByName, approvedAt: iso(r.approvedAt),
    approvalNote: r.approvalNote, sentAt: iso(r.sentAt), sentByName: r.sentByName, notes: r.notes,
    createdAt: iso(r.createdAt)
  };
}

function formatPayout(p) {
  return {
    id: toId(p._id), eventId: toId(p.eventId), type: p.type, amount: p.amount, reason: p.reason,
    guaranteeType: (p.guarantee && p.guarantee.type) || '', guaranteeDescription: (p.guarantee && p.guarantee.description) || '',
    guaranteeValue: (p.guarantee && p.guarantee.value) || 0, guaranteeFileUrl: (p.guarantee && p.guarantee.fileUrl) || '',
    status: p.status, requestedByName: p.requestedByName, approvedByName: p.approvedByName, approvedAt: iso(p.approvedAt),
    decisionNote: p.decisionNote, paidByName: p.paidByName, paidAt: iso(p.paidAt), bankReference: p.bankReference,
    createdAt: iso(p.createdAt)
  };
}

function formatAudit(a) {
  const j = (v) => (v === null || v === undefined ? null : (typeof v === 'string' ? v : JSON.stringify(v)));
  return {
    id: toId(a._id), entityType: a.entityType, entityId: a.entityId, action: a.action,
    actorName: a.actorName, actorRole: a.actorRole, oldValue: j(a.oldValue), newValue: j(a.newValue),
    reason: a.reason, createdAt: iso(a.createdAt)
  };
}

function formatConfig(cfg) {
  return {
    luminaSelfProductionEnabled: cfg.luminaSelfProductionEnabled,
    refundReserveRate: cfg.refundReserveRate,
    refundReserveMinAmount: cfg.refundReserveMinAmount,
    advancePayoutEnabled: cfg.advancePayoutEnabled,
    advancePayoutMaxRate: cfg.advancePayoutMaxRate,
    finalPayoutDaysAfterEvent: cfg.finalPayoutDaysAfterEvent,
    defaultCommissionRate: cfg.defaultCommissionRate,
    reconciliationPeriodDays: cfg.reconciliationPeriodDays,
    updatedByName: cfg.updatedByName || null,
    updatedAt: iso(cfg.updatedAt)
  };
}

/** Hạn mức chuyển tiền / ứng trước hiện tại. */
async function payoutLimits(rec, event, cfg, balances) {
  const rate = commissionRateOf(rec, cfg);
  const commissionTarget = round((balances.netSales * rate) / 100);
  const netForCustomer = balances.netSales - commissionTarget;
  const openPayouts = await SalesPayout.find({ eventId: rec.eventId, status: { $in: ['PENDING_APPROVAL', 'APPROVED'] } });
  const openTotal = openPayouts.reduce((s, p) => s + p.amount, 0);
  const openAdvance = openPayouts.filter((p) => p.type === 'ADVANCE').reduce((s, p) => s + p.amount, 0);
  const evDate = eventDateOf(event);
  const finalFrom = evDate ? new Date(evDate.getTime() + (cfg.finalPayoutDaysAfterEvent || 0) * 86400000) : null;
  const now = new Date();
  // Tiền còn giữ sau khi trừ hoa hồng chưa ghi sổ
  const heldAfterCommission = balances.held - Math.max(0, commissionTarget - balances.commission) - balances.receivableBalance;
  const available = Math.max(0, heldAfterCommission - openTotal);
  const advanceCap = round((Math.max(0, netForCustomer) * (cfg.advancePayoutMaxRate || 0)) / 100);
  const advanceAvailable = Math.max(0, Math.min(available, advanceCap - balances.advances - openAdvance));
  return {
    commissionRate: rate,
    commissionTarget,
    finalPayoutFrom: iso(finalFrom),
    finalPayoutAllowed: !!finalFrom && now >= finalFrom,
    availableForFinal: finalFrom && now >= finalFrom ? available : 0,
    advanceAllowed: !!cfg.advancePayoutEnabled && (!evDate || now < evDate),
    advanceCap,
    advanceAvailable: cfg.advancePayoutEnabled ? advanceAvailable : 0,
    openPayoutTotal: openTotal
  };
}

// ───────────────────────── Truy vấn ─────────────────────────
async function buildDetail(eventId, context) {
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện.');
  const user = context && context.user;
  if (user && user.role === 'PARTNER' && toId(event.customerId) !== toId(user.id)) {
    throw new Error('Bạn không có quyền xem sự kiện này.');
  }
  const [rec, cfg] = await Promise.all([getOrCreateRecord(eventId), getConfig()]);
  const sellerId = rec.sellerUserId || event.customerId;
  const seller = await loadSeller(sellerId);
  const sellerBasic = checkSellerBasic(seller);
  const expectedGross = await expectedGrossOf(event);
  const requiredReserve = requiredReserveOf(expectedGross, cfg);
  const elig = evaluateBEligibility(rec, seller, requiredReserve);

  const isLedgerModel = ['B', 'C'].includes(rec.model);
  let balances = null; let ledger = []; let chain = null; let limits = null;
  if (isLedgerModel) {
    await syncOrdersToLedger(eventId, null);
    const entries = await SalesLedgerEntry.find({ eventId }).sort({ seq: 1 });
    balances = computeBalances(entries);
    ledger = entries.slice(-200).reverse().map(formatLedger);
    chain = await verifyLedgerChain(eventId);
    if (rec.model === 'B') limits = await payoutLimits(rec, event, cfg, balances);
  }
  const isPartner = user && user.role === 'PARTNER';
  const [recons, payouts, logs] = await Promise.all([
    SalesReconciliation.find(isPartner ? { eventId, status: 'SENT_TO_CUSTOMER' } : { eventId }).sort({ periodNo: -1 }),
    isPartner ? [] : SalesPayout.find({ eventId }).sort({ createdAt: -1 }),
    isPartner ? [] : SalesAuditLog.find({ eventId }).sort({ createdAt: -1 }).limit(200)
  ]);

  const evidence = await contractSignedEvidence(rec, event);

  return {
    eventId: toId(event._id),
    eventTitle: event.title,
    eventCode: event.eventCode || '',
    eventDate: event.date,
    eventEndDate: event.endDate || null,
    lifecycleStatus: event.lifecycleStatus,
    model: rec.model,
    modelLabel: rec.model ? MODEL_LABELS[rec.model] : null,
    selectedByName: rec.selectedByName || null,
    selectedAt: iso(rec.selectedAt),
    locked: rec.locked,
    lockedAt: iso(rec.lockedAt),
    lockedByName: rec.lockedByName || null,
    lockReason: rec.lockReason || '',
    contractSignedEvidence: evidence,
    pendingChange: rec.pendingChange && rec.pendingChange.toModel ? {
      toModel: rec.pendingChange.toModel, reason: rec.pendingChange.reason,
      requestedByName: rec.pendingChange.requestedByName, requestedAt: iso(rec.pendingChange.requestedAt)
    } : null,
    modelCAvailable: !!cfg.luminaSelfProductionEnabled,
    seller: seller ? { ...seller, valid: sellerBasic.valid, missing: sellerBasic.missing, legalEntityTypeLabel: LEGAL_TYPE_LABELS[seller.legalEntityType] || 'Chưa khai' } : null,
    sellerMissing: sellerBasic.missing,
    canSelectA: sellerBasic.valid,
    canSelectB: elig.eligible,
    bConditions: elig.items,
    bConditionsMet: elig.conditionsMet,
    bMissing: elig.missing,
    managerApproval: rec.managerApproval && rec.managerApproval.approved ? {
      approved: true, userName: rec.managerApproval.userName, userRole: rec.managerApproval.userRole,
      reason: rec.managerApproval.reason, at: iso(rec.managerApproval.at)
    } : { approved: false },
    financeApproval: rec.financeApproval && rec.financeApproval.approved ? {
      approved: true, userName: rec.financeApproval.userName, userRole: rec.financeApproval.userRole,
      reason: rec.financeApproval.reason, at: iso(rec.financeApproval.at)
    } : { approved: false },
    expectedGross,
    requiredReserve,
    commissionRate: commissionRateOf(rec, cfg),
    reconciliationPeriodDays: rec.reconciliationPeriodDays || cfg.reconciliationPeriodDays,
    escrowAccount: rec.escrowAccount || {},
    moneyFlow: rec.model === 'A' ? {
      receivingAccountOwner: 'Khách (người bán) – tài khoản & cổng thanh toán của khách',
      ticketInvoiceIssuer: 'Khách (người bán) xuất hóa đơn vé',
      luminaInvoice: 'Lumina xuất hóa đơn phí hệ thống & dịch vụ',
      reconciliation: 'Lumina đối soát phí dịch vụ với khách theo hợp đồng dịch vụ'
    } : rec.model === 'B' ? {
      receivingAccountOwner: 'Tài khoản thu hộ riêng do Lumina quản lý (tách biệt tiền Lumina)',
      ticketInvoiceIssuer: 'Khách (người bán) xuất hóa đơn vé',
      luminaInvoice: 'Lumina xuất hóa đơn hoa hồng',
      reconciliation: 'Đối soát theo kỳ: vé bán, hoàn, hoa hồng, đã chuyển, còn giữ – có người duyệt, gửi bảng cho khách'
    } : rec.model === 'C' ? {
      receivingAccountOwner: 'Tài khoản Lumina',
      ticketInvoiceIssuer: 'Lumina xuất hóa đơn vé',
      luminaInvoice: 'Doanh thu vé của Lumina',
      reconciliation: 'Đối soát nội bộ'
    } : null,
    balances,
    payoutLimits: limits,
    ledger,
    ledgerChainValid: chain ? chain.valid : null,
    ledgerChainBrokenAt: chain ? chain.brokenAtSeq : null,
    reconciliations: recons.map((r) => formatRecon(r, event)),
    payouts: payouts.map(formatPayout),
    auditLogs: logs.map(formatAudit),
    cancellation: rec.cancellation && rec.cancellation.cancelled ? {
      cancelled: true, reason: rec.cancellation.reason, at: iso(rec.cancellation.at), byName: rec.cancellation.byName,
      refundedAmount: rec.cancellation.refundedAmount, reserveApplied: rec.cancellation.reserveApplied,
      receivableFromCustomer: rec.cancellation.receivableFromCustomer
    } : { cancelled: false },
    config: formatConfig(cfg)
  };
}

async function listEvents({ search }, context) {
  await getActor(context, ROLES.INTERNAL);
  const filter = {};
  if (search) filter.title = { $regex: String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  const events = await Event.find(filter).sort({ date: -1 }).limit(300)
    .select('title eventCode date endDate lifecycleStatus customerId customerName venueName');
  const ids = events.map((e) => e._id);
  const recs = await EventSalesModel.find({ eventId: { $in: ids } });
  const recMap = new Map(recs.map((r) => [toId(r.eventId), r]));
  const sellerIds = [...new Set(events.map((e) => toId((recMap.get(toId(e._id)) || {}).sellerUserId || e.customerId)).filter(Boolean))];
  const sellers = new Map();
  for (const sid of sellerIds) sellers.set(sid, await loadSeller(sid));

  return events.map((e) => {
    const rec = recMap.get(toId(e._id));
    const sid = toId((rec && rec.sellerUserId) || e.customerId);
    const seller = sid ? sellers.get(sid) : null;
    const basic = checkSellerBasic(seller);
    const verifiedCount = rec ? rec.conditions.filter((c) => c.key !== 'SELLER_PROFILE' && c.status === 'VERIFIED').length + (checkSellerFull(seller).valid ? 1 : 0) : (checkSellerFull(seller).valid ? 1 : 0);
    const approvals = rec ? (rec.managerApproval && rec.managerApproval.approved ? 1 : 0) + (rec.financeApproval && rec.financeApproval.approved ? 1 : 0) : 0;
    return {
      eventId: toId(e._id), title: e.title, eventCode: e.eventCode || '', date: e.date,
      lifecycleStatus: e.lifecycleStatus, venueName: e.venueName || '',
      customerName: (seller && (seller.companyName || seller.displayName)) || e.customerName || '',
      model: rec ? rec.model : null, locked: rec ? rec.locked : false,
      hasPendingChange: !!(rec && rec.pendingChange && rec.pendingChange.toModel),
      sellerValid: basic.valid,
      bProgress: `${verifiedCount + approvals}/${B_CONDITION_KEYS.length + 2}`,
      bConditionsSubmittedPending: rec ? rec.conditions.filter((c) => c.status === 'SUBMITTED').length : 0,
      cancelled: !!(rec && rec.cancellation && rec.cancellation.cancelled)
    };
  });
}

// ───────────────────────── Chọn / khóa / đổi mô hình ─────────────────────────
async function assertModelAllowed(rec, event, model, cfg) {
  if (!['A', 'B', 'C'].includes(model)) throw new Error('Mô hình không hợp lệ (A, B hoặc C).');
  if (model === 'C' && !cfg.luminaSelfProductionEnabled) {
    throw new Error('Mô hình C chỉ dùng được khi bật cờ cấu hình "Lumina tự sản xuất".');
  }
  if (model === 'A' || model === 'B') {
    const seller = await loadSeller(rec.sellerUserId || event.customerId);
    const basic = checkSellerBasic(seller);
    if (!basic.valid) throw new Error(`Người bán chưa hợp lệ: ${basic.missing.join('; ')}`);
    if (model === 'B') {
      const expectedGross = await expectedGrossOf(event);
      const elig = evaluateBEligibility(rec, seller, requiredReserveOf(expectedGross, cfg));
      if (!elig.eligible) throw new Error(`Sự kiện chưa đủ điều kiện mô hình B. Còn thiếu: ${elig.missing.join(' | ')}`);
    }
    return seller;
  }
  return null;
}

async function selectModel({ eventId, model, reason }, context) {
  const actor = await getActor(context, ROLES.OPERATE);
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện.');
  const [rec, cfg] = await Promise.all([getOrCreateRecord(eventId), getConfig()]);
  if (rec.locked) throw new Error('Mô hình bán vé đã khóa sau khi ký hợp đồng. Hãy gửi yêu cầu đổi mô hình (cần lý do và người duyệt).');
  if (rec.cancellation && rec.cancellation.cancelled) throw new Error('Sự kiện đã hủy show.');
  if (rec.model && rec.model !== model) {
    const ledgerCount = await SalesLedgerEntry.countDocuments({ eventId });
    if (ledgerCount > 0) throw new Error('Sự kiện đã phát sinh dòng tiền trong sổ – không thể đổi mô hình trực tiếp.');
  }
  const seller = await assertModelAllowed(rec, event, model, cfg);
  const old = { model: rec.model };
  rec.model = model;
  rec.selectedBy = actor.id;
  rec.selectedByName = actor.name;
  rec.selectedAt = new Date();
  rec.sellerUserId = rec.sellerUserId || event.customerId || undefined;
  rec.sellerSnapshot = seller;
  if (model === 'B') {
    const c = getCondition(rec, 'AGENCY_CONTRACT');
    rec.commissionRate = c && c.data && c.data.commissionRate != null && c.data.commissionRate !== '' ? Number(c.data.commissionRate) : cfg.defaultCommissionRate;
    rec.reconciliationPeriodDays = c && c.data && c.data.reconciliationPeriodDays ? Number(c.data.reconciliationPeriodDays) : cfg.reconciliationPeriodDays;
  }
  await audit(eventId, 'SALES_MODEL', rec._id, 'MODEL_SELECTED', actor, old, { model }, reason || `Chọn mô hình ${model}`);

  // Khóa ngay nếu hợp đồng đã ký
  const evidence = await contractSignedEvidence(rec, event);
  if (evidence) {
    rec.locked = true;
    rec.lockedAt = new Date();
    rec.lockedBy = actor.id;
    rec.lockedByName = actor.name;
    rec.lockReason = `Tự động khóa: ${evidence}`;
    await audit(eventId, 'SALES_MODEL', rec._id, 'MODEL_LOCKED', actor, { locked: false }, { locked: true, model }, rec.lockReason);
  }
  await rec.save();
  if (['B', 'C'].includes(model)) await syncOrdersToLedger(eventId, actor);
  return buildDetail(eventId, context);
}

async function lockModel({ eventId, reason }, context) {
  const actor = await getActor(context, ROLES.OPERATE);
  const why = requireReason(reason, 'Lý do / số hợp đồng đã ký');
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện.');
  const rec = await getOrCreateRecord(eventId);
  if (!rec.model) throw new Error('Chưa chọn mô hình bán vé.');
  if (rec.locked) throw new Error('Mô hình đã khóa.');
  const evidence = await contractSignedEvidence(rec, event);
  rec.locked = true;
  rec.lockedAt = new Date();
  rec.lockedBy = actor.id;
  rec.lockedByName = actor.name;
  rec.lockReason = evidence ? `${why} (${evidence})` : `${why} (xác nhận thủ công hợp đồng đã ký)`;
  await rec.save();
  await audit(eventId, 'SALES_MODEL', rec._id, 'MODEL_LOCKED', actor, { locked: false }, { locked: true, model: rec.model }, rec.lockReason);
  return buildDetail(eventId, context);
}

async function requestChange({ eventId, toModel, reason }, context) {
  const actor = await getActor(context, ROLES.OPERATE);
  const why = requireReason(reason);
  const rec = await getOrCreateRecord(eventId);
  if (!rec.locked) throw new Error('Mô hình chưa khóa – có thể chọn lại trực tiếp.');
  if (!['A', 'B', 'C'].includes(toModel) || toModel === rec.model) throw new Error('Mô hình mới không hợp lệ.');
  if (rec.pendingChange && rec.pendingChange.toModel) throw new Error('Đang có yêu cầu đổi mô hình chờ duyệt.');
  rec.pendingChange = { toModel, reason: why, requestedBy: actor.id, requestedByName: actor.name, requestedAt: new Date() };
  await rec.save();
  await audit(eventId, 'SALES_MODEL', rec._id, 'MODEL_CHANGE_REQUESTED', actor, { model: rec.model }, { toModel }, why);
  return buildDetail(eventId, context);
}

async function reviewChange({ eventId, approve, note }, context) {
  const actor = await getActor(context, ROLES.MANAGER);
  const why = requireReason(note, 'Ý kiến duyệt');
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện.');
  const [rec, cfg] = await Promise.all([getOrCreateRecord(eventId), getConfig()]);
  const pc = rec.pendingChange;
  if (!pc || !pc.toModel) throw new Error('Không có yêu cầu đổi mô hình.');
  if (toId(pc.requestedBy) === toId(actor.id)) throw new Error('Người duyệt phải khác người gửi yêu cầu.');
  const old = { model: rec.model, pendingChange: { toModel: pc.toModel, reason: pc.reason } };
  if (approve) {
    if (['B', 'C'].includes(rec.model)) {
      const b = await balancesOf(eventId);
      if (b.held !== 0 || b.reserveBalance !== 0 || b.receivableBalance !== 0) {
        throw new Error('Mô hình hiện tại còn số dư (tiền đang giữ / quỹ hoàn vé / công nợ). Phải tất toán trước khi đổi.');
      }
    }
    const seller = await assertModelAllowed(rec, event, pc.toModel, cfg);
    rec.model = pc.toModel;
    rec.sellerSnapshot = seller;
    rec.selectedBy = actor.id;
    rec.selectedByName = actor.name;
    rec.selectedAt = new Date();
  }
  rec.pendingChange = { toModel: null };
  await rec.save();
  await audit(eventId, 'SALES_MODEL', rec._id, approve ? 'MODEL_CHANGE_APPROVED' : 'MODEL_CHANGE_REJECTED', actor, old, { model: rec.model }, why);
  if (approve && ['B', 'C'].includes(rec.model)) await syncOrdersToLedger(eventId, actor);
  return buildDetail(eventId, context);
}

// ───────────────────────── Người bán ─────────────────────────
async function setSeller({ eventId, sellerUserId, reason }, context) {
  const actor = await getActor(context, ROLES.OPERATE);
  const rec = await getOrCreateRecord(eventId);
  if (rec.locked) throw new Error('Mô hình đã khóa – không đổi người bán.');
  const u = await User.findById(sellerUserId).select('role fullname username');
  if (!u) throw new Error('Không tìm thấy tài khoản khách.');
  const old = { sellerUserId: toId(rec.sellerUserId) };
  rec.sellerUserId = u._id;
  await revokeApprovalsIfAny(rec, actor, 'Đổi người bán');
  await rec.save();
  await Event.updateOne({ _id: eventId }, { $set: { customerId: u._id, customerName: u.fullname || u.username } });
  await audit(eventId, 'SELLER_PROFILE', rec._id, 'SELLER_ASSIGNED', actor, old, { sellerUserId: toId(u._id) }, reason || 'Gắn người bán cho sự kiện');
  return buildDetail(eventId, context);
}

async function upsertSellerProfile({ userId, input, reason }, context) {
  const u = context && context.user;
  const isSelf = u && toId(u.id) === toId(userId);
  const actor = await getActor(context, isSelf ? undefined : [...ROLES.OPERATE, ...ROLES.FINANCE]);
  const user = await User.findById(userId);
  if (!user) throw new Error('Không tìm thấy tài khoản khách.');
  const allowed = ['companyName', 'taxCode', 'address', 'legalEntityType', 'legalRepresentative', 'representativeTitle',
    'businessLicenseUrl', 'businessLicenseFileName', 'contactPerson', 'phone', 'email'];
  const patch = {};
  allowed.forEach((k) => { if (input[k] !== undefined && input[k] !== null) patch[k] = String(input[k]).trim(); });
  if (patch.legalEntityType && !['COMPANY', 'HOUSEHOLD_BUSINESS', 'INDIVIDUAL'].includes(patch.legalEntityType)) {
    throw new Error('Loại hình người bán không hợp lệ.');
  }
  if (patch.taxCode && !TAX_CODE_REGEX.test(patch.taxCode)) throw new Error('MST không đúng định dạng (10 hoặc 13 số, dạng 0123456789-001).');
  let profile = await PartnerProfile.findOne({ userId });
  const old = profile ? allowed.reduce((o, k) => ({ ...o, [k]: profile[k] }), {}) : null;
  if (!profile) profile = new PartnerProfile({ userId });
  Object.assign(profile, patch);
  await profile.save();
  // Đồng bộ các trường hóa đơn sang User để các màn hình cũ dùng chung
  const userPatch = {};
  if (patch.companyName) userPatch.companyName = patch.companyName;
  if (patch.taxCode) userPatch.taxCode = patch.taxCode;
  if (patch.address) userPatch.businessAddress = patch.address;
  if (Object.keys(userPatch).length) await User.updateOne({ _id: userId }, { $set: userPatch });

  // Ghi nhật ký cho mọi sự kiện mà khách này là người bán
  const recs = await EventSalesModel.find({ sellerUserId: userId }).select('_id eventId');
  if (recs.length === 0) await audit(null, 'SELLER_PROFILE', userId, 'SELLER_PROFILE_UPDATED', actor, old, patch, reason || 'Cập nhật hồ sơ người bán');
  for (const r of recs) await audit(r.eventId, 'SELLER_PROFILE', userId, 'SELLER_PROFILE_UPDATED', actor, old, patch, reason || 'Cập nhật hồ sơ người bán');
  return loadSeller(userId);
}

async function listSellerCandidates(context) {
  await getActor(context, ROLES.INTERNAL);
  const users = await User.find({ role: { $in: ['PARTNER', 'MEMBER'] }, status: { $ne: 'DEACTIVATED' } })
    .select('fullname username companyName taxCode role').limit(500);
  return users.map((u) => ({ userId: toId(u._id), name: u.fullname || u.username, companyName: u.companyName || '', taxCode: u.taxCode || '', role: u.role }));
}

// ───────────────────────── Điều kiện B ─────────────────────────
async function submitCondition({ eventId, key, fileUrl, fileName, note, dataJson }, context) {
  const meta = CONDITION_META[key];
  if (!meta) throw new Error('Điều kiện không hợp lệ.');
  if (meta.auto) throw new Error('Điều kiện này được kiểm tra tự động từ hồ sơ người bán.');
  const actor = await getActor(context, meta.submitRoles);
  const rec = await getOrCreateRecord(eventId);
  if (rec.locked && rec.model === 'B') throw new Error('Mô hình B đã khóa – hồ sơ điều kiện không sửa được.');
  const c = getCondition(rec, key);
  let data = {};
  if (dataJson) {
    try { data = JSON.parse(dataJson) || {}; } catch (e) { throw new Error('Dữ liệu điều kiện không hợp lệ.'); }
  }
  const finalFileUrl = fileUrl || c.fileUrl;
  if (meta.requiresFile && !finalFileUrl) throw new Error(`Cần tải lên file cho "${meta.label}".`);

  // Kiểm tra dữ liệu bắt buộc theo từng điều kiện
  if (key === 'AGENCY_CONTRACT') {
    if (data.commissionRate === undefined || data.commissionRate === '' || isNaN(Number(data.commissionRate)) || Number(data.commissionRate) < 0 || Number(data.commissionRate) > 100) throw new Error('Hợp đồng đại lý: cần mức hoa hồng (%) hợp lệ.');
    if (!data.reconciliationPeriodDays || Number(data.reconciliationPeriodDays) < 1) throw new Error('Hợp đồng đại lý: cần kỳ đối soát (ngày).');
    if (!data.refundLiability) throw new Error('Hợp đồng đại lý: cần ghi rõ ai chịu hoàn vé khi hủy.');
    if (!data.signedDate) throw new Error('Hợp đồng đại lý: cần ngày ký.');
    if (!data.ticketOwnershipConfirmed) throw new Error('Hợp đồng đại lý: cần xác nhận hợp đồng ghi rõ vé thuộc khách.');
  }
  if (key === 'REFUND_RESERVE') {
    if (!(Number(data.amount) > 0)) throw new Error('Quỹ hoàn vé: cần số tiền đã nạp / giá trị bảo đảm.');
    if (!data.form) throw new Error('Quỹ hoàn vé: cần hình thức (nạp quỹ / bảo lãnh ngân hàng / khác).');
  }
  if (key === 'ESCROW_ACCOUNT') {
    if (!data.bankName || !data.accountNumber || !data.accountName) throw new Error('Tài khoản thu hộ: cần ngân hàng, số tài khoản, tên tài khoản.');
    if (!data.segregated) throw new Error('Tài khoản thu hộ phải tách biệt với tiền của Lumina (xác nhận ô "tách biệt").');
  }
  if (key === 'INVOICE_METHOD') {
    if (!data.ticketInvoiceBySeller || !data.commissionInvoiceByLumina) throw new Error('Cần xác nhận: vé do khách xuất hóa đơn, hoa hồng do Lumina xuất hóa đơn.');
  }
  if (key === 'PERMIT_HOLDER') {
    if (!['CUSTOMER', 'LUMINA'].includes(data.holder)) throw new Error('Cần chọn người đứng tên xin giấy phép (Khách hoặc Lumina).');
  }

  const old = { status: c.status, fileUrl: c.fileUrl, data: c.data };
  c.fileUrl = finalFileUrl || '';
  c.fileName = fileName || c.fileName || '';
  c.note = note || '';
  c.data = data;
  c.submittedBy = actor.id;
  c.submittedByName = actor.name;
  c.submittedAt = new Date();
  c.rejectReason = '';
  c.verifiedBy = undefined; c.verifiedByName = ''; c.verifiedAt = undefined;
  c.status = 'SUBMITTED';

  // Tài chính tự xác nhận cách xuất hóa đơn ngay khi nộp
  if (key === 'INVOICE_METHOD') {
    c.status = 'VERIFIED';
    c.verifiedBy = actor.id; c.verifiedByName = actor.name; c.verifiedAt = new Date();
  }
  if (key === 'ESCROW_ACCOUNT') {
    rec.escrowAccount = { bankName: data.bankName, accountNumber: data.accountNumber, accountName: data.accountName };
  }
  rec.markModified('conditions');
  await revokeApprovalsIfAny(rec, actor, `Hồ sơ điều kiện "${meta.label}" thay đổi`);
  await rec.save();
  await audit(eventId, 'CONDITION', key, 'CONDITION_SUBMITTED', actor, old, { status: c.status, fileUrl: c.fileUrl, data }, note || `Nộp hồ sơ: ${meta.label}`);
  return buildDetail(eventId, context);
}

async function verifyCondition({ eventId, key, approve, reason }, context) {
  const meta = CONDITION_META[key];
  if (!meta || meta.auto) throw new Error('Điều kiện không hợp lệ.');
  const actor = await getActor(context, meta.verifyRoles);
  const why = approve ? (reason || 'Đã kiểm tra hồ sơ') : requireReason(reason, 'Lý do từ chối');
  const event = await Event.findById(eventId);
  const [rec, cfg] = await Promise.all([getOrCreateRecord(eventId), getConfig()]);
  if (rec.locked && rec.model === 'B') throw new Error('Mô hình B đã khóa.');
  const c = getCondition(rec, key);
  if (c.status !== 'SUBMITTED') throw new Error('Điều kiện chưa ở trạng thái "Đã nộp".');
  if (approve && key === 'REFUND_RESERVE') {
    const required = requiredReserveOf(await expectedGrossOf(event), cfg);
    if (Number(c.data.amount || 0) < required) {
      throw new Error(`Quỹ hoàn vé chưa đủ: ${Number(c.data.amount || 0).toLocaleString('vi-VN')}đ < ${required.toLocaleString('vi-VN')}đ.`);
    }
  }
  const old = { status: c.status };
  if (approve) {
    c.status = 'VERIFIED';
    c.verifiedBy = actor.id; c.verifiedByName = actor.name; c.verifiedAt = new Date();
  } else {
    c.status = 'REJECTED';
    c.rejectReason = why;
  }
  rec.markModified('conditions');
  if (!approve) await revokeApprovalsIfAny(rec, actor, `Từ chối điều kiện "${meta.label}"`);
  await rec.save();

  // Ghi nhận quỹ hoàn vé vào sổ khi Tài chính xác nhận (chỉ phần chênh lệch nạp thêm)
  if (approve && key === 'REFUND_RESERVE' && c.data.form === 'CASH_DEPOSIT') {
    const b = await balancesOf(eventId);
    const delta = round(Number(c.data.amount) - b.reserveDeposited);
    if (delta > 0) {
      await appendLedger(eventId, {
        entryType: 'RESERVE_DEPOSIT', amount: delta, sourceType: 'CONDITION', sourceId: 'REFUND_RESERVE',
        idempotencyKey: `reserve:${eventId}:${round(c.data.amount)}`,
        description: `Khách nạp quỹ hoàn vé (${c.data.reference || 'không có mã tham chiếu'})`
      }, actor);
    }
  }
  await audit(eventId, 'CONDITION', key, approve ? 'CONDITION_VERIFIED' : 'CONDITION_REJECTED', actor, old, { status: c.status }, why);
  return buildDetail(eventId, context);
}

async function approveB({ eventId, side, approve, reason }, context) {
  const roles = side === 'MANAGER' ? ROLES.MANAGER : side === 'FINANCE' ? ROLES.FINANCE : null;
  if (!roles) throw new Error('Bên duyệt không hợp lệ (MANAGER hoặc FINANCE).');
  const actor = await getActor(context, roles);
  const why = requireReason(reason, 'Lý do duyệt');
  const event = await Event.findById(eventId);
  const [rec, cfg] = await Promise.all([getOrCreateRecord(eventId), getConfig()]);
  if (rec.locked && rec.model === 'B') throw new Error('Mô hình B đã khóa.');
  const seller = await loadSeller(rec.sellerUserId || event.customerId);
  const elig = evaluateBEligibility(rec, seller, requiredReserveOf(await expectedGrossOf(event), cfg));
  if (approve && !elig.conditionsMet) {
    throw new Error(`Chưa thể duyệt – còn thiếu điều kiện: ${elig.items.filter((i) => !i.met).map((i) => i.label).join('; ')}`);
  }
  const field = side === 'MANAGER' ? 'managerApproval' : 'financeApproval';
  const other = side === 'MANAGER' ? rec.financeApproval : rec.managerApproval;
  if (approve && other && other.approved && toId(other.userId) === toId(actor.id)) {
    throw new Error('Quản lý và Tài chính phải là hai người khác nhau.');
  }
  const old = rec[field] ? { approved: rec[field].approved, userName: rec[field].userName } : null;
  rec[field] = approve
    ? { approved: true, userId: actor.id, userName: actor.name, userRole: actor.role, reason: why, at: new Date() }
    : {};
  await rec.save();
  await audit(eventId, 'APPROVAL', side, approve ? `${side}_APPROVED` : `${side}_APPROVAL_WITHDRAWN`, actor, old, { approved: !!approve }, why);
  return buildDetail(eventId, context);
}

// ───────────────────────── Đối soát theo kỳ ─────────────────────────
async function createReconciliation({ eventId, periodEnd, notes }, context) {
  const actor = await getActor(context, [...ROLES.FINANCE, ...ROLES.MANAGER]);
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện.');
  const [rec, cfg] = await Promise.all([getOrCreateRecord(eventId), getConfig()]);
  if (rec.model !== 'B') throw new Error('Đối soát theo kỳ áp dụng cho mô hình B.');
  const draft = await SalesReconciliation.findOne({ eventId, status: 'DRAFT' });
  if (draft) throw new Error(`Đang có bảng đối soát kỳ ${draft.periodNo} ở trạng thái nháp – duyệt hoặc hủy trước.`);
  await syncOrdersToLedger(eventId, actor);

  const last = await SalesReconciliation.findOne({ eventId, status: { $ne: 'VOIDED' } }).sort({ periodNo: -1 });
  const lastAny = await SalesReconciliation.findOne({ eventId }).sort({ periodNo: -1 });
  const firstEntry = await SalesLedgerEntry.findOne({ eventId }).sort({ seq: 1 });
  const start = last ? last.periodEnd : (firstEntry ? new Date(firstEntry.recordedAt.getTime() - 1000) : (rec.selectedAt || event.createdAt || new Date()));
  const end = periodEnd ? new Date(periodEnd) : new Date();
  if (isNaN(end.getTime()) || end > new Date()) throw new Error('Ngày cuối kỳ không hợp lệ (không được ở tương lai).');
  if (end <= start) throw new Error('Ngày cuối kỳ phải sau ngày đầu kỳ.');

  const all = await SalesLedgerEntry.find({ eventId, recordedAt: { $lte: end } }).sort({ seq: 1 });
  const inPeriod = all.filter((e) => e.recordedAt > start);
  const per = computeBalances(inPeriod);
  const cum = computeBalances(all);
  const rate = commissionRateOf(rec, cfg);
  const commissionTarget = round((cum.netSales * rate) / 100);
  const commissionToBook = commissionTarget - cum.commission;

  const r = await SalesReconciliation.create({
    eventId,
    periodNo: lastAny ? lastAny.periodNo + 1 : 1,
    periodStart: start,
    periodEnd: end,
    ticketsSoldCount: per.ticketsSoldCount,
    ticketsSoldAmount: per.sales,
    refundCount: per.refundCount,
    refundAmount: per.refunds,
    commissionAmount: per.commission + commissionToBook,
    commissionToBook,
    transferredAmount: per.transferred,
    cumulativeSales: cum.sales,
    cumulativeRefunds: cum.refunds,
    cumulativeCommission: commissionTarget,
    cumulativeTransferred: cum.transferred,
    heldBalance: cum.held - commissionToBook,
    reserveBalance: cum.reserveBalance,
    receivableBalance: cum.receivableBalance,
    commissionRate: rate,
    status: 'DRAFT',
    preparedBy: actor.id,
    preparedByName: actor.name,
    notes: notes || ''
  });
  await audit(eventId, 'RECONCILIATION', r._id, 'RECONCILIATION_CREATED', actor, null, formatRecon(r), notes || `Lập bảng đối soát kỳ ${r.periodNo}`);
  return buildDetail(eventId, context);
}

async function approveReconciliation({ reconciliationId, note }, context) {
  const actor = await getActor(context, [...ROLES.FINANCE, ...ROLES.MANAGER]);
  const r = await SalesReconciliation.findById(reconciliationId);
  if (!r) throw new Error('Không tìm thấy bảng đối soát.');
  if (r.status !== 'DRAFT') throw new Error('Chỉ duyệt được bảng đối soát ở trạng thái nháp.');
  if (toId(r.preparedBy) === toId(actor.id)) throw new Error('Người duyệt bảng đối soát phải khác người lập.');
  const why = requireReason(note, 'Ý kiến duyệt');

  if (r.commissionToBook > 0) {
    await appendLedger(r.eventId, {
      entryType: 'COMMISSION', amount: r.commissionToBook, sourceType: 'RECONCILIATION', sourceId: r._id,
      idempotencyKey: `recon-commission:${r._id}`, description: `Hoa hồng ${r.commissionRate}% – đối soát kỳ ${r.periodNo}`
    }, actor);
  } else if (r.commissionToBook < 0) {
    await appendLedger(r.eventId, {
      entryType: 'COMMISSION_REVERSAL', amount: -r.commissionToBook, sourceType: 'RECONCILIATION', sourceId: r._id,
      idempotencyKey: `recon-commission:${r._id}`, description: `Đảo hoa hồng do hoàn vé – đối soát kỳ ${r.periodNo}`
    }, actor);
  }
  const cover = await coverShortfall(r.eventId, actor, `Đối soát kỳ ${r.periodNo}`, `recon-shortfall:${r._id}`);

  await SalesReconciliation.updateOne({ _id: r._id, status: 'DRAFT' }, {
    $set: {
      status: 'APPROVED', approvedBy: actor.id, approvedByName: actor.name, approvedAt: new Date(), approvalNote: why,
      ...(cover.reserveApplied || cover.receivable ? {
        heldBalance: r.heldBalance + cover.reserveApplied + cover.receivable,
        reserveBalance: r.reserveBalance - cover.reserveApplied,
        receivableBalance: r.receivableBalance + cover.receivable
      } : {})
    }
  });
  await audit(r.eventId, 'RECONCILIATION', r._id, 'RECONCILIATION_APPROVED', actor, { status: 'DRAFT' }, { status: 'APPROVED', ...cover }, why);
  return buildDetail(r.eventId, context);
}

async function sendReconciliation({ reconciliationId }, context) {
  const actor = await getActor(context, [...ROLES.FINANCE, ...ROLES.MANAGER]);
  const r = await SalesReconciliation.findById(reconciliationId);
  if (!r) throw new Error('Không tìm thấy bảng đối soát.');
  if (r.status !== 'APPROVED') throw new Error('Chỉ gửi khách bảng đối soát đã duyệt.');
  await SalesReconciliation.updateOne({ _id: r._id, status: 'APPROVED' }, { $set: { status: 'SENT_TO_CUSTOMER', sentAt: new Date(), sentByName: actor.name } });
  const event = await Event.findById(r.eventId).select('title customerId');
  const rec = await EventSalesModel.findOne({ eventId: r.eventId }).select('sellerUserId');
  const customerId = (rec && rec.sellerUserId) || (event && event.customerId);
  if (customerId) {
    await Notification.create({
      userId: customerId, type: 'PAYMENT', title: `Bảng đối soát vé kỳ ${r.periodNo} – ${event.title}`,
      message: `Bán ${r.ticketsSoldAmount.toLocaleString('vi-VN')}đ, hoàn ${r.refundAmount.toLocaleString('vi-VN')}đ, hoa hồng ${r.commissionAmount.toLocaleString('vi-VN')}đ, đã chuyển ${r.transferredAmount.toLocaleString('vi-VN')}đ, còn giữ ${r.heldBalance.toLocaleString('vi-VN')}đ.`
    });
  }
  await audit(r.eventId, 'RECONCILIATION', r._id, 'RECONCILIATION_SENT', actor, { status: 'APPROVED' }, { status: 'SENT_TO_CUSTOMER' }, 'Gửi bảng đối soát cho khách');
  return buildDetail(r.eventId, context);
}

async function voidReconciliation({ reconciliationId, reason }, context) {
  const actor = await getActor(context, [...ROLES.FINANCE, ...ROLES.MANAGER]);
  const why = requireReason(reason);
  const r = await SalesReconciliation.findById(reconciliationId);
  if (!r) throw new Error('Không tìm thấy bảng đối soát.');
  if (r.status !== 'DRAFT') throw new Error('Chỉ hủy được bảng nháp. Bảng đã duyệt không sửa/xóa.');
  await SalesReconciliation.updateOne({ _id: r._id, status: 'DRAFT' }, { $set: { status: 'VOIDED' } });
  await audit(r.eventId, 'RECONCILIATION', r._id, 'RECONCILIATION_VOIDED', actor, { status: 'DRAFT' }, { status: 'VOIDED' }, why);
  return buildDetail(r.eventId, context);
}

// ───────────────────────── Chuyển tiền cho khách ─────────────────────────
async function requestPayout({ eventId, type, amount, reason, guaranteeType, guaranteeDescription, guaranteeValue, guaranteeFileUrl, guaranteeFileName }, context) {
  const actor = await getActor(context, [...ROLES.OPERATE, ...ROLES.FINANCE]);
  const why = requireReason(reason);
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện.');
  const [rec, cfg] = await Promise.all([getOrCreateRecord(eventId), getConfig()]);
  if (rec.model !== 'B') throw new Error('Chuyển tiền thu hộ chỉ áp dụng cho mô hình B.');
  if (rec.cancellation && rec.cancellation.cancelled) throw new Error('Sự kiện đã hủy show – tiền đang giữ dùng để hoàn vé.');
  if (!['ADVANCE', 'FINAL'].includes(type)) throw new Error('Loại chuyển tiền không hợp lệ.');
  const amt = round(amount);
  if (!(amt > 0)) throw new Error('Số tiền phải lớn hơn 0.');
  await syncOrdersToLedger(eventId, actor);
  const balances = await balancesOf(eventId);
  const lim = await payoutLimits(rec, event, cfg, balances);

  if (type === 'FINAL') {
    if (!lim.finalPayoutAllowed) throw new Error(`Chuyển tiền cho khách mặc định sau ngày diễn (từ ${lim.finalPayoutFrom ? new Date(lim.finalPayoutFrom).toLocaleDateString('vi-VN') : 'ngày diễn'}). Trước đó chỉ có thể ứng trước một phần.`);
    if (amt > lim.availableForFinal) throw new Error(`Vượt số tiền có thể chuyển: tối đa ${lim.availableForFinal.toLocaleString('vi-VN')}đ.`);
  } else {
    if (!cfg.advancePayoutEnabled) throw new Error('Cấu hình đang tắt ứng trước.');
    if (!lim.advanceAllowed) throw new Error('Đã qua ngày diễn – dùng lệnh chuyển tiền cuối kỳ.');
    if (!guaranteeType || !guaranteeDescription) throw new Error('Ứng trước cần có đảm bảo (loại và mô tả đảm bảo).');
    if (!(Number(guaranteeValue) > 0) && !guaranteeFileUrl) throw new Error('Ứng trước cần giá trị đảm bảo hoặc file chứng từ đảm bảo.');
    if (amt > lim.advanceAvailable) throw new Error(`Vượt hạn mức ứng trước (${cfg.advancePayoutMaxRate}% tiền vé ròng): còn tối đa ${lim.advanceAvailable.toLocaleString('vi-VN')}đ.`);
  }
  const p = await SalesPayout.create({
    eventId, type, amount: amt, reason: why,
    guarantee: { type: guaranteeType || '', description: guaranteeDescription || '', value: Number(guaranteeValue) || 0, fileUrl: guaranteeFileUrl || '', fileName: guaranteeFileName || '' },
    requestedBy: actor.id, requestedByName: actor.name
  });
  await audit(eventId, 'PAYOUT', p._id, 'PAYOUT_REQUESTED', actor, null, formatPayout(p), why);
  return buildDetail(eventId, context);
}

async function reviewPayout({ payoutId, approve, note }, context) {
  const actor = await getActor(context, ROLES.MANAGER);
  const why = requireReason(note, 'Ý kiến duyệt');
  const p = await SalesPayout.findById(payoutId);
  if (!p) throw new Error('Không tìm thấy lệnh chuyển tiền.');
  if (p.status !== 'PENDING_APPROVAL') throw new Error('Lệnh không ở trạng thái chờ duyệt.');
  if (toId(p.requestedBy) === toId(actor.id)) throw new Error('Người duyệt phải khác người đề nghị.');
  if (approve) {
    const event = await Event.findById(p.eventId);
    const [rec, cfg] = await Promise.all([getOrCreateRecord(p.eventId), getConfig()]);
    const balances = await balancesOf(p.eventId);
    const lim = await payoutLimits(rec, event, cfg, balances);
    // Hạn mức đã trừ chính lệnh này (đang mở) → cộng lại để so sánh
    const avail = p.type === 'FINAL' ? lim.availableForFinal + p.amount : lim.advanceAvailable + p.amount;
    if (p.type === 'FINAL' && !lim.finalPayoutAllowed) throw new Error('Chưa đến thời điểm chuyển tiền cuối (sau ngày diễn).');
    if (p.amount > avail) throw new Error(`Số dư/hạn mức hiện không đủ: tối đa ${avail.toLocaleString('vi-VN')}đ.`);
  }
  p.status = approve ? 'APPROVED' : 'REJECTED';
  p.approvedBy = actor.id; p.approvedByName = actor.name; p.approvedAt = new Date(); p.decisionNote = why;
  await p.save();
  await audit(p.eventId, 'PAYOUT', p._id, approve ? 'PAYOUT_APPROVED' : 'PAYOUT_REJECTED', actor, { status: 'PENDING_APPROVAL' }, { status: p.status }, why);
  return buildDetail(p.eventId, context);
}

async function markPayoutPaid({ payoutId, bankReference }, context) {
  const actor = await getActor(context, ROLES.FINANCE);
  if (!bankReference || !bankReference.trim()) throw new Error('Cần mã giao dịch ngân hàng.');
  const p = await SalesPayout.findById(payoutId);
  if (!p) throw new Error('Không tìm thấy lệnh chuyển tiền.');
  if (p.status !== 'APPROVED') throw new Error('Chỉ chi lệnh đã được duyệt.');
  const b = await balancesOf(p.eventId);
  if (b.held - b.receivableBalance < p.amount) throw new Error('Tiền đang giữ không đủ để chi lệnh này.');
  const entry = await appendLedger(p.eventId, {
    entryType: p.type === 'ADVANCE' ? 'PAYOUT_ADVANCE' : 'PAYOUT_FINAL', amount: p.amount,
    sourceType: 'PAYOUT', sourceId: p._id, idempotencyKey: `payout:${p._id}`,
    description: `${p.type === 'ADVANCE' ? 'Ứng trước' : 'Chuyển tiền vé'} cho khách – GD ${bankReference.trim()}`
  }, actor);
  p.status = 'PAID'; p.paidBy = actor.id; p.paidByName = actor.name; p.paidAt = new Date();
  p.bankReference = bankReference.trim(); p.ledgerEntryId = entry && entry._id;
  await p.save();
  await audit(p.eventId, 'PAYOUT', p._id, 'PAYOUT_PAID', actor, { status: 'APPROVED' }, { status: 'PAID', bankReference: p.bankReference }, 'Đã chuyển tiền cho khách');
  return buildDetail(p.eventId, context);
}

// ───────────────────────── Quỹ & công nợ ─────────────────────────
async function settleReceivable({ eventId, amount, reference }, context) {
  const actor = await getActor(context, ROLES.FINANCE);
  if (!reference) throw new Error('Cần chứng từ / mã giao dịch khách thanh toán.');
  const b = await balancesOf(eventId);
  const amt = round(amount);
  if (!(amt > 0) || amt > b.receivableBalance) throw new Error(`Số tiền không hợp lệ (công nợ còn ${b.receivableBalance.toLocaleString('vi-VN')}đ).`);
  await appendLedger(eventId, { entryType: 'RECEIVABLE_SETTLED', amount: amt, sourceType: 'MANUAL', description: `Khách thanh toán công nợ – ${reference}` }, actor);
  await audit(eventId, 'LEDGER', '', 'RECEIVABLE_SETTLED', actor, { receivable: b.receivableBalance }, { receivable: b.receivableBalance - amt }, reference);
  return buildDetail(eventId, context);
}

async function releaseReserve({ eventId, amount, reason }, context) {
  const actor = await getActor(context, ROLES.FINANCE);
  const why = requireReason(reason);
  const event = await Event.findById(eventId);
  const evDate = eventDateOf(event);
  if (evDate && new Date() < evDate) throw new Error('Chỉ hoàn quỹ hoàn vé cho khách sau ngày diễn.');
  const b = await balancesOf(eventId);
  if (b.receivableBalance > 0) throw new Error('Khách còn công nợ – cấn trừ trước khi hoàn quỹ.');
  const amt = round(amount);
  if (!(amt > 0) || amt > b.reserveBalance) throw new Error(`Số tiền không hợp lệ (quỹ còn ${b.reserveBalance.toLocaleString('vi-VN')}đ).`);
  await appendLedger(eventId, { entryType: 'RESERVE_RELEASE', amount: amt, sourceType: 'MANUAL', description: `Hoàn quỹ hoàn vé cho khách – ${why}` }, actor);
  await audit(eventId, 'LEDGER', '', 'RESERVE_RELEASED', actor, { reserve: b.reserveBalance }, { reserve: b.reserveBalance - amt }, why);
  return buildDetail(eventId, context);
}

// ───────────────────────── Hủy show ─────────────────────────
async function cancelShow({ eventId, reason, keepCommission }, context) {
  const actor = await getActor(context, ROLES.MANAGER);
  const why = requireReason(reason, 'Lý do hủy show');
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện.');
  const [rec, cfg] = await Promise.all([getOrCreateRecord(eventId), getConfig()]);
  if (!['B', 'C'].includes(rec.model)) throw new Error('Quy trình hoàn vé từ khoản đang giữ áp dụng cho mô hình B/C. Với mô hình A, khách tự hoàn vé từ tài khoản của khách.');
  if (rec.cancellation && rec.cancellation.cancelled) throw new Error('Sự kiện đã được hủy trước đó.');
  await syncOrdersToLedger(eventId, actor);

  // 1. Hoàn toàn bộ vé đã bán
  const orders = await Order.find({ eventId, status: { $in: ['Paid', 'CheckedIn'] } });
  let refunded = 0;
  for (const o of orders) {
    o.status = 'Cancelled';
    o.refundAmount = o.totalAmount;
    o.cancelledAt = new Date();
    await o.save();
    await recordOrderEntries(o, actor);
    refunded += o.totalAmount;
  }

  // 2. Hoa hồng theo hợp đồng: mặc định đảo hoa hồng trên vé đã hoàn
  const b1 = await balancesOf(eventId);
  if (!keepCommission && rec.model === 'B') {
    const rate = commissionRateOf(rec, cfg);
    const target = round((b1.netSales * rate) / 100);
    const delta = target - b1.commission;
    if (delta < 0) {
      await appendLedger(eventId, {
        entryType: 'COMMISSION_REVERSAL', amount: -delta, sourceType: 'CANCELLATION',
        idempotencyKey: `cancel-commission:${eventId}`, description: 'Đảo hoa hồng do hủy show'
      }, actor);
    }
  }

  // 3. Hủy các lệnh chuyển tiền chưa chi
  const open = await SalesPayout.find({ eventId, status: { $in: ['PENDING_APPROVAL', 'APPROVED'] } });
  for (const p of open) {
    p.status = 'CANCELLED'; p.decisionNote = `Tự động hủy do hủy show: ${why}`;
    await p.save();
    await audit(eventId, 'PAYOUT', p._id, 'PAYOUT_CANCELLED', actor, { status: 'OPEN' }, { status: 'CANCELLED' }, 'Hủy show');
  }

  // 4. Hoàn từ khoản đang giữ; thiếu thì dùng quỹ hoàn vé, phần còn thiếu ghi công nợ phải thu từ khách
  const cover = await coverShortfall(eventId, actor, 'Hủy show', `cancel-shortfall:${eventId}`);

  rec.cancellation = {
    cancelled: true, reason: why, at: new Date(), by: actor.id, byName: actor.name,
    refundedAmount: refunded, reserveApplied: cover.reserveApplied, receivableFromCustomer: cover.receivable
  };
  await rec.save();

  const fromStatus = event.lifecycleStatus;
  event.lifecycleStatus = 'CANCELLED';
  event.status = 'Cancelled';
  event.lifecycleHistory = event.lifecycleHistory || [];
  event.lifecycleHistory.push({ fromStatus, toStatus: 'CANCELLED', changedBy: actor.id, reason: `Hủy show: ${why}`, changedAt: new Date() });
  await event.save();

  await audit(eventId, 'CANCELLATION', rec._id, 'SHOW_CANCELLED', actor, { lifecycleStatus: fromStatus },
    { lifecycleStatus: 'CANCELLED', refunded, ...cover, keepCommission: !!keepCommission }, why);
  return buildDetail(eventId, context);
}

// ───────────────────────── Cấu hình ─────────────────────────
async function updateConfig({ input, reason }, context) {
  const actor = await getActor(context, ROLES.CONFIG);
  const why = requireReason(reason);
  const cfg = await getConfig();
  const fields = ['luminaSelfProductionEnabled', 'refundReserveRate', 'refundReserveMinAmount', 'advancePayoutEnabled',
    'advancePayoutMaxRate', 'finalPayoutDaysAfterEvent', 'defaultCommissionRate', 'reconciliationPeriodDays'];
  const old = {}; const next = {};
  fields.forEach((f) => {
    if (input[f] !== undefined && input[f] !== null && input[f] !== cfg[f]) {
      if (typeof cfg[f] === 'number' && (isNaN(Number(input[f])) || Number(input[f]) < 0)) throw new Error(`Giá trị ${f} không hợp lệ.`);
      old[f] = cfg[f]; next[f] = input[f]; cfg[f] = input[f];
    }
  });
  if (['refundReserveRate', 'advancePayoutMaxRate', 'defaultCommissionRate'].some((f) => cfg[f] > 100)) throw new Error('Tỷ lệ % không được vượt 100.');
  if (Object.keys(next).length === 0) throw new Error('Không có thay đổi nào.');
  cfg.updatedBy = actor.id; cfg.updatedByName = actor.name;
  await cfg.save();
  await audit(null, 'CONFIG', 'GLOBAL', 'CONFIG_UPDATED', actor, old, next, why);
  return formatConfig(cfg);
}

async function configLogs(context) {
  await getActor(context, ROLES.INTERNAL);
  const logs = await SalesAuditLog.find({ entityType: 'CONFIG' }).sort({ createdAt: -1 }).limit(100);
  return logs.map(formatAudit);
}

// ───────────────────────── Cổng mở bán (dùng cho lifecycle) ─────────────────────────
async function checkTicketingReadiness(eventId) {
  const rec = await EventSalesModel.findOne({ eventId });
  const missing = [];
  if (!rec || !rec.model) {
    missing.push('Chưa chọn mô hình bán vé (A – khách tự bán / B – Lumina bán hộ)');
    return { ready: false, missing };
  }
  if (!rec.locked) missing.push('Mô hình bán vé chưa khóa theo hợp đồng đã ký');
  if (rec.pendingChange && rec.pendingChange.toModel) missing.push('Đang có yêu cầu đổi mô hình chờ duyệt');
  if (rec.cancellation && rec.cancellation.cancelled) missing.push('Sự kiện đã hủy show');
  if (rec.model === 'A' || rec.model === 'B') {
    const event = await Event.findById(eventId);
    const cfg = await getConfig();
    const seller = await loadSeller(rec.sellerUserId || (event && event.customerId));
    const basic = checkSellerBasic(seller);
    if (!basic.valid) missing.push(...basic.missing);
    if (rec.model === 'B') {
      const elig = evaluateBEligibility(rec, seller, requiredReserveOf(await expectedGrossOf(event), cfg));
      if (!elig.eligible) missing.push(...elig.missing);
    }
  }
  return { ready: missing.length === 0, missing, model: rec.model };
}

async function mySalesStatements(context) {
  const actor = await getActor(context);
  const events = await Event.find({ customerId: actor.id }).select('_id title');
  const recs = await EventSalesModel.find({ $or: [{ sellerUserId: actor.id }, { eventId: { $in: events.map((e) => e._id) } }] }).select('eventId');
  const ids = [...new Set([...events.map((e) => toId(e._id)), ...recs.map((r) => toId(r.eventId))])];
  const evMap = new Map((await Event.find({ _id: { $in: ids } }).select('title')).map((e) => [toId(e._id), e]));
  const list = await SalesReconciliation.find({ eventId: { $in: ids }, status: 'SENT_TO_CUSTOMER' }).sort({ sentAt: -1 });
  return list.map((r) => formatRecon(r, evMap.get(toId(r.eventId))));
}

module.exports = {
  ROLES, CONDITION_META, MODEL_LABELS,
  buildDetail, listEvents, listSellerCandidates,
  selectModel, lockModel, requestChange, reviewChange,
  setSeller, upsertSellerProfile,
  submitCondition, verifyCondition, approveB,
  createReconciliation, approveReconciliation, sendReconciliation, voidReconciliation,
  requestPayout, reviewPayout, markPayoutPaid,
  settleReceivable, releaseReserve, cancelShow,
  getConfig, updateConfig, configLogs, formatConfig,
  checkTicketingReadiness, onOrderChanged, verifyLedgerChain, mySalesStatements
};

