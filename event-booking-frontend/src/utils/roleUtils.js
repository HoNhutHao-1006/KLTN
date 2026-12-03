/**
 * roleUtils.js
 * Đồng bộ chuẩn hóa vai trò giữa Backend và Frontend Lumina EMS
 * Hỗ trợ cả 10 vai trò chuẩn (Mục 2 & Mục 10) và các bí danh (alias) tương thích ngược
 */

export function normalizeRole(role) {
  if (!role) return 'MEMBER';
  const r = String(role).trim().toLowerCase();

  // 1. Quản trị hệ thống (admin)
  if (r === 'admin' || r === 'system_admin') return 'ADMIN';

  // 2. Quản trị kinh doanh (bizadmin)
  if (r === 'bizadmin' || r === 'business_administrator' || r === 'business_admin') return 'BUSINESS_ADMINISTRATOR';

  // 3. Quản lý (manager)
  if (r === 'manager' || r === 'executive' || r === 'general_manager' || r === 'department_manager') return 'MANAGER';

  // 4. Kế toán (accountant)
  if (r === 'accountant' || r === 'finance') return 'ACCOUNTANT';

  // 5. Nhân viên tổ chức (organizer)
  if (r === 'organizer' || r === 'event_organizer') return 'ORGANIZER';
  if (r === 'event_coordinator' || r === 'coordinator') return 'EVENT_COORDINATOR';

  // 5b. Nhân viên chuyên môn nội bộ (employee / staff)
  if (r === 'employee' || r === 'staff') return 'EMPLOYEE';

  // 6. Nhân viên bán vé (sales / ticketing)
  if (r === 'sales' || r === 'ticketing') return 'SALES';

  // 7. Nhân sự (hr)
  if (r === 'hr') return 'HR';

  // 8. Nhà cung cấp (supplier)
  if (r === 'supplier' || r === 'vendor') return 'SUPPLIER';

  // 9. Khách hàng B2B / Đối tác thuê (b2b / partner)
  if (r === 'b2b' || r === 'partner' || r === 'client' || r === 'customer') return 'PARTNER';

  // 10. Khán giả / Thành viên (member)
  if (r === 'member' || r === 'viewer') return 'MEMBER';

  // 11. Nhân viên hiện trường (field_staff)
  if (r === 'field_staff' || r === 'collaborator' || r === 'seasonal_staff') return 'FIELD_STAFF';

  return role.toUpperCase();
}

export const ROLE_LABELS = {
  ADMIN: 'Quản trị hệ thống',
  BUSINESS_ADMINISTRATOR: 'Quản trị kinh doanh',
  MANAGER: 'Quản lý',
  EXECUTIVE: 'Ban điều hành',
  ORGANIZER: 'Nhân viên tổ chức',
  EVENT_COORDINATOR: 'Điều phối viên',
  SALES: 'Nhân viên bán vé',
  ACCOUNTANT: 'Kế toán',
  HR: 'Nhân sự',
  FIELD_STAFF: 'Nhân viên hiện trường',
  COLLABORATOR: 'Nhân viên hiện trường',
  SEASONAL_STAFF: 'Nhân viên hiện trường',
  SUPPLIER: 'Nhà cung cấp',
  EMPLOYEE: 'Nhân viên chuyên môn nội bộ',
  PARTNER: 'Khách (bên thuê)',
  MEMBER: 'Khán giả'
};

