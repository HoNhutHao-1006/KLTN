const mongoose = require('mongoose');
const Event = require('../models/Event');
const TicketTier = require('../models/TicketTier');
const Plan = require('../models/Plan');
const EventRequest = require('../models/EventRequest');
const AuditLog = require('../models/AuditLog');
const User = require('../models/User');
const { SeatZone, Seat } = require('../models/Floorplan');

const ALL_ROWS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const DEFAULT_ZONE_COLORS = ['#F59E0B', '#8B5CF6', '#3B82F6', '#10B981', '#EC4899', '#06B6D4'];
const SALES_ADJUST_ALLOWED_ROLES = ['SALES', 'ORGANIZER', 'MANAGER', 'BUSINESS_ADMINISTRATOR', 'ADMIN'];

function normalizeRoleUpper(role) {
  const r = String(role || '').trim().toUpperCase();
  if (r === 'SYSTEM_ADMIN' || r === 'ADMINISTRATOR') return 'ADMIN';
  if (r === 'BIZADMIN') return 'BUSINESS_ADMINISTRATOR';
  return r;
}

function normalizeTierKey(name) {
  return String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function normalizeInputTiers(rawTiers = []) {
  if (!Array.isArray(rawTiers)) return [];
  const cleaned = [];
  const seen = new Set();

  for (let idx = 0; idx < rawTiers.length; idx++) {
    const t = rawTiers[idx] || {};
    const tierName = String(t.tierName || t.name || `Hạng vé ${idx + 1}`).trim();
    if (!tierName) continue;

    const key = normalizeTierKey(tierName);
    if (seen.has(key)) continue;
    seen.add(key);

    const rawDiscount = Number(t.discountPercent || 0);
    const discountPercent = Number.isFinite(rawDiscount)
      ? Math.min(90, Math.max(0, Math.round(rawDiscount * 100) / 100))
      : 0;

    const rawPriceInput = Number(t.price);
    const rawBaseInput = Number(t.basePrice ?? t.listPrice ?? (discountPercent > 0 ? t.originalPrice : undefined));

    let originalPrice = 0;
    let price = 0;

    if (discountPercent > 0) {
      if (Number.isFinite(rawBaseInput) && rawBaseInput > 0) {
        originalPrice = Math.round(rawBaseInput);
        // Nếu người gửi truyền sẵn price đã giảm khớp hoặc không truyền price thì tính chuẩn từ originalPrice & discountPercent
        price = Math.max(0, Math.round(originalPrice * (100 - discountPercent) / 100));
      } else if (Number.isFinite(rawPriceInput) && rawPriceInput >= 0) {
        price = Math.round(rawPriceInput);
        originalPrice = discountPercent < 100
          ? Math.round(price / ((100 - discountPercent) / 100))
          : price;
      }
    } else {
      price = Number.isFinite(rawPriceInput) && rawPriceInput >= 0
        ? Math.round(rawPriceInput)
        : (Number.isFinite(rawBaseInput) && rawBaseInput >= 0 ? Math.round(rawBaseInput) : 0);
      const explicitOrig = Number(t.originalPrice);
      // Khi không áp mã giảm %, giá gốc niêm yết chính bằng giá bán hiện hành (kể cả khi vừa tăng giá hoặc hạ giá niêm yết)
      originalPrice = (t.keepOriginalStrike && Number.isFinite(explicitOrig) && explicitOrig > price)
        ? Math.round(explicitOrig)
        : price;
    }

    const discountRule = discountPercent > 0
      ? (String(t.discountRule || '').trim() || `Giảm ${discountPercent}%`)
      : String(t.discountRule || '').trim();

    const rawCap = Number(t.quantity ?? t.totalQuantity ?? t.capacity);
    const capacity = Number.isFinite(rawCap) && rawCap > 0 ? Math.round(rawCap) : 100;

    const color = t.color || t.zoneColor || DEFAULT_ZONE_COLORS[idx % DEFAULT_ZONE_COLORS.length];

    cleaned.push({
      tierName,
      price,
      originalPrice,
      discountPercent,
      discountRule,
      capacity,
      color
    });
  }

  return cleaned;
}

/**
 * Đồng bộ 1 nguồn sự thật duy nhất giữa:
 * - Bảng giá đăng bán / điều chỉnh tăng - hạ - giảm giá (TicketTier)
 * - Phân khu & giá ghế trên sơ đồ khán đài 2D/3D (SeatZone + Seat)
 * - Tổng sức chứa vé trên hồ sơ Event
 *
 * Bảo toàn toàn bộ các ghế đang giữ (held) hoặc đã bán (booked) khi cập nhật lại giá/số lượng.
 */
async function syncEventTiersAndSeats(eventId, rawTiers, options = {}) {
  const { enableTicketing = true } = options;
  const tiers = normalizeInputTiers(rawTiers);
  if (!eventId || tiers.length === 0) return { tiersCount: 0, totalCapacity: 0 };

  const existingZones = await SeatZone.find({ eventId }).sort({ _id: 1 });
  const existingTiers = await TicketTier.find({ eventId }).sort({ _id: 1 });

  const matchedZoneIds = new Set();
  const matchedTierIds = new Set();
  let totalCapacity = 0;

  for (let idx = 0; idx < tiers.length; idx++) {
    const { tierName, price, originalPrice, discountPercent, discountRule, capacity, color } = tiers[idx];
    totalCapacity += capacity;
    const normKey = normalizeTierKey(tierName);

    const numRows = Math.min(10, Math.max(2, Math.ceil(Math.sqrt(capacity / 2))));
    const seatsPerRow = Math.min(25, Math.max(5, Math.ceil(capacity / numRows)));
    const targetSeatSample = Math.min(capacity, numRows * seatsPerRow, 80);

    // 1. Tìm hoặc cập nhật SeatZone tương ứng
    let zone = existingZones.find(z => !matchedZoneIds.has(String(z._id)) && normalizeTierKey(z.name) === normKey);
    if (!zone && existingZones[idx] && !matchedZoneIds.has(String(existingZones[idx]._id))) {
      const idxZoneKey = normalizeTierKey(existingZones[idx].name);
      const willMatchLater = tiers.slice(idx + 1).some(later => normalizeTierKey(later.tierName) === idxZoneKey);
      if (!willMatchLater) {
        zone = existingZones[idx];
      }
    }

    if (zone) {
      matchedZoneIds.add(String(zone._id));
      zone.name = tierName;
      zone.price = price;
      zone.originalPrice = originalPrice;
      zone.discountPercent = discountPercent;
      zone.discountRule = discountRule;
      zone.zoneColor = zone.zoneColor || color;
      zone.rows = numRows;
      zone.seatsPerRow = seatsPerRow;
      await zone.save();
    } else {
      zone = await SeatZone.create({
        eventId,
        name: tierName,
        zoneColor: color,
        price,
        originalPrice,
        discountPercent,
        discountRule,
        rows: numRows,
        seatsPerRow
      });
      matchedZoneIds.add(String(zone._id));
    }

    // 2. Đồng bộ danh sách Seat trong zone (giữ nguyên ghế đã booked / đang held)
    const activeLocksCount = await Seat.countDocuments({
      zoneId: zone._id,
      status: { $in: ['booked', 'held'] }
    });

    const existingSeats = await Seat.find({ zoneId: zone._id }).select('label status').lean();
    const existingLabels = new Set(existingSeats.map(s => s.label));

    if (existingSeats.length < targetSeatSample) {
      const seatsToInsert = [];
      let currentTotal = existingSeats.length;
      for (let rIdx = 0; rIdx < numRows && currentTotal < targetSeatSample; rIdx++) {
        const rowChar = ALL_ROWS[rIdx % ALL_ROWS.length];
        for (let s = 1; s <= seatsPerRow && currentTotal < targetSeatSample; s++) {
          const lbl = `${rowChar}${s}`;
          if (!existingLabels.has(lbl)) {
            existingLabels.add(lbl);
            currentTotal++;
            seatsToInsert.push({
              eventId,
              zoneId: zone._id,
              row: rowChar,
              number: s,
              label: lbl,
              status: 'available'
            });
          }
        }
      }
      if (seatsToInsert.length > 0) {
        await Seat.insertMany(seatsToInsert);
      }
    } else if (existingSeats.length > targetSeatSample) {
      const excessCount = existingSeats.length - Math.max(targetSeatSample, activeLocksCount);
      if (excessCount > 0) {
        const removable = await Seat.find({ zoneId: zone._id, status: 'available' })
          .sort({ row: -1, number: -1 })
          .limit(excessCount)
          .select('_id');
        if (removable.length > 0) {
          await Seat.deleteMany({ _id: { $in: removable.map(r => r._id) } });
        }
      }
    }

    // 3. Tìm hoặc cập nhật TicketTier tương ứng
    const bookedSeatsInZone = await Seat.countDocuments({ zoneId: zone._id, status: 'booked' });
    const heldSeatsInZone = await Seat.countDocuments({
      zoneId: zone._id,
      status: 'held',
      heldUntil: { $gt: new Date() }
    });

    let tierDoc = existingTiers.find(t => !matchedTierIds.has(String(t._id)) && normalizeTierKey(t.tierName) === normKey);
    if (!tierDoc && existingTiers[idx] && !matchedTierIds.has(String(existingTiers[idx]._id))) {
      const idxTierKey = normalizeTierKey(existingTiers[idx].tierName);
      const willMatchLater = tiers.slice(idx + 1).some(later => normalizeTierKey(later.tierName) === idxTierKey);
      if (!willMatchLater) {
        tierDoc = existingTiers[idx];
      }
    }

    const availableQty = Math.max(0, capacity - bookedSeatsInZone - heldSeatsInZone);
    if (tierDoc) {
      matchedTierIds.add(String(tierDoc._id));
      tierDoc.tierName = tierName;
      tierDoc.price = price;
      tierDoc.originalPrice = originalPrice;
      tierDoc.discountPercent = discountPercent;
      tierDoc.discountRule = discountRule;
      tierDoc.totalQuantity = capacity;
      tierDoc.availableQuantity = availableQty;
      tierDoc.reservedQuantity = heldSeatsInZone;
      tierDoc.zone = tierName;
      await tierDoc.save();
    } else {
      const createdTier = await TicketTier.create({
        eventId,
        tierName,
        price,
        originalPrice,
        discountPercent,
        discountRule,
        totalQuantity: capacity,
        availableQuantity: availableQty,
        reservedQuantity: heldSeatsInZone,
        zone: tierName
      });
      matchedTierIds.add(String(createdTier._id));
    }
  }

  // 4. Dọn các SeatZone & TicketTier cũ không còn trong bảng giá (chỉ xóa zone không có ghế đã bán/đang giữ)
  for (const oldZone of existingZones) {
    if (!matchedZoneIds.has(String(oldZone._id))) {
      const lockedInOld = await Seat.countDocuments({
        zoneId: oldZone._id,
        status: { $in: ['booked', 'held'] }
      });
      if (lockedInOld === 0) {
        await Seat.deleteMany({ zoneId: oldZone._id });
        await SeatZone.deleteOne({ _id: oldZone._id });
      }
    }
  }

  for (const oldTier of existingTiers) {
    if (!matchedTierIds.has(String(oldTier._id))) {
      await TicketTier.deleteOne({ _id: oldTier._id });
    }
  }

  const eventPatch = {
    venueCapacity: totalCapacity > 0 ? totalCapacity : 1000,
    guestCount: totalCapacity > 0 ? totalCapacity : 1000
  };
  if (enableTicketing) {
    eventPatch.ticketingEnabled = true;
  }
  await Event.findByIdAndUpdate(eventId, { $set: eventPatch });

  return { tiersCount: tiers.length, totalCapacity };
}

/**
 * Nghiệp vụ dành cho Nhân viên Bán vé (SALES) / Quản lý điều chỉnh trực tiếp giá vé đã đăng bán:
 * - Tăng giá bán (VD: hết vé Early Bird chuyển sang giá chính thức cao hơn)
 * - Hạ giá niêm yết (điều chỉnh giảm trực tiếp giá gốc)
 * - Giảm giá / Khuyến mãi theo % (hiển thị giá gốc gạch ngang + % ưu đãi + giá mới trên thẻ sự kiện và sơ đồ ghế)
 */
async function adjustPublishedTicketPricing({ eventId, tiersInput, reason = '', actor = null, io = null }) {
  if (!actor || (!actor.id && !actor._id && !actor.role)) {
    throw new Error('Vui lòng đăng nhập tài khoản Nhân viên bán vé (Sales) hoặc Quản lý để điều chỉnh giá vé.');
  }

  let actorDoc = null;
  const actorId = actor._id || actor.id;
  if (actorId && mongoose.Types.ObjectId.isValid(String(actorId))) {
    try {
      actorDoc = await User.findById(actorId).lean();
    } catch (_) {}
  }

  const effectiveRole = normalizeRoleUpper(actorDoc?.role || actor.role);
  if (!SALES_ADJUST_ALLOWED_ROLES.includes(effectiveRole)) {
    throw new Error('Chỉ Nhân viên bán vé (Sales), Nhân viên tổ chức hoặc Quản lý mới có quyền điều chỉnh giá vé đã đăng bán.');
  }

  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện cần điều chỉnh giá vé.');

  let parsedTiers = tiersInput;
  if (typeof tiersInput === 'string') {
    try {
      parsedTiers = JSON.parse(tiersInput);
    } catch {
      throw new Error('Dữ liệu bảng giá điều chỉnh không đúng định dạng JSON.');
    }
  }

  if (!Array.isArray(parsedTiers) || parsedTiers.length === 0) {
    throw new Error('Vui lòng cung cấp ít nhất 1 hạng vé hợp lệ để cập nhật giá.');
  }

  for (const item of parsedTiers) {
    const p = Number(item.price ?? item.basePrice);
    if (!Number.isFinite(p) || p <= 0) {
      throw new Error(`Giá vé của hạng "${item.tierName || 'Hạng vé'}" phải lớn hơn 0 đ.`);
    }
  }

  const previousTiers = await TicketTier.find({ eventId }).sort({ _id: 1 }).lean();
  const prevSnapshot = previousTiers.map(t => ({
    tierName: t.tierName,
    price: t.price,
    originalPrice: t.originalPrice || t.price,
    discountPercent: t.discountPercent || 0
  }));

  await syncEventTiersAndSeats(eventId, parsedTiers, {
    enableTicketing: Boolean(event.ticketingEnabled)
  });

  const updatedTiers = await TicketTier.find({ eventId }).sort({ _id: 1 }).lean();
  const nextSnapshot = updatedTiers.map(t => ({
    tierName: t.tierName,
    price: t.price,
    originalPrice: t.originalPrice || t.price,
    discountPercent: t.discountPercent || 0,
    discountRule: t.discountRule || ''
  }));

  const actorName = actorDoc?.fullname || actorDoc?.username || actor.fullname || actor.username || 'Nhân viên bán vé';
  const cleanReason = String(reason || '').trim() || 'Điều chỉnh giá vé / áp dụng chương trình ưu đãi theo tình hình bán vé';

  try {
    await AuditLog.create({
      action: 'ADJUST_TICKET_PRICING',
      entityType: 'Event',
      entityId: String(event._id),
      eventId: event._id,
      performedBy: actorDoc?._id || (mongoose.Types.ObjectId.isValid(String(actorId)) ? actorId : null),
      performerName: actorName,
      performerRole: effectiveRole,
      previousState: { tiers: prevSnapshot },
      newState: { tiers: nextSnapshot },
      reason: cleanReason
    });
  } catch (_) {}

  if (io) {
    io.emit('ticket-pricing-updated', {
      eventId: String(event._id),
      tiers: nextSnapshot,
      updatedAt: new Date().toISOString()
    });
  }

  return await Event.findById(eventId);
}

/**
 * Tự động đối chiếu và chữa lành độ lệch giá giữa TicketTier (giá đăng bán ở ngoài) và SeatZone (giá ghế ở trong sơ đồ).
 */
async function ensureEventPricingConsistency(eventId) {
  if (!eventId) return;

  const [tiers, zones] = await Promise.all([
    TicketTier.find({ eventId }).sort({ _id: 1 }),
    SeatZone.find({ eventId }).sort({ _id: 1 })
  ]);

  if (tiers.length === 0) {
    const plan = await Plan.findOne({ eventId }).sort({ version: -1 }).lean();
    if (plan && Array.isArray(plan.ticketTiers) && plan.ticketTiers.length > 0) {
      await syncEventTiersAndSeats(eventId, plan.ticketTiers, { enableTicketing: false });
      return;
    }

    const ev = await Event.findById(eventId).lean();
    if (ev?.requestId) {
      const reqDoc = await EventRequest.findById(ev.requestId).lean();
      if (reqDoc && Array.isArray(reqDoc.ticketTiersHint) && reqDoc.ticketTiersHint.length > 0) {
        await syncEventTiersAndSeats(eventId, reqDoc.ticketTiersHint, { enableTicketing: false });
        return;
      }
    }

    if (zones.length > 0) {
      const derived = zones.map(z => ({
        tierName: z.name,
        price: z.price,
        basePrice: z.originalPrice || z.price,
        discountPercent: z.discountPercent || 0,
        discountRule: z.discountRule || '',
        quantity: (z.rows || 4) * (z.seatsPerRow || 10),
        color: z.zoneColor
      }));
      await syncEventTiersAndSeats(eventId, derived, { enableTicketing: false });
    }
    return;
  }

  const mapTiersToInput = () => tiers.map(t => ({
    tierName: t.tierName,
    price: t.price,
    basePrice: t.originalPrice && t.originalPrice > 0 ? t.originalPrice : t.price,
    originalPrice: t.originalPrice && t.originalPrice > 0 ? t.originalPrice : t.price,
    discountPercent: t.discountPercent || 0,
    discountRule: t.discountRule || '',
    quantity: t.totalQuantity || 100
  }));

  if (zones.length === 0) {
    await syncEventTiersAndSeats(eventId, mapTiersToInput(), { enableTicketing: false });
    return;
  }

  let hasDrift = tiers.length !== zones.length;
  if (!hasDrift) {
    for (let i = 0; i < tiers.length; i++) {
      const t = tiers[i];
      const matchedZone = zones.find(z => normalizeTierKey(z.name) === normalizeTierKey(t.tierName)) || zones[i];
      if (
        !matchedZone ||
        Math.round(Number(matchedZone.price || 0)) !== Math.round(Number(t.price || 0)) ||
        Math.round(Number(matchedZone.discountPercent || 0)) !== Math.round(Number(t.discountPercent || 0))
      ) {
        hasDrift = true;
        break;
      }
    }
  }

  if (hasDrift) {
    await syncEventTiersAndSeats(eventId, mapTiersToInput(), { enableTicketing: false });
  }
}

module.exports = {
  normalizeTierKey,
  normalizeInputTiers,
  syncEventTiersAndSeats,
  adjustPublishedTicketPricing,
  ensureEventPricingConsistency
};
