const Event = require('../models/Event');
const TicketTier = require('../models/TicketTier');
const Plan = require('../models/Plan');
const EventRequest = require('../models/EventRequest');
const { SeatZone, Seat } = require('../models/Floorplan');

const ALL_ROWS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const DEFAULT_ZONE_COLORS = ['#F59E0B', '#8B5CF6', '#3B82F6', '#10B981', '#EC4899', '#06B6D4'];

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

    const rawPrice = Number(t.price);
    const price = Number.isFinite(rawPrice) && rawPrice >= 0 ? Math.round(rawPrice) : 0;

    const rawCap = Number(t.quantity ?? t.totalQuantity ?? t.capacity);
    const capacity = Number.isFinite(rawCap) && rawCap > 0 ? Math.round(rawCap) : 100;

    const color = t.color || t.zoneColor || DEFAULT_ZONE_COLORS[idx % DEFAULT_ZONE_COLORS.length];

    cleaned.push({ tierName, price, capacity, color });
  }

  return cleaned;
}

/**
 * Đồng bộ 1 nguồn sự thật duy nhất giữa:
 * - Bảng giá đăng bán / kế hoạch sự kiện (TicketTier)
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
    const { tierName, price, capacity, color } = tiers[idx];
    totalCapacity += capacity;
    const normKey = normalizeTierKey(tierName);

    const numRows = Math.min(10, Math.max(2, Math.ceil(Math.sqrt(capacity / 2))));
    const seatsPerRow = Math.min(25, Math.max(5, Math.ceil(capacity / numRows)));
    const targetSeatSample = Math.min(capacity, numRows * seatsPerRow, 80);

    // 1. Tìm hoặc cập nhật SeatZone tương ứng (ưu tiên khớp tên, sau đó khớp vị trí chưa dùng)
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

    // 3. Tìm hoặc cập nhật TicketTier tương ứng (khớp tuyệt đối giá và số lượng khả dụng thực tế)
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
 * Tự động đối chiếu và chữa lành độ lệch giá giữa TicketTier (giá đăng bán ở ngoài) và SeatZone (giá ghế ở trong sơ đồ).
 * Ưu tiên nguồn chuẩn theo thứ tự:
 * 1) TicketTier đã đăng bán của sự kiện
 * 2) Plan.ticketTiers (kế hoạch đã chốt với khách hàng / đối tác)
 * 3) EventRequest.ticketTiersHint (nếu có)
 * 4) SeatZone hiện có (nếu TicketTier bị thiếu thì bổ sung TicketTier khớp 100% giá SeatZone)
 */
async function ensureEventPricingConsistency(eventId) {
  if (!eventId) return;

  const [tiers, zones] = await Promise.all([
    TicketTier.find({ eventId }).sort({ _id: 1 }),
    SeatZone.find({ eventId }).sort({ _id: 1 })
  ]);

  // Trường hợp chưa có TicketTier nào nhưng đã có Plan.ticketTiers -> lấy từ Plan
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

    // Nếu đã có SeatZone mà thiếu TicketTier -> tạo TicketTier khớp đúng SeatZone
    if (zones.length > 0) {
      const derived = zones.map(z => ({
        tierName: z.name,
        price: z.price,
        quantity: (z.rows || 4) * (z.seatsPerRow || 10),
        color: z.zoneColor
      }));
      await syncEventTiersAndSeats(eventId, derived, { enableTicketing: false });
    }
    return;
  }

  // Đã có TicketTier nhưng chưa có SeatZone, hoặc số lượng/giá SeatZone bị lệch so với TicketTier -> đồng bộ ngay
  if (zones.length === 0) {
    await syncEventTiersAndSeats(
      eventId,
      tiers.map(t => ({
        tierName: t.tierName,
        price: t.price,
        quantity: t.totalQuantity || 100
      })),
      { enableTicketing: false }
    );
    return;
  }

  // Kiểm tra lệch giá hoặc lệch tên giữa TicketTier và SeatZone
  let hasDrift = tiers.length !== zones.length;
  if (!hasDrift) {
    for (let i = 0; i < tiers.length; i++) {
      const t = tiers[i];
      const matchedZone = zones.find(z => normalizeTierKey(z.name) === normalizeTierKey(t.tierName)) || zones[i];
      if (!matchedZone || Math.round(Number(matchedZone.price || 0)) !== Math.round(Number(t.price || 0))) {
        hasDrift = true;
        break;
      }
    }
  }

  if (hasDrift) {
    await syncEventTiersAndSeats(
      eventId,
      tiers.map(t => ({
        tierName: t.tierName,
        price: t.price,
        quantity: t.totalQuantity || 100
      })),
      { enableTicketing: false }
    );
  }
}

module.exports = {
  normalizeTierKey,
  normalizeInputTiers,
  syncEventTiersAndSeats,
  ensureEventPricingConsistency
};
