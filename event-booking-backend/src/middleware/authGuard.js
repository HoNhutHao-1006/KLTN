/**
 * Middleware phân quyền & kiểm soát nghiệp vụ Lumina EMS (Vietnam Edition)
 * Nguồn sự thật: Tài liệu "Kế hoạch triển khai Lumina EMS cho AI lập trình" (Mục 2 & Mục 10)
 */
const AuditLog = require('../models/AuditLog');

// 10 VAI TRÒ CHUẨN CÓ TÀI KHOẢN VÀ TÊN HIỂN THỊ TIẾNG VIỆT
const ROLES = {
  B2B: 'b2b',             // Khách (bên thuê)
  MEMBER: 'member',       // Khán giả
  EMPLOYEE: 'employee',   // Nhân viên tổ chức
  SALES: 'sales',         // Nhân viên bán vé
  MANAGER: 'manager',     // Quản lý (cấp duyệt duy nhất)
  ACCOUNTANT: 'accountant',// Kế toán
  HR: 'hr',               // Nhân sự
  BIZADMIN: 'bizadmin',   // Quản trị kinh doanh
  ADMIN: 'admin',         // Quản trị hệ thống
  SUPPLIER: 'supplier',   // Nhà cung cấp
  FIELD_STAFF: 'field_staff' // Nhân viên hiện trường
};

const ROLE_DISPLAY_NAMES = {
  [ROLES.B2B]: 'Khách (bên thuê)',
  [ROLES.MEMBER]: 'Khán giả',
  [ROLES.EMPLOYEE]: 'Nhân viên tổ chức',
  [ROLES.SALES]: 'Nhân viên bán vé',
  [ROLES.MANAGER]: 'Quản lý',
  [ROLES.ACCOUNTANT]: 'Kế toán',
  [ROLES.HR]: 'Nhân sự',
  [ROLES.BIZADMIN]: 'Quản trị kinh doanh',
  [ROLES.ADMIN]: 'Quản trị hệ thống',
  [ROLES.SUPPLIER]: 'Nhà cung cấp',
  [ROLES.FIELD_STAFF]: 'Nhân viên hiện trường'
};

/**
 * Chuẩn hóa mã vai trò về 10 mã chuẩn quy định trong tài liệu
 */
function normalizeRole(rawRole) {
  if (!rawRole) return '';
  const r = String(rawRole).toLowerCase().trim();
  if (r === 'b2b' || r === 'partner') return ROLES.B2B;
  if (r === 'member') return ROLES.MEMBER;
  if (r === 'employee' || r === 'organizer' || r === 'event_coordinator') return ROLES.EMPLOYEE;
  if (r === 'sales') return ROLES.SALES;
  if (r === 'manager' || r === 'executive') return ROLES.MANAGER;
  if (r === 'accountant') return ROLES.ACCOUNTANT;
  if (r === 'hr') return ROLES.HR;
  if (r === 'bizadmin' || r === 'business_administrator') return ROLES.BIZADMIN;
  if (r === 'admin') return ROLES.ADMIN;
  if (r === 'supplier') return ROLES.SUPPLIER;
  if (r === 'field_staff' || r === 'collaborator' || r === 'seasonal_staff') return ROLES.FIELD_STAFF;
  return r;
}

/**
 * Quy tắc 1 (Mục 10): Quyền theo vai trò
 * Kiểm tra xem người dùng có vai trò nằm trong danh sách cho phép hay không.
 */
function enforceRole(user, allowedRoles = [], actionDescription = 'thao tác này') {
  if (!user) {
    throw new Error('Yêu cầu đăng nhập: Bạn chưa đăng nhập hoặc phiên làm việc đã hết hạn.');
  }

  const userRole = normalizeRole(user.role);
  const normalizedAllowed = allowedRoles.map(r => normalizeRole(r));

  // admin có quyền quản trị hệ thống nhưng các nghiệp vụ duyệt chuyên biệt vẫn tuân thủ đúng vai trò
  if (!normalizedAllowed.includes(userRole)) {
    const allowedDisplay = normalizedAllowed.map(r => ROLE_DISPLAY_NAMES[r] || r).join(', ');
    const userRoleDisplay = ROLE_DISPLAY_NAMES[userRole] || userRole || 'Không xác định';
    throw new Error(
      `Quyền truy cập bị từ chối: Thao tác "${actionDescription}" chỉ dành cho [${allowedDisplay}]. Vai trò hiện tại của bạn là [${userRoleDisplay}].`
    );
  }

  return true;
}

/**
 * Quy tắc 2 (Mục 10): Người tạo không tự duyệt
 * Người duyệt trùng người lập kế hoạch, đơn mua, đề nghị thanh toán -> Chặn.
 */
function enforceNotCreator(user, creatorId, documentName = 'chứng từ') {
  if (!user || !creatorId) return true;
  const userIdStr = String(user._id || user.id || '');
  const creatorIdStr = String(creatorId._id || creatorId.id || creatorId);

  if (userIdStr && creatorIdStr && userIdStr === creatorIdStr) {
    throw new Error(
      `Quy tắc phân lập trách nhiệm: Người tạo ${documentName} không được tự duyệt chính chứng từ do mình lập.`
    );
  }
  return true;
}

/**
 * Quy tắc 3 (Mục 10): Chỉ Quản lý duyệt
 * Vai trò khác Quản lý cố duyệt kế hoạch, đơn mua, thanh toán, quỹ khẩn cấp -> Chặn.
 */
function enforceManagerOnly(user, actionDescription = 'duyệt chứng từ') {
  return enforceRole(user, [ROLES.MANAGER], actionDescription);
}

/**
 * Quy tắc 13 (Mục 10): Nhật ký thao tác bắt buộc
 * Mọi lần duyệt, từ chối, đổi trạng thái, đổi mô hình đều ghi người, giờ, lý do.
 * Không ghi được thì thao tác thất bại (ném lỗi để rollback).
 */
async function recordAuditLog({
  actor,
  action,
  entity,
  entityId,
  oldValue = null,
  newValue = null,
  reason,
  eventId = null,
  metadata = null
}) {
  if (!actor || (!actor._id && !actor.id)) {
    throw new Error('Nhật ký kiểm toán thất bại: Không xác định được người thực hiện thao tác.');
  }
  if (!reason || !String(reason).trim()) {
    throw new Error('Nhật ký kiểm toán thất bại: Thao tác bắt buộc phải có lý do (reason).');
  }

  const actorId = actor._id || actor.id;
  const userRole = normalizeRole(actor.role);

  try {
    const log = await AuditLog.create({
      actorId,
      userId: actorId,
      userName: actor.fullname || actor.username || 'Người dùng',
      userRole,
      action,
      entity,
      entityType: entity,
      entityId: String(entityId || ''),
      oldValue,
      newValue,
      reason: String(reason).trim(),
      eventId,
      at: new Date(),
      metadata
    });
    return log;
  } catch (err) {
    // Quy tắc 13: Không ghi được nhật ký thì thao tác thất bại
    throw new Error(`Nhật ký thao tác thất bại: ${err.message}. Thao tác bị hủy để đảm bảo tính toàn vẹn hệ thống.`);
  }
}

/**
 * Đảm bảo Nhà cung cấp chỉ thấy phần của mình (Mục 2 & Mục 7)
 */
function enforceSupplierOwnership(user, targetSupplierId, actionDescription = 'xem dữ liệu nhà cung cấp') {
  if (!user) throw new Error('Yêu cầu đăng nhập để tiếp tục.');
  const userRole = normalizeRole(user.role);

  // Nếu là nhà cung cấp, bắt buộc targetSupplierId phải khớp supplierId của tài khoản
  if (userRole === ROLES.SUPPLIER) {
    const userSupplierId = String(user.supplierId || user.organizationId || user._id || '');
    const targetStr = String(targetSupplierId || '');
    if (userSupplierId !== targetStr) {
      throw new Error(`Quyền riêng tư nhà cung cấp: Bạn không được phép ${actionDescription} của nhà cung cấp khác.`);
    }
  }
  return true;
}

module.exports = {
  ROLES,
  ROLE_DISPLAY_NAMES,
  normalizeRole,
  enforceRole,
  enforceNotCreator,
  enforceManagerOnly,
  recordAuditLog,
  enforceSupplierOwnership
};

