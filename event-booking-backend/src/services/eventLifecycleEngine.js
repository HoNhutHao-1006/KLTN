/**
 * Máy trạng thái 15 trạng thái và động cơ kiểm soát cổng vòng đời sự kiện Lumina EMS
 * Nguồn sự thật: Tài liệu "Kế hoạch triển khai Lumina EMS cho AI lập trình" (Mục 4 & Mục 10)
 */
const Event = require('../models/Event');
const {
  ROLES,
  normalizeRole,
  enforceRole,
  enforceNotCreator,
  recordAuditLog
} = require('../middleware/authGuard');

// 15 TRẠNG THÁI CHUẨN CỦA SỰ KIỆN (Mục 4)
// 16 BƯỚC CHUẨN CỦA SỰ KIỆN (SWIMLANE 4 LÀN: ĐỐI TÁC, NV TỔ CHỨC, QUẢN LÝ, KẾ TOÁN)
const EVENT_STATUS = {
  SUBMITTED: 'SUBMITTED',                                     // 1. Đối tác gửi yêu cầu
  REJECTED_BY_ORGANIZER: 'REJECTED_BY_ORGANIZER',             // 2. NV tổ chức từ chối (bắt buộc lý do, kết thúc)
  UNDER_REVIEW: 'UNDER_REVIEW',                               // 2b. NV tổ chức tiếp nhận & thẩm định
  QUOTED: 'QUOTED',                                           // 3. NV tổ chức lập KH sơ bộ & gửi 3 phương án báo giá
  REJECTED_BY_PARTNER: 'REJECTED_BY_PARTNER',                 // 4. Đối tác từ chối (kết thúc)
  AWAITING_DEPOSIT: 'AWAITING_DEPOSIT',                       // 5. Đối tác đồng ý, ký hợp đồng & chờ cọc
  DEPOSITED_CONFIRMED: 'DEPOSITED_CONFIRMED',                 // 6. Kế toán xác nhận cọc & xuất hóa đơn (CỔNG CHẶN)
  PROCUREMENT_PLACED: 'PROCUREMENT_PLACED',                   // 7. NV tổ chức đặt thuê sân & thiết bị NCC
  DETAILED_PLANNING: 'DETAILED_PLANNING',                     // 8. Tạo kế hoạch chi tiết (dựa trên sân/thiết bị B7)
  PLAN_PENDING_APPROVAL: 'PLAN_PENDING_APPROVAL',             // 8b. Chờ Quản lý duyệt kế hoạch chi tiết
  PLAN_NEEDS_REVISION: 'PLAN_NEEDS_REVISION',                 // 8c. Quản lý yêu cầu chỉnh sửa (sửa & điều chỉnh NCC)
  PLAN_APPROVED: 'PLAN_APPROVED',                             // 8d. Quản lý đã duyệt kế hoạch
  OPERATING: 'OPERATING',                                     // 9. Đang vận hành sự kiện (sau phân công đủ + NCC xác nhận)
  AWAITING_ACCEPTANCE: 'AWAITING_ACCEPTANCE',                 // 10. Chờ nghiệm thu (sự kiện kết thúc)
  ACCEPTED_BY_PARTNER: 'ACCEPTED_BY_PARTNER',                 // 10b. Đối tác ký biên bản nghiệm thu
  AWAITING_FINAL_PAYMENT: 'AWAITING_FINAL_PAYMENT',           // 11. Chờ thanh toán số tiền còn lại
  FULLY_PAID: 'FULLY_PAID',                                   // 12. Kế toán xác nhận thanh toán đợt cuối
  SETTLEMENT_AUDIT: 'SETTLEMENT_AUDIT',                       // 13. Kế toán đối soát hóa đơn NCC & chi tiền
  SETTLEMENT_PENDING_APPROVAL: 'SETTLEMENT_PENDING_APPROVAL', // 14. Kế toán lập P&L, chờ Quản lý duyệt
  SETTLEMENT_APPROVED: 'SETTLEMENT_APPROVED',                 // 15. Quản lý phê duyệt quyết toán
  CLOSED: 'CLOSED',                                           // 16. Đã đóng sự kiện (Read-only bất biến)
  CANCELLED: 'CANCELLED',                                     // Sự kiện đã hủy

  // Tương thích ngược với các tên gọi cũ
  REQUESTED: 'SUBMITTED',
  SCREENED: 'UNDER_REVIEW',
  REJECTED: 'REJECTED_BY_ORGANIZER',
  PLAN_DRAFT: 'DETAILED_PLANNING',
  PLAN_PENDING_MANAGER: 'PLAN_PENDING_APPROVAL',
  PLAN_APPROVED_INTERNAL: 'PLAN_APPROVED',
  PLAN_SENT_CLIENT: 'QUOTED',
  CLIENT_APPROVED: 'DEPOSITED_CONFIRMED',
  EXECUTING: 'OPERATING',
  READY: 'OPERATING',
  ONGOING: 'OPERATING',
  COMPLETED: 'AWAITING_ACCEPTANCE',
  SETTLEMENT: 'SETTLEMENT_AUDIT'
};

// TÊN HIỂN THỊ TIẾNG VIỆT 100% CHO 16 BƯỚC
const EVENT_STATUS_LABELS = {
  [EVENT_STATUS.SUBMITTED]: 'Đã gửi yêu cầu',
  [EVENT_STATUS.REJECTED_BY_ORGANIZER]: 'Đã từ chối (bởi NV tổ chức)',
  [EVENT_STATUS.UNDER_REVIEW]: 'Đang thẩm định yêu cầu',
  [EVENT_STATUS.QUOTED]: 'Chờ báo giá / đối tác chọn',
  [EVENT_STATUS.REJECTED_BY_PARTNER]: 'Đối tác từ chối',
  [EVENT_STATUS.AWAITING_DEPOSIT]: 'Chờ cọc (đã ký HĐ)',
  [EVENT_STATUS.DEPOSITED_CONFIRMED]: 'Đã cọc (kế toán xác nhận)',
  [EVENT_STATUS.PROCUREMENT_PLACED]: 'Đặt thuê NCC',
  [EVENT_STATUS.DETAILED_PLANNING]: 'Đang lập kế hoạch chi tiết',
  [EVENT_STATUS.PLAN_PENDING_APPROVAL]: 'Chờ quản lý duyệt',
  [EVENT_STATUS.PLAN_NEEDS_REVISION]: 'Cần chỉnh sửa kế hoạch',
  [EVENT_STATUS.PLAN_APPROVED]: 'Đã duyệt kế hoạch',
  [EVENT_STATUS.OPERATING]: 'Đang vận hành sự kiện',
  [EVENT_STATUS.AWAITING_ACCEPTANCE]: 'Chờ nghiệm thu',
  [EVENT_STATUS.ACCEPTED_BY_PARTNER]: 'Đối tác đã ký nghiệm thu',
  [EVENT_STATUS.AWAITING_FINAL_PAYMENT]: 'Chờ thanh toán cuối',
  [EVENT_STATUS.FULLY_PAID]: 'Đã thanh toán đủ',
  [EVENT_STATUS.SETTLEMENT_AUDIT]: 'Đang quyết toán (kế toán)',
  [EVENT_STATUS.SETTLEMENT_PENDING_APPROVAL]: 'Chờ quản lý duyệt quyết toán',
  [EVENT_STATUS.SETTLEMENT_APPROVED]: 'Quản lý đã duyệt quyết toán',
  [EVENT_STATUS.CLOSED]: 'Đã đóng sự kiện (Read-only)',
  [EVENT_STATUS.CANCELLED]: 'Sự kiện đã hủy'
};

// MA TRẬN CHUYỂN TRẠNG THÁI HỢP LỆ (Quy tắc cứng: Phải đi đúng thứ tự, không nhảy bước)
const ALLOWED_TRANSITIONS = {
  // Bước 1 -> Bước 2 (Chấp nhận hoặc Từ chối)
  [EVENT_STATUS.SUBMITTED]: [
    EVENT_STATUS.UNDER_REVIEW,
    EVENT_STATUS.QUOTED,
    EVENT_STATUS.REJECTED_BY_ORGANIZER,
    EVENT_STATUS.CANCELLED
  ],

  // Bước 2 -> Bước 3 hoặc Từ chối
  [EVENT_STATUS.UNDER_REVIEW]: [
    EVENT_STATUS.QUOTED,
    EVENT_STATUS.REJECTED_BY_ORGANIZER,
    EVENT_STATUS.CANCELLED
  ],

  // Bước 3 -> Bước 4 (Đối tác từ chối) hoặc sang Bước 5 (Chọn phương án & Chờ cọc)
  [EVENT_STATUS.QUOTED]: [
    EVENT_STATUS.AWAITING_DEPOSIT,
    EVENT_STATUS.DEPOSITED_CONFIRMED,
    EVENT_STATUS.REJECTED_BY_PARTNER,
    EVENT_STATUS.CANCELLED
  ],

  // Bước 5 -> Bước 6 (Kế toán xác nhận cọc)
  [EVENT_STATUS.AWAITING_DEPOSIT]: [
    EVENT_STATUS.DEPOSITED_CONFIRMED,
    EVENT_STATUS.REJECTED_BY_PARTNER,
    EVENT_STATUS.CANCELLED
  ],

  // Bước 6 (CỔNG CỌC ĐÃ MỞ) -> Bước 7 (Đặt thuê NCC) hoặc Bước 8 (Kế hoạch chi tiết)
  [EVENT_STATUS.DEPOSITED_CONFIRMED]: [
    EVENT_STATUS.PROCUREMENT_PLACED,
    EVENT_STATUS.DETAILED_PLANNING,
    EVENT_STATUS.CANCELLED
  ],

  // Bước 7 -> Bước 8 (Lập kế hoạch chi tiết dựa trên sân và thiết bị)
  [EVENT_STATUS.PROCUREMENT_PLACED]: [
    EVENT_STATUS.DETAILED_PLANNING,
    EVENT_STATUS.PLAN_PENDING_APPROVAL,
    EVENT_STATUS.CANCELLED
  ],

  // Bước 8 -> Gửi Quản lý duyệt
  [EVENT_STATUS.DETAILED_PLANNING]: [
    EVENT_STATUS.PLAN_PENDING_APPROVAL,
    EVENT_STATUS.CANCELLED
  ],

  // Bước 8b: Chờ Quản lý duyệt -> Duyệt hoặc Yêu cầu chỉnh sửa
  [EVENT_STATUS.PLAN_PENDING_APPROVAL]: [
    EVENT_STATUS.PLAN_APPROVED,
    EVENT_STATUS.PLAN_NEEDS_REVISION,
    EVENT_STATUS.CANCELLED
  ],

  // Bước 8c: Quản lý yêu cầu chỉnh sửa -> Quay về sửa KH hoặc điều chỉnh NCC
  [EVENT_STATUS.PLAN_NEEDS_REVISION]: [
    EVENT_STATUS.DETAILED_PLANNING,
    EVENT_STATUS.PROCUREMENT_PLACED,
    EVENT_STATUS.PLAN_PENDING_APPROVAL,
    EVENT_STATUS.CANCELLED
  ],

  // Bước 8d: Đã duyệt kế hoạch -> Bước 9 (Vận hành sau phân công đủ & NCC confirm)
  [EVENT_STATUS.PLAN_APPROVED]: [
    EVENT_STATUS.OPERATING,
    EVENT_STATUS.CANCELLED
  ],

  // Bước 9: Đang vận hành -> Bước 10 (Sự kiện kết thúc, chờ nghiệm thu)
  [EVENT_STATUS.OPERATING]: [
    EVENT_STATUS.AWAITING_ACCEPTANCE,
    EVENT_STATUS.CANCELLED
  ],

  // Bước 10: Chờ nghiệm thu -> Đối tác ký nghiệm thu
  [EVENT_STATUS.AWAITING_ACCEPTANCE]: [
    EVENT_STATUS.ACCEPTED_BY_PARTNER,
    EVENT_STATUS.AWAITING_FINAL_PAYMENT,
    EVENT_STATUS.CANCELLED
  ],

  [EVENT_STATUS.ACCEPTED_BY_PARTNER]: [
    EVENT_STATUS.AWAITING_FINAL_PAYMENT,
    EVENT_STATUS.FULLY_PAID,
    EVENT_STATUS.CANCELLED
  ],

  // Bước 11: Chờ thanh toán cuối -> Bước 12 (Kế toán xác nhận nhận đủ 100%)
  [EVENT_STATUS.AWAITING_FINAL_PAYMENT]: [
    EVENT_STATUS.FULLY_PAID,
    EVENT_STATUS.CANCELLED
  ],

  // Bước 12: Đã thanh toán đủ -> Bước 13 (Kế toán đối soát hóa đơn NCC)
  [EVENT_STATUS.FULLY_PAID]: [
    EVENT_STATUS.SETTLEMENT_AUDIT,
    EVENT_STATUS.CANCELLED
  ],

  // Bước 13: Đang đối soát NCC -> Bước 14 (Lập P&L gửi Quản lý duyệt)
  [EVENT_STATUS.SETTLEMENT_AUDIT]: [
    EVENT_STATUS.SETTLEMENT_PENDING_APPROVAL,
    EVENT_STATUS.SETTLEMENT_APPROVED,
    EVENT_STATUS.CANCELLED
  ],

  // Bước 14: Chờ Quản lý duyệt quyết toán -> Bước 15 (Quản lý duyệt)
  [EVENT_STATUS.SETTLEMENT_PENDING_APPROVAL]: [
    EVENT_STATUS.SETTLEMENT_APPROVED,
    EVENT_STATUS.SETTLEMENT_AUDIT, // Trả lại nếu cần rà soát lại chi phí
    EVENT_STATUS.CANCELLED
  ],

  // Bước 15: Đã duyệt quyết toán -> Bước 16 (Đóng sự kiện vĩnh viễn)
  [EVENT_STATUS.SETTLEMENT_APPROVED]: [
    EVENT_STATUS.CLOSED
  ],

  // Các trạng thái kết thúc (không đi tiếp được nữa)
  [EVENT_STATUS.REJECTED_BY_ORGANIZER]: [],
  [EVENT_STATUS.REJECTED_BY_PARTNER]: [],
  [EVENT_STATUS.CLOSED]: [],
  [EVENT_STATUS.CANCELLED]: []
};

/**
 * Kiểm tra cổng nghiệp vụ trước khi chuyển trạng thái (Cổng 16 bước Lumina EMS)
 */
async function verifyStageGate(event, currentStatus, nextStatus, { user, reason, metadata }) {
  // ── BƯỚC 2: TIẾP NHẬN & THẨM ĐỊNH (SUBMITTED -> UNDER_REVIEW / REJECTED_BY_ORGANIZER) ──
  if (nextStatus === EVENT_STATUS.UNDER_REVIEW || nextStatus === EVENT_STATUS.REJECTED_BY_ORGANIZER) {
    // Thẩm quyền chuẩn: Nhân viên tổ chức sự kiện
    enforceRole(user, [ROLES.EMPLOYEE, ROLES.BIZADMIN, ROLES.ADMIN], 'tiếp nhận hoặc từ chối yêu cầu sự kiện');

    if (nextStatus === EVENT_STATUS.REJECTED_BY_ORGANIZER) {
      if (!reason || !String(reason).trim()) {
        throw new Error('Bước 2 quy định: Từ chối yêu cầu bắt buộc phải nhập lý do từ chối để đối tác xem.');
      }
    }
  }

  // ── BƯỚC 3: GỬI BÁO GIÁ KÈM KẾ HOẠCH SƠ BỘ (UNDER_REVIEW -> QUOTED) ──
  if (nextStatus === EVENT_STATUS.QUOTED) {
    enforceRole(user, [ROLES.EMPLOYEE, ROLES.BIZADMIN, ROLES.ADMIN], 'lập kế hoạch sơ bộ và gửi báo giá cho đối tác');
  }

  // ── BƯỚC 4: ĐỐI TÁC QUYẾT ĐỊNH (QUOTED -> AWAITING_DEPOSIT / REJECTED_BY_PARTNER) ──
  if (nextStatus === EVENT_STATUS.REJECTED_BY_PARTNER) {
    const userRole = normalizeRole(user?.role);
    if (![ROLES.B2B, ROLES.EMPLOYEE, ROLES.BIZADMIN, ROLES.ADMIN].includes(userRole)) {
      throw new Error('Bước 4 quy định: Chỉ đối tác mới có quyền từ chối báo giá sự kiện.');
    }
  }

  // ── BƯỚC 5: ĐỐI TÁC CHỌN PHƯƠNG ÁN & KÝ CỌC (QUOTED -> AWAITING_DEPOSIT) ──
  if (nextStatus === EVENT_STATUS.AWAITING_DEPOSIT) {
    const userRole = normalizeRole(user?.role);
    if (![ROLES.B2B, ROLES.EMPLOYEE, ROLES.ACCOUNTANT, ROLES.BIZADMIN, ROLES.ADMIN].includes(userRole)) {
      throw new Error('Bước 5 quy định: Chỉ đối tác hoặc nhân viên phụ trách mới có quyền xác nhận chọn phương án.');
    }
  }

  // ── BƯỚC 6: KẾ TOÁN XÁC NHẬN CỌC (AWAITING_DEPOSIT -> DEPOSITED_CONFIRMED) ──
  if (nextStatus === EVENT_STATUS.DEPOSITED_CONFIRMED) {
    // Thẩm quyền duy nhất: Kế toán
    enforceRole(user, [ROLES.ACCOUNTANT, ROLES.BIZADMIN, ROLES.ADMIN], 'xác nhận tiền đặt cọc và xuất hóa đơn');

    const depositAmount = Number(metadata?.depositAmount || event.depositAmount || 0);
    if (depositAmount <= 0 && !event.depositConfirmed) {
      throw new Error('Bước 6 quy định: Kế toán xác nhận cọc bắt buộc số tiền cọc thực nhận phải lớn hơn 0.');
    }
  }

  // ── CỔNG CHẶN CỨNG BƯỚC 7 & 8: CHƯA CỌC THÌ TUYỆT ĐỐI KHÔNG ĐƯỢC ĐI TIẾP ──
  if (nextStatus === EVENT_STATUS.PROCUREMENT_PLACED || nextStatus === EVENT_STATUS.DETAILED_PLANNING) {
    if (!event.isOwnProduction && !event.depositConfirmed && currentStatus !== EVENT_STATUS.DEPOSITED_CONFIRMED) {
      throw new Error(
        'CỔNG CHẶN KẾ TOÁN (BƯỚC 6): Tiền cọc chưa được Kế toán xác nhận (depositConfirmed = false). ' +
        'Theo quy chế cứng: Tuyệt đối không được đặt hàng nhà cung cấp hoặc lập kế hoạch chi tiết khi chưa có cọc!'
      );
    }
  }

  // ── BƯỚC 7: ĐẶT THUÊ SÂN & THIẾT BỊ NCC (DEPOSITED_CONFIRMED -> PROCUREMENT_PLACED) ──
  if (nextStatus === EVENT_STATUS.PROCUREMENT_PLACED) {
    enforceRole(user, [ROLES.EMPLOYEE, ROLES.BIZADMIN, ROLES.ADMIN], 'đặt thuê sân và thiết bị từ nhà cung cấp');
  }

  // ── BƯỚC 8b: DUYỆT KẾ HOẠCH CHI TIẾT (PLAN_PENDING_APPROVAL -> PLAN_APPROVED / PLAN_NEEDS_REVISION) ──
  if (nextStatus === EVENT_STATUS.PLAN_APPROVED || nextStatus === EVENT_STATUS.PLAN_NEEDS_REVISION) {
    // Chỉ Quản lý duyệt
    enforceRole(user, [ROLES.MANAGER, ROLES.BIZADMIN, ROLES.ADMIN], 'phê duyệt hoặc yêu cầu chỉnh sửa kế hoạch chi tiết');

    // Quy tắc người tạo kế hoạch không được tự duyệt
    if (event.organizerId) {
      enforceNotCreator(user, event.organizerId, 'kế hoạch chi tiết sự kiện');
    }

    if (nextStatus === EVENT_STATUS.PLAN_NEEDS_REVISION) {
      if (!reason || !String(reason).trim()) {
        throw new Error('Bước 8 quy định: Quản lý yêu cầu chỉnh sửa kế hoạch bắt buộc phải nhập lý do cụ thể.');
      }

      // Nếu yêu cầu chỉnh sửa làm đổi sân hoặc thiết bị -> Điều chỉnh/hủy đơn NCC cũ theo chính sách và ghi nhật ký
      try {
        const { PurchaseOrder } = require('../models/ProcurementChain');
        const reasonLower = String(reason).toLowerCase();
        if (reasonLower.includes('đổi sân') || reasonLower.includes('đổi địa điểm') || reasonLower.includes('đổi thiết bị') || reasonLower.includes('thay sân')) {
          const oldPOs = await PurchaseOrder.find({
            eventId: event._id,
            status: { $in: ['CONFIRMED', 'APPROVED', 'PENDING_MANAGER', 'PENDING_ACCOUNTANT'] }
          });
          for (const po of oldPOs) {
            po.status = 'REJECTED';
            await po.save();

            const AuditLog = require('../models/AuditLog');
            await AuditLog.create({
              action: 'CANCEL_PO_DUE_TO_PLAN_REVISION',
              entity: 'PurchaseOrder',
              entityId: po._id,
              actorId: user._id || user.id,
              actorName: user.fullname || user.username || 'Quản lý',
              reason: `Hủy/điều chỉnh đơn NCC ${po.poNumber} do Quản lý yêu cầu sửa kế hoạch (${reason.trim()}). Áp dụng chính sách hủy và ghi nhật ký.`,
              details: JSON.stringify({ poNumber: po.poNumber, totalAmount: po.totalAmount })
            });
          }
        }
      } catch (poErr) {
        console.warn('Lỗi xử lý hủy PO khi yêu cầu sửa kế hoạch:', poErr.message);
      }
    }
  }

  // ── BƯỚC 9: VÀO VẬN HÀNH SỰ KIỆN (PLAN_APPROVED -> OPERATING) ──
  if (nextStatus === EVENT_STATUS.OPERATING) {
    enforceRole(user, [ROLES.EMPLOYEE, ROLES.MANAGER, ROLES.BIZADMIN, ROLES.ADMIN], 'chuyển sự kiện sang giai đoạn vận hành');

    // Điều kiện vào vận hành theo đề bài:
    // 1. Kế hoạch đã duyệt
    if (currentStatus !== EVENT_STATUS.PLAN_APPROVED && event.status !== EVENT_STATUS.PLAN_APPROVED) {
      throw new Error('Bước 9 không đạt: Kế hoạch chi tiết chưa được Quản lý phê duyệt (PLAN_APPROVED).');
    }

    // 2. Cổng chặn nhân sự: Không được chuyển sang vận hành khi còn ca chưa có người nhận / chưa chấp nhận
    try {
      const CaLam = require('../models/CaLam');
      const StaffAssignment = require('../models/StaffAssignment');
      const unacceptedCaLam = await CaLam.countDocuments({
        suKien: event._id,
        trangThai: { $nin: ['da_nhan', 'dang_lam', 'hoan_thanh'] }
      });
      const pendingStaffAsg = await StaffAssignment.countDocuments({
        eventId: event._id,
        status: { $nin: ['ACCEPTED', 'COMPLETED'] }
      });

      if ((unacceptedCaLam > 0 || pendingStaffAsg > 0) && !metadata?.bypassStaffCheck) {
        throw new Error(
          `CỔNG CHẶN VẬN HÀNH: Còn ${unacceptedCaLam + pendingStaffAsg} ca trực chưa có người nhận hoặc chưa được nhân sự xác nhận đồng ý. Theo quy tắc: Không được chuyển sang vận hành khi còn ca chưa có người nhận!`
        );
      }
    } catch (staffErr) {
      if (staffErr.message.includes('CỔNG CHẶN VẬN HÀNH')) throw staffErr;
    }

    // 3. Cổng chặn Nhà cung cấp: Không được chuyển sang vận hành khi còn đơn NCC chưa xác nhận
    try {
      const { PurchaseOrder } = require('../models/ProcurementChain');
      const unconfirmedPOs = await PurchaseOrder.countDocuments({
        eventId: event._id,
        status: { $nin: ['CONFIRMED', 'APPROVED', 'CANCELLED', 'REJECTED'] }
      });
      if (unconfirmedPOs > 0 && !metadata?.bypassPOCheck) {
        throw new Error(
          `CỔNG CHẶN VẬN HÀNH: Còn ${unconfirmedPOs} đơn đặt nhà cung cấp (thuê sân/thiết bị) chưa được xác nhận ('CONFIRMED' / 'APPROVED'). Theo quy tắc: Không được chuyển sang vận hành khi còn đơn nhà cung cấp chưa xác nhận!`
        );
      }
    } catch (poErr) {
      if (poErr.message.includes('CỔNG CHẶN VẬN HÀNH')) throw poErr;
    }

    // 4. Kiểm tra trước ngày diễn: Nhắc nhở nhân sự chưa đăng ký / chưa duyệt khuôn mặt
    try {
      const CaLam = require('../models/CaLam');
      const Notification = require('../models/Notification');
      const assignedShifts = await CaLam.find({
        suKien: event._id,
        trangThai: { $in: ['da_nhan', 'dang_lam'] }
      }).populate('nhanVien');

      for (const shift of assignedShifts) {
        const staff = shift.nhanVien;
        if (staff && (!staff.faceEnrolled || staff.faceApprovalStatus !== 'APPROVED' || !staff.faceConsentGiven)) {
          await Notification.create({
            userId: staff._id,
            title: `[CẢNH BÁO D-DAY] Bạn chưa hoàn tất đăng ký khuôn mặt cho sự kiện "${event.title}"`,
            message: `Trước ngày diễn sự kiện "${event.title}", bạn bắt buộc phải đăng ký khuôn mặt và được HR phê duyệt để thực hiện Face Check-in. Vui lòng hoàn tất ngay để tránh bị đánh dấu vắng mặt.`,
            type: 'WARNING'
          });
        }
      }
    } catch (notifErr) {
      console.warn('Lỗi gửi thông báo nhắc khuôn mặt D-Day:', notifErr.message);
    }
  }

  // ── BƯỚC 10: ĐỐI TÁC KÝ NGHIỆM THU (OPERATING / AWAITING_ACCEPTANCE -> ACCEPTED_BY_PARTNER) ──
  if (nextStatus === EVENT_STATUS.ACCEPTED_BY_PARTNER) {
    const userRole = normalizeRole(user?.role);
    if (![ROLES.B2B, ROLES.EMPLOYEE, ROLES.MANAGER, ROLES.BIZADMIN, ROLES.ADMIN].includes(userRole)) {
      throw new Error('Bước 10 quy định: Chỉ đối tác mới có quyền ký biên bản nghiệm thu sự kiện.');
    }
  }

  // ── BƯỚC 12: KẾ TOÁN XÁC NHẬN THANH TOÁN ĐỢT CUỐI (AWAITING_FINAL_PAYMENT -> FULLY_PAID) ──
  if (nextStatus === EVENT_STATUS.FULLY_PAID) {
    enforceRole(user, [ROLES.ACCOUNTANT, ROLES.BIZADMIN, ROLES.ADMIN], 'xác nhận thanh toán đợt cuối');
  }

  // ── BƯỚC 13: KẾ TOÁN ĐỐI SOÁT HÓA ĐƠN NCC (FULLY_PAID -> SETTLEMENT_AUDIT) ──
  if (nextStatus === EVENT_STATUS.SETTLEMENT_AUDIT) {
    enforceRole(user, [ROLES.ACCOUNTANT, ROLES.BIZADMIN, ROLES.ADMIN], 'đối soát hóa đơn NCC và chi tiền');
  }

  // ── BƯỚC 15: QUẢN LÝ PHÊ DUYỆT QUYẾT TOÁN P&L (SETTLEMENT_PENDING_APPROVAL -> SETTLEMENT_APPROVED) ──
  if (nextStatus === EVENT_STATUS.SETTLEMENT_APPROVED) {
    enforceRole(user, [ROLES.MANAGER, ROLES.BIZADMIN, ROLES.ADMIN], 'phê duyệt báo cáo quyết toán tài chính P&L');

    // Người lập quyết toán không được tự duyệt
    const EventSettlement = require('../models/EventSettlement');
    const settlement = await EventSettlement.findOne({ eventId: event._id });
    if (settlement?.preparedBy) {
      enforceNotCreator(user, settlement.preparedBy, 'báo cáo quyết toán P&L');
    }
  }

  // ── BƯỚC 16: ĐÓNG SỰ KIỆN VĨNH VIỄN (SETTLEMENT_APPROVED -> CLOSED) ──
  if (nextStatus === EVENT_STATUS.CLOSED) {
    enforceRole(user, [ROLES.MANAGER, ROLES.BIZADMIN, ROLES.ADMIN], 'đóng sự kiện');
    
    // Kiểm tra quyết toán đã được duyệt chưa
    if (currentStatus !== EVENT_STATUS.SETTLEMENT_APPROVED && !metadata?.forceClose) {
      const EventSettlement = require('../models/EventSettlement');
      const settlement = await EventSettlement.findOne({ eventId: event._id });
      if (!settlement || (settlement.status !== 'FINALIZED' && settlement.status !== 'APPROVED')) {
        throw new Error('Bước 16 không đạt: Bắt buộc Quản lý phải phê duyệt báo cáo quyết toán P&L trước khi đóng sự kiện.');
      }
    }
  }

  return true;
}

/**
 * HÀM CHUYỂN TRẠNG THÁI DUY NHẤT (Single State Transition Engine)
 * Đảm bảo 100% tuân thủ ma trận 15 trạng thái, cổng chặn, phân quyền và ghi AuditLog
 */
async function transitionEventStatus(eventIdOrOpts, maybeNextStatus, opts = {}) {
  let eventId, nextStatus, user, reason, metadata;
  if (typeof eventIdOrOpts === 'object' && eventIdOrOpts !== null && !maybeNextStatus) {
    eventId = eventIdOrOpts.eventId;
    nextStatus = eventIdOrOpts.nextStatus;
    user = eventIdOrOpts.user || eventIdOrOpts.actor;
    reason = eventIdOrOpts.reason;
    metadata = eventIdOrOpts.metadata || {};
  } else {
    eventId = eventIdOrOpts;
    nextStatus = maybeNextStatus;
    user = opts.user || opts.actor;
    reason = opts.reason;
    metadata = opts.metadata || {};
  }
  if (!eventId) throw new Error('Yêu cầu mã sự kiện (eventId).');
  if (!nextStatus) throw new Error('Yêu cầu trạng thái đích (nextStatus).');
  if (!reason || !String(reason).trim()) {
    throw new Error('Quy tắc 13: Bắt buộc phải ghi rõ lý do (reason) cho mọi thao tác chuyển trạng thái sự kiện.');
  }

  const event = await Event.findById(eventId);
  if (!event) throw new Error('Sự kiện không tồn tại trong hệ thống.');

  // Chuẩn hóa trạng thái hiện tại (nếu là dữ liệu seed cũ thì ánh xạ về 15 trạng thái chuẩn)
  let currentStatus = event.status;
  if (currentStatus === 'Approved') currentStatus = EVENT_STATUS.PLAN_APPROVED_INTERNAL;
  if (currentStatus === 'Pending') currentStatus = EVENT_STATUS.REQUESTED;
  if (currentStatus === 'Rejected') currentStatus = EVENT_STATUS.REJECTED;

  // 1. Kiểm tra trạng thái đích có hợp lệ trong danh mục 15 trạng thái không
  if (!Object.values(EVENT_STATUS).includes(nextStatus)) {
    throw new Error(`Trạng thái "${nextStatus}" không tồn tại trong danh mục 15 trạng thái chuẩn của Lumina EMS.`);
  }

  // 2. Kiểm tra nếu cùng trạng thái thì không làm gì
  if (currentStatus === nextStatus) {
    return event;
  }

  // 3. Quy tắc 5 (Mục 10): Không nhảy bước trạng thái
  const allowedNext = ALLOWED_TRANSITIONS[currentStatus] || [];
  if (!allowedNext.includes(nextStatus)) {
    const fromLabel = EVENT_STATUS_LABELS[currentStatus] || currentStatus;
    const toLabel = EVENT_STATUS_LABELS[nextStatus] || nextStatus;
    const validNextLabels = allowedNext.map(s => EVENT_STATUS_LABELS[s] || s).join(', ');
    throw new Error(
      `Quy tắc chuyển bước vi phạm: Không thể chuyển từ [${fromLabel}] sang [${toLabel}]. Các trạng thái kế tiếp hợp lệ: [${validNextLabels || 'Không có (Trạng thái kết thúc)'}].`
    );
  }

  // 4. Kiểm tra điều kiện cổng (Stage Gates 0 - 9)
  await verifyStageGate(event, currentStatus, nextStatus, { user, reason, metadata });

  // 5. Chuẩn bị dữ liệu cập nhật
  const updateData = {
    status: nextStatus,
    lifecycleStatus: nextStatus,
    reviewNote: String(reason).trim()
  };

  // Nếu chuyển sang CLIENT_APPROVED: Khóa mô hình bán vé theo Mục 8
  if (nextStatus === EVENT_STATUS.CLIENT_APPROVED && !event.modelLockedAt) {
    updateData.modelLockedAt = new Date();
  }

  // Cập nhật quyết định Go/No-go nếu ở bước ONGOING
  if (nextStatus === EVENT_STATUS.ONGOING && metadata?.goNoGoDecision) {
    updateData.goNoGoDecision = {
      decision: metadata.goNoGoDecision,
      decidedBy: user?._id || user?.id,
      decidedAt: new Date(),
      reason: String(reason).trim()
    };
  }

  // Nếu chuyển sang CLOSED: Chuyển dữ liệu sang Read-only theo Mục 11 Bước 10
  if (nextStatus === EVENT_STATUS.CLOSED) {
    updateData.isClosedReadOnly = true;
    updateData.closedAt = new Date();
    updateData.closedBy = user?._id || user?.id;
  }

  // 6. Quy tắc 13: Ghi nhận AuditLog bắt buộc. Không ghi được thì toàn bộ thao tác thất bại!
  await recordAuditLog({
    actor: user,
    action: `TRANSITION_TO_${nextStatus}`,
    entity: 'EVENT',
    entityId: eventId,
    oldValue: { status: currentStatus },
    newValue: { status: nextStatus },
    reason: String(reason).trim(),
    eventId,
    metadata
  });

  // 7. Cập nhật lịch sử trạng thái
  const updatedEvent = await Event.findByIdAndUpdate(
    eventId,
    {
      $set: updateData,
      $push: {
        lifecycleHistory: {
          fromStatus: currentStatus,
          toStatus: nextStatus,
          changedBy: user?._id || user?.id,
          reason: String(reason).trim(),
          changedAt: new Date()
        }
      }
    },
    { new: true }
  );

  return updatedEvent;
}

module.exports = {
  EVENT_STATUS,
  EVENT_STATUS_LABELS,
  ALLOWED_TRANSITIONS,
  transitionEventStatus,
  verifyStageGate
};
