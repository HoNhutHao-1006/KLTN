const mongoose = require('mongoose');
const SystemConfig = require('../models/SystemConfig');
const AuditLog = require('../models/AuditLog');
const User = require('../models/User');

const SEAT_HOLD_CONFIG_KEY = 'SEAT_HOLD_MINUTES';
const MIN_SEAT_HOLD_MINUTES = 1;
const MAX_SEAT_HOLD_MINUTES = 60;
const DEFAULT_SEAT_HOLD_MINUTES = (() => {
  const envVal = parseInt(process.env.SEAT_HOLD_MINUTES || '10', 10);
  if (!Number.isFinite(envVal)) return 10;
  return Math.min(MAX_SEAT_HOLD_MINUTES, Math.max(MIN_SEAT_HOLD_MINUTES, envVal));
})();

const ADMIN_ALLOWED_ROLES = ['ADMIN', 'BUSINESS_ADMINISTRATOR', 'MANAGER'];

let cachedMinutes = null;
let cacheExpiresAt = 0;

function normalizeRoleUpper(role) {
  const r = String(role || '').trim().toUpperCase();
  if (r === 'SYSTEM_ADMIN' || r === 'ADMINISTRATOR') return 'ADMIN';
  if (r === 'BIZADMIN') return 'BUSINESS_ADMINISTRATOR';
  return r;
}

function invalidateSeatHoldCache() {
  cachedMinutes = null;
  cacheExpiresAt = 0;
}

/**
 * Đọc số phút giữ ghế & đợi thanh toán hiện hành (mặc định 10 phút, cho phép <= 10 hoặc >= 10 trong khoảng 1..60 phút)
 */
async function getSeatHoldMinutes() {
  const now = Date.now();
  if (cachedMinutes !== null && now < cacheExpiresAt) {
    return cachedMinutes;
  }

  if (mongoose.connection.readyState !== 1) {
    return DEFAULT_SEAT_HOLD_MINUTES;
  }

  try {
    const doc = await SystemConfig.findOne({ key: SEAT_HOLD_CONFIG_KEY }).lean();
    const raw = doc ? Number(doc.numberValue) : DEFAULT_SEAT_HOLD_MINUTES;
    const valid = Number.isFinite(raw)
      ? Math.min(MAX_SEAT_HOLD_MINUTES, Math.max(MIN_SEAT_HOLD_MINUTES, Math.round(raw)))
      : DEFAULT_SEAT_HOLD_MINUTES;
    cachedMinutes = valid;
    cacheExpiresAt = now + 5000;
    return valid;
  } catch (_) {
    return DEFAULT_SEAT_HOLD_MINUTES;
  }
}

/**
 * Trả về cấu hình đầy đủ cho giao diện Admin và cổng bán vé B2C
 */
async function getSeatHoldConfig() {
  let doc = null;
  if (mongoose.connection.readyState === 1) {
    try {
      doc = await SystemConfig.findOne({ key: SEAT_HOLD_CONFIG_KEY }).lean();
    } catch (_) {}
  }

  const minutes = doc && Number.isFinite(Number(doc.numberValue))
    ? Math.min(MAX_SEAT_HOLD_MINUTES, Math.max(MIN_SEAT_HOLD_MINUTES, Math.round(Number(doc.numberValue))))
    : DEFAULT_SEAT_HOLD_MINUTES;

  cachedMinutes = minutes;
  cacheExpiresAt = Date.now() + 5000;

  const history = Array.isArray(doc?.history)
    ? [...doc.history]
        .sort((a, b) => new Date(b.changedAt || 0) - new Date(a.changedAt || 0))
        .slice(0, 15)
        .map(h => ({
          oldMinutes: h.oldMinutes,
          newMinutes: h.newMinutes,
          changedByName: h.changedByName || 'Quản trị viên',
          changedByRole: h.changedByRole || 'ADMIN',
          reason: h.reason || '',
          changedAt: h.changedAt ? new Date(h.changedAt).toISOString() : ''
        }))
    : [];

  return {
    seatHoldMinutes: minutes,
    seatHoldSeconds: minutes * 60,
    minMinutes: MIN_SEAT_HOLD_MINUTES,
    maxMinutes: MAX_SEAT_HOLD_MINUTES,
    defaultMinutes: DEFAULT_SEAT_HOLD_MINUTES,
    updatedByName: doc?.updatedByName || 'Mặc định hệ thống',
    updatedByRole: doc?.updatedByRole || 'SYSTEM',
    reason: doc?.reason || 'Quy định giữ chỗ mặc định 10 phút',
    updatedAt: doc?.updatedAt ? new Date(doc.updatedAt).toISOString() : '',
    history
  };
}

/**
 * Chỉ Admin / Quản trị hệ thống mới được phép thay đổi thời gian giữ ghế (hỗ trợ điều chỉnh <= 10 phút hoặc >= 10 phút)
 */
async function updateSeatHoldConfig({ minutes, reason = '', actor = null }) {
  if (!actor || (!actor.id && !actor._id && !actor.role)) {
    throw new Error('Vui lòng đăng nhập tài khoản Quản trị viên (Admin) để thay đổi cấu hình thời gian giữ ghế.');
  }

  let actorDoc = null;
  const actorId = actor._id || actor.id;
  if (actorId && mongoose.Types.ObjectId.isValid(String(actorId))) {
    try {
      actorDoc = await User.findById(actorId).lean();
    } catch (_) {}
  }

  const effectiveRole = normalizeRoleUpper(actorDoc?.role || actor.role);
  if (!ADMIN_ALLOWED_ROLES.includes(effectiveRole)) {
    throw new Error('Chỉ vai trò Quản trị viên (Admin) mới có quyền điều chỉnh thời gian giữ ghế và đợi thanh toán.');
  }

  const parsed = Number(minutes);
  if (!Number.isFinite(parsed) || Math.round(parsed) !== parsed) {
    throw new Error('Thời gian giữ ghế phải là số nguyên dương (tính bằng phút).');
  }
  if (parsed < MIN_SEAT_HOLD_MINUTES || parsed > MAX_SEAT_HOLD_MINUTES) {
    throw new Error(`Thời gian giữ ghế cho phép điều chỉnh trong khoảng từ ${MIN_SEAT_HOLD_MINUTES} đến ${MAX_SEAT_HOLD_MINUTES} phút.`);
  }

  const actorName = actorDoc?.fullname || actorDoc?.username || actor.fullname || actor.username || 'Quản trị viên';
  const cleanReason = String(reason || '').trim() || `Admin điều chỉnh thời gian giữ ghế sang ${parsed} phút`;

  let existing = await SystemConfig.findOne({ key: SEAT_HOLD_CONFIG_KEY });
  const oldMinutes = existing && Number.isFinite(Number(existing.numberValue))
    ? Math.round(Number(existing.numberValue))
    : DEFAULT_SEAT_HOLD_MINUTES;

  const historyEntry = {
    oldMinutes,
    newMinutes: parsed,
    changedBy: actorDoc?._id || (mongoose.Types.ObjectId.isValid(String(actorId)) ? actorId : null),
    changedByName: actorName,
    changedByRole: effectiveRole,
    reason: cleanReason,
    changedAt: new Date()
  };

  if (!existing) {
    existing = await SystemConfig.create({
      key: SEAT_HOLD_CONFIG_KEY,
      numberValue: parsed,
      minMinutes: MIN_SEAT_HOLD_MINUTES,
      maxMinutes: MAX_SEAT_HOLD_MINUTES,
      updatedBy: historyEntry.changedBy,
      updatedByName: actorName,
      updatedByRole: effectiveRole,
      reason: cleanReason,
      history: [historyEntry]
    });
  } else {
    existing.numberValue = parsed;
    existing.updatedBy = historyEntry.changedBy;
    existing.updatedByName = actorName;
    existing.updatedByRole = effectiveRole;
    existing.reason = cleanReason;
    existing.history = [...(existing.history || []).slice(-19), historyEntry];
    await existing.save();
  }

  invalidateSeatHoldCache();
  cachedMinutes = parsed;
  cacheExpiresAt = Date.now() + 5000;

  try {
    await AuditLog.create({
      action: 'UPDATE_SEAT_HOLD_DURATION',
      entityType: 'SystemConfig',
      entityId: String(existing._id),
      performedBy: historyEntry.changedBy,
      performerName: actorName,
      performerRole: effectiveRole,
      previousState: { seatHoldMinutes: oldMinutes },
      newState: { seatHoldMinutes: parsed },
      reason: cleanReason
    });
  } catch (_) {}

  return await getSeatHoldConfig();
}

module.exports = {
  SEAT_HOLD_CONFIG_KEY,
  MIN_SEAT_HOLD_MINUTES,
  MAX_SEAT_HOLD_MINUTES,
  DEFAULT_SEAT_HOLD_MINUTES,
  getSeatHoldMinutes,
  getSeatHoldConfig,
  updateSeatHoldConfig,
  invalidateSeatHoldCache
};
