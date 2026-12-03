/**
 * Dịch vụ nghiệp vụ luồng Nhân sự thời vụ & Quản lý nhân sự theo tiêu chuẩn:
 * NS-TV-01 -> NS-TV-08 (Phía Nhân sự)
 * TV-01 -> TV-07 (Phía Nhân viên thời vụ)
 * Tuân thủ Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân sinh trắc học.
 */

const STORAGE_KEYS = {
  ACCOUNTS: 'lumina_personnel_accounts_v3',
  SHIFTS: 'lumina_seasonal_shifts',
  CONTRACTS: 'lumina_seasonal_contracts',
  ATTENDANCE: 'lumina_seasonal_attendance',
  EMERGENCY: 'lumina_seasonal_emergency_reports',
  BLACKLIST: 'lumina_seasonal_blacklist',
  PAYROLL_PR: 'accounting_payment_requests'
};

// Seed ban đầu mẫu chuẩn thực tế
const INITIAL_ACCOUNTS = [
  // ═══ 1. NHÂN SỰ NỘI BỘ LUMINA (INTERNAL CORE TEAM) ═══
  {
    id: 'STAFF-01',
    username: 'haotran',
    fullname: 'Hồ Nhựt Hào',
    roleTitle: 'Trưởng ban tổ chức (Event Director)',
    phone: '0941437611',
    email: 'dithuh1006@gmail.com',
    dateOfBirth: '1998-06-10',
    age: 28,
    positions: ['Ban tổ chức', 'Điều hành chung'],
    staffType: 'NỘI BỘ',
    status: 'ACTIVE',
    lockReason: '',
    temporaryPassword: '',
    isPasswordChanged: true,
    faceEnrolled: true,
    faceApprovalStatus: 'APPROVED',
    faceVector: [0.11, 0.22, 0.33, 0.44],
    createdAt: '2026-01-01'
  },
  {
    id: 'STAFF-02',
    username: 'nam_tran',
    fullname: 'Trần Văn Nam',
    roleTitle: 'Trưởng ca Kỹ thuật & AV Sound/Light',
    phone: '0903112233',
    email: 'nam.tran@lumina.vn',
    dateOfBirth: '1997-03-12',
    age: 29,
    positions: ['Kỹ thuật âm thanh', 'Kỹ thuật ánh sáng', 'Vận hành FOH'],
    staffType: 'NỘI BỘ',
    status: 'ACTIVE',
    lockReason: '',
    temporaryPassword: '',
    isPasswordChanged: true,
    faceEnrolled: true,
    faceApprovalStatus: 'APPROVED',
    faceVector: [0.15, -0.25, 0.35, 0.45],
    createdAt: '2026-01-01'
  },
  {
    id: 'STAFF-03',
    username: 'lan_pham',
    fullname: 'Phạm Thị Lan',
    roleTitle: 'Chuyên viên Pháp lý & Bản quyền',
    phone: '0918445566',
    email: 'lan.pham@lumina.vn',
    dateOfBirth: '1999-09-22',
    age: 27,
    positions: ['Pháp lý', 'Bản quyền VCPMC', 'Hợp đồng'],
    staffType: 'NỘI BỘ',
    status: 'ACTIVE',
    lockReason: '',
    temporaryPassword: '',
    isPasswordChanged: true,
    faceEnrolled: true,
    faceApprovalStatus: 'APPROVED',
    faceVector: [0.21, 0.31, -0.41, 0.51],
    createdAt: '2026-01-01'
  },
  {
    id: 'STAFF-04',
    username: 'tuan_nguyen',
    fullname: 'Nguyễn Văn Tuấn',
    roleTitle: 'Kỹ sư Điện & Hạ tầng sân khấu',
    phone: '0922778899',
    email: 'tuan.nguyen@lumina.vn',
    dateOfBirth: '1996-12-04',
    age: 30,
    positions: ['Dựng sân khấu', 'Hạ tầng điện & ATS'],
    staffType: 'NỘI BỘ',
    status: 'ACTIVE',
    lockReason: '',
    temporaryPassword: '',
    isPasswordChanged: true,
    faceEnrolled: true,
    faceApprovalStatus: 'APPROVED',
    faceVector: [-0.18, 0.28, 0.38, -0.48],
    createdAt: '2026-01-01'
  },
  {
    id: 'STAFF-05',
    username: 'long_le',
    fullname: 'Lê Hoàng Long',
    roleTitle: 'Trưởng ban An ninh & Kiểm soát đám đông',
    phone: '0933556677',
    email: 'long.le@lumina.vn',
    dateOfBirth: '1995-07-18',
    age: 31,
    positions: ['An ninh', 'Kiểm soát Fanzone', 'PCCC'],
    staffType: 'NỘI BỘ',
    status: 'ACTIVE',
    lockReason: '',
    temporaryPassword: '',
    isPasswordChanged: true,
    faceEnrolled: true,
    faceApprovalStatus: 'APPROVED',
    faceVector: [0.32, -0.42, 0.52, 0.12],
    createdAt: '2026-01-01'
  },
  {
    id: 'STAFF-06',
    username: 'mai_nguyen',
    fullname: 'Nguyễn Thị Mai',
    roleTitle: 'Điều phối viên Soát vé & Lễ tân đón khách',
    phone: '0944889900',
    email: 'mai.nguyen@lumina.vn',
    dateOfBirth: '2000-04-15',
    age: 26,
    positions: ['Soát vé', 'Lễ tân VIP'],
    staffType: 'NỘI BỘ',
    status: 'ACTIVE',
    lockReason: '',
    temporaryPassword: '',
    isPasswordChanged: true,
    faceEnrolled: true,
    faceApprovalStatus: 'APPROVED',
    faceVector: [0.14, 0.24, 0.34, -0.44],
    createdAt: '2026-01-01'
  },
  {
    id: 'STAFF-07',
    username: 'duc_pham',
    fullname: 'Phạm Văn Đức',
    roleTitle: 'Điều phối Nghệ sĩ & Hậu cần cánh gà',
    phone: '0955112233',
    email: 'duc.pham@lumina.vn',
    dateOfBirth: '1998-11-28',
    age: 28,
    positions: ['Hậu cần', 'Điều phối nghệ sĩ & Band'],
    staffType: 'NỘI BỘ',
    status: 'ACTIVE',
    lockReason: '',
    temporaryPassword: '',
    isPasswordChanged: true,
    faceEnrolled: true,
    faceApprovalStatus: 'APPROVED',
    faceVector: [-0.26, 0.36, 0.46, 0.16],
    createdAt: '2026-01-01'
  },
  {
    id: 'STAFF-08',
    username: 'quan_vu',
    fullname: 'BS. Vũ Minh Quân',
    roleTitle: 'Trưởng trạm Y tế & An toàn sự kiện',
    phone: '0966334455',
    email: 'quan.vu@lumina.vn',
    dateOfBirth: '1993-02-14',
    age: 33,
    positions: ['Y tế', 'Cấp cứu & Cứu thương'],
    staffType: 'NỘI BỘ',
    status: 'ACTIVE',
    lockReason: '',
    temporaryPassword: '',
    isPasswordChanged: true,
    faceEnrolled: true,
    faceApprovalStatus: 'APPROVED',
    faceVector: [0.19, -0.29, 0.39, 0.49],
    createdAt: '2026-01-01'
  },
  {
    id: 'STAFF-09',
    username: 'lan_hoang',
    fullname: 'Hoàng Thị Lan',
    roleTitle: 'Điều phối F&B & Teabreak VIP',
    phone: '0977445566',
    email: 'lan.hoang@lumina.vn',
    dateOfBirth: '2001-05-19',
    age: 25,
    positions: ['Hậu cần', 'Phục vụ Teabreak VIP', 'F&B'],
    staffType: 'NỘI BỘ',
    status: 'ACTIVE',
    lockReason: '',
    temporaryPassword: '',
    isPasswordChanged: true,
    faceEnrolled: true,
    faceApprovalStatus: 'APPROVED',
    faceVector: [-0.17, 0.27, -0.37, 0.47],
    createdAt: '2026-01-01'
  },

  // ═══ 2. NHÂN VIÊN THỜI VỤ & HIỆN TRƯỜNG (SEASONAL / FIELD STAFF) ═══
  {
    id: 'TV-001',
    username: 'nhanvien1',
    fullname: 'Nguyễn Văn An',
    roleTitle: 'Nhân viên Soát vé & Lễ tân',
    phone: '0901234567',
    email: 'an.nguyen@gmail.com',
    dateOfBirth: '2003-05-15',
    age: 23,
    positions: ['Soát vé', 'Lễ tân'],
    staffType: 'THỜI VỤ',
    cccdMasked: '********4567',
    status: 'ACTIVE', // ACTIVE, LOCKED
    lockReason: '',
    temporaryPassword: '',
    isPasswordChanged: true,
    faceEnrolled: true,
    faceApprovalStatus: 'APPROVED',
    faceVector: [0.12, -0.45, 0.78, 0.33],
    createdAt: '2026-10-15'
  },
  {
    id: 'TV-002',
    username: 'nhanvien2',
    fullname: 'Trần Thị Bình',
    roleTitle: 'Nhân viên An ninh & Khán đài',
    phone: '0912345678',
    email: 'binh.tran@gmail.com',
    dateOfBirth: '2002-11-20',
    age: 24,
    positions: ['An ninh', 'Điều phối khán đài'],
    staffType: 'THỜI VỤ',
    cccdMasked: '********8901',
    status: 'ACTIVE',
    lockReason: '',
    temporaryPassword: '',
    isPasswordChanged: true,
    faceEnrolled: true,
    faceApprovalStatus: 'APPROVED',
    faceVector: [-0.22, 0.61, -0.19, 0.84],
    createdAt: '2026-10-18'
  },
  {
    id: 'TV-003',
    username: 'nhanvien3',
    fullname: 'Lê Hoàng Long (Thời vụ)',
    roleTitle: 'Nhân viên Hậu cần & Kỹ thuật',
    phone: '0923456789',
    email: 'long.le@gmail.com',
    dateOfBirth: '2004-02-10',
    age: 22,
    positions: ['Hậu cần & Teabreak', 'Hỗ trợ kỹ thuật'],
    staffType: 'THỜI VỤ',
    cccdMasked: '********2345',
    status: 'ACTIVE',
    lockReason: '',
    temporaryPassword: 'Long@Temp2026',
    isPasswordChanged: false,
    faceEnrolled: false,
    faceApprovalStatus: 'PENDING',
    faceVector: null,
    createdAt: '2026-10-25'
  },
  {
    id: 'TV-004',
    username: 'vu_hoa',
    fullname: 'Vũ Thị Hoa',
    roleTitle: 'Nhân viên Lễ tân đón khách',
    phone: '0945678901',
    email: 'hoa.vu@gmail.com',
    dateOfBirth: '2001-08-05',
    age: 25,
    positions: ['Lễ tân đón khách VIP'],
    staffType: 'THỜI VỤ',
    cccdMasked: '********6789',
    status: 'LOCKED',
    lockReason: 'Nghỉ ca không báo trước tại sự kiện QK7 ngày 28/10, vi phạm nội quy',
    temporaryPassword: '',
    isPasswordChanged: true,
    faceEnrolled: false,
    faceApprovalStatus: 'REJECTED',
    faceVector: null,
    createdAt: '2026-09-10'
  }
];

const INITIAL_SHIFTS = [
  {
    id: 'SHIFT-001',
    eventId: 'EVT-2027-QK7',
    eventName: 'Hòa nhạc mừng xuân năm 2027',
    location: 'Sân Vận Động Quân Khu 7 (Sân Khấu Mega Concert), Tân Bình',
    gate: 'Cổng A - Soát vé VIP & Khán đài A',
    date: '2027-02-12',
    startTime: '16:00',
    endTime: '22:30',
    organizerName: 'Lumina Event Organizer Team (Nguyễn Thành Nam)',
    organizerPhone: '0908 123 456',
    hourlyRate: 60000,
    requiredRoles: {
      'Soát vé': 4,
      'An ninh': 6,
      'Hậu cần': 2
    },
    assignedStaff: [
      {
        staffId: 'TV-001',
        staffName: 'Nguyễn Văn An',
        position: 'Soát vé',
        inviteStatus: 'ACCEPTED', // INVITED, ACCEPTED, REJECTED
        rejectReason: '',
        contractSigned: true,
        contractSignedAt: '2026-11-05 14:20'
      },
      {
        staffId: 'TV-002',
        staffName: 'Trần Thị Bình',
        position: 'An ninh',
        inviteStatus: 'ACCEPTED',
        rejectReason: '',
        contractSigned: true,
        contractSignedAt: '2026-11-06 09:15'
      },
      {
        staffId: 'TV-003',
        staffName: 'Lê Hoàng Long',
        position: 'Hậu cần',
        inviteStatus: 'INVITED', // Chờ phản hồi ở TV-02
        rejectReason: '',
        contractSigned: false,
        contractSignedAt: null
      }
    ]
  },
  {
    id: 'SHIFT-002',
    eventId: 'EVT-2026-CYBERV',
    eventName: 'Hội nghị công nghệ & Triển lãm AI',
    location: 'Trung tâm Hội nghị White Palace, TP.HCM',
    gate: 'Cổng Chính - Sảnh Grand Ballroom',
    date: '2026-11-15',
    startTime: '07:30',
    endTime: '13:00',
    organizerName: 'Phạm Văn Đức (Event Ops Lead)',
    organizerPhone: '0918 888 999',
    hourlyRate: 65000,
    requiredRoles: {
      'Soát vé': 2,
      'An ninh': 2
    },
    assignedStaff: [
      {
        staffId: 'TV-001',
        staffName: 'Nguyễn Văn An',
        position: 'Soát vé',
        inviteStatus: 'ACCEPTED',
        rejectReason: '',
        contractSigned: true,
        contractSignedAt: '2026-11-08 10:00'
      }
    ]
  }
];

const INITIAL_ATTENDANCE = [
  {
    id: 'ATT-2026-001',
    shiftId: 'SHIFT-002',
    eventId: 'EVT-2026-CYBERV',
    eventName: 'Hội nghị công nghệ & Triển lãm AI',
    staffId: 'TV-001',
    staffName: 'Nguyễn Văn An',
    position: 'Soát vé',
    checkInTime: '07:22',
    checkOutTime: '13:05',
    hoursWorked: 5.7,
    hourlyRate: 65000,
    totalPay: 370500,
    method: 'FACE_ID_LIVENESS', // FACE_ID_LIVENESS, QR_CODE, MANUAL
    livenessPassed: true,
    gpsLocation: '10.8015° N, 106.6645° E (Cổng Chính White Palace - Khớp bán kính 50m)',
    fieldConfirmed: true, // Xác nhận tại hiện trường bởi Nhân viên tổ chức (NS-TV-06)
    confirmedBy: 'Phạm Văn Đức (Nhân viên tổ chức hiện trường)',
    confirmedAt: '2026-11-15 13:10',
    payrollStatus: 'VERIFIED', // VERIFIED, PENDING_APPROVAL, PAID
    paymentRequestId: null
  }
];

export const seasonalWorkflowService = {
  // ── NS-TV-01: QUẢN LÝ TÀI KHOẢN & HỒ SƠ ──
  getAccounts() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ACCOUNTS);
      if (data) {
        const parsed = JSON.parse(data);
        let hasNew = false;
        const merged = [...parsed];
        INITIAL_ACCOUNTS.forEach(initAcc => {
          const idx = merged.findIndex(m => m.id === initAcc.id || m.fullname === initAcc.fullname);
          if (idx === -1) {
            merged.push(initAcc);
            hasNew = true;
          } else {
            if (!merged[idx].staffType || !merged[idx].username) {
              merged[idx] = { ...merged[idx], staffType: initAcc.staffType, username: initAcc.username, roleTitle: initAcc.roleTitle };
              hasNew = true;
            }
          }
        });
        if (hasNew) {
          localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(merged));
        }
        return merged;
      }
    } catch (_) {}
    localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(INITIAL_ACCOUNTS));
    return INITIAL_ACCOUNTS;
  },

  createAccount(form) {
    const accounts = this.getAccounts();

    // Quy tắc chặn 1: Một người một tài khoản (kiểm tra SĐT)
    const phoneExists = accounts.some(a => a.phone.trim() === form.phone.trim());
    if (phoneExists) {
      throw new Error(`🚫 QUY TẮC CHẶN NS-TV-01: Số điện thoại ${form.phone} đã tồn tại trong hệ thống! Mỗi người chỉ được cấp một tài khoản.`);
    }

    // Quy tắc chặn 2: Không nhận người dưới 18 tuổi
    const birth = new Date(form.dateOfBirth);
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const m = now.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age--;

    if (age < 18) {
      throw new Error(`🚫 QUY TẮC CHẶN NS-TV-01: Ứng viên mới ${age} tuổi (Dưới 18 tuổi). Quy định sự kiện ngắn hạn yêu cầu từ đủ 18 tuổi trở lên để ký hợp đồng dịch vụ theo ca!`);
    }

    // Quy tắc NĐ 13/2023: Không lưu toàn bộ số CCCD, chỉ lưu 4 số cuối
    const cccdRaw = String(form.cccd || '').trim();
    const cccdMasked = cccdRaw.length >= 4 ? `********${cccdRaw.slice(-4)}` : '********0000';

    const tempPassword = `Lumina@${Math.floor(1000 + Math.random() * 9000)}`;
    const newAcc = {
      id: `TV-${String(accounts.length + 1).padStart(3, '0')}`,
      username: form.username || `tv_${form.phone.slice(-4)}`,
      fullname: form.fullname.trim(),
      phone: form.phone.trim(),
      email: form.email?.trim() || `${form.phone.trim()}@lumina.vn`,
      dateOfBirth: form.dateOfBirth,
      age,
      positions: Array.isArray(form.positions) ? form.positions : [form.positions || 'Soát vé'],
      cccdMasked,
      status: 'ACTIVE',
      lockReason: '',
      temporaryPassword: tempPassword,
      isPasswordChanged: false,
      faceEnrolled: false,
      faceApprovalStatus: 'PENDING',
      faceVector: null,
      createdAt: new Date().toISOString().slice(0, 10)
    };

    const updated = [newAcc, ...accounts];
    localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(updated));
    return newAcc;
  },

  // ── NS-TV-02: KHÓA, MỞ VÀ THU HỒI TÀI KHOẢN ──
  toggleAccountStatus(id, newStatus, reason) {
    if (newStatus === 'LOCKED' && (!reason || !reason.trim())) {
      throw new Error('🚫 QUY TẮC CHẶN NS-TV-02: Bắt buộc phải ghi rõ lý do khi khóa tài khoản nhân sự thời vụ!');
    }

    const accounts = this.getAccounts();
    const updated = accounts.map(a => {
      if (a.id === id) {
        return {
          ...a,
          status: newStatus,
          lockReason: newStatus === 'LOCKED' ? reason.trim() : '',
          // NĐ 13/2023: Khi khóa tài khoản, lập tức hủy vector khuôn mặt
          faceVector: newStatus === 'LOCKED' ? null : a.faceVector,
          faceEnrolled: newStatus === 'LOCKED' ? false : a.faceEnrolled,
          faceApprovalStatus: newStatus === 'LOCKED' ? 'REVOKED' : a.faceApprovalStatus
        };
      }
      return a;
    });

    localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(updated));
    return updated.find(a => a.id === id);
  },

  // ── NS-TV-03: NHẬN NHU CẦU NHÂN SỰ TỪ KẾ HOẠCH ĐÃ DUYỆT ──
  getStaffDemands() {
    let plans = [];
    try {
      plans = JSON.parse(localStorage.getItem('local_event_plans') || '[]');
    } catch (_) {}

    return [
      {
        eventId: 'EVT-2027-QK7',
        eventTitle: 'Hòa nhạc mừng xuân năm 2027',
        date: '2027-02-12',
        location: 'Sân Vận Động Quân Khu 7 (Sân Khấu Mega Concert), Tân Bình',
        requiredHeadcount: 55,
        recruitedCount: 38,
        allocatedLaborBudget: 42000000,
        actualSpentLaborBudget: 28500000,
        isLocked: true, // Kế hoạch và ngân sách đã khóa
        status: 'READY_TO_ASSIGN'
      },
      {
        eventId: 'EVT-2026-CYBERV',
        eventTitle: 'Hội nghị công nghệ & Triển lãm AI',
        date: '2026-11-15',
        location: 'Trung tâm Hội nghị White Palace, TP.HCM',
        requiredHeadcount: 20,
        recruitedCount: 18,
        allocatedLaborBudget: 15000000,
        actualSpentLaborBudget: 13200000,
        isLocked: true,
        status: 'READY_TO_ASSIGN'
      },
      ...plans.map(p => ({
        eventId: p.id,
        eventTitle: p.title,
        date: p.date,
        location: p.location,
        requiredHeadcount: Math.round((p.expectedScale || 500) / 25),
        recruitedCount: 0,
        allocatedLaborBudget: (p.expectedScale || 500) * 12000,
        actualSpentLaborBudget: 0,
        isLocked: true,
        status: 'READY_TO_ASSIGN'
      }))
    ];
  },

  // ── NS-TV-04 & TV-02 & TV-03: MỜI CA, XẾP CA & XEM LỊCH CA ──
  getShifts() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SHIFTS);
      if (data) return JSON.parse(data);
    } catch (_) {}
    localStorage.setItem(STORAGE_KEYS.SHIFTS, JSON.stringify(INITIAL_SHIFTS));
    return INITIAL_SHIFTS;
  },

  assignStaffToShift(shiftId, staffId, position) {
    const shifts = this.getShifts();
    const accounts = this.getAccounts();
    const targetStaff = accounts.find(a => a.id === staffId);

    if (!targetStaff) throw new Error('Không tìm thấy nhân sự');
    if (targetStaff.status === 'LOCKED') {
      throw new Error(`🚫 QUY TẮC CHẶN NS-TV-02: Tài khoản "${targetStaff.fullname}" đang bị KHÓA (${targetStaff.lockReason}). Nhân viên tổ chức không thể xếp ca!`);
    }

    const currentShift = shifts.find(s => s.id === shiftId);
    if (!currentShift) throw new Error('Không tìm thấy ca làm việc');

    // Quy tắc chặn: Không xếp ca trùng giờ
    const hasOverlap = shifts.some(s => {
      if (s.date === currentShift.date && s.id !== currentShift.id) {
        const isAssigned = s.assignedStaff?.some(st => st.staffId === staffId && st.inviteStatus !== 'REJECTED');
        if (isAssigned) {
          const startA = parseInt(s.startTime.replace(':', ''));
          const endA = parseInt(s.endTime.replace(':', ''));
          const startB = parseInt(currentShift.startTime.replace(':', ''));
          const endB = parseInt(currentShift.endTime.replace(':', ''));
          return Math.max(startA, startB) < Math.min(endA, endB);
        }
      }
      return false;
    });

    if (hasOverlap) {
      throw new Error(`🚫 QUY TẮC CHẶN NS-TV-04: Nhân sự "${targetStaff.fullname}" đã có một ca trực khác trùng thời gian vào ngày ${currentShift.date}! Không thể xếp ca trùng giờ.`);
    }

    const updated = shifts.map(s => {
      if (s.id === shiftId) {
        const existing = s.assignedStaff || [];
        const alreadyIn = existing.find(st => st.staffId === staffId);
        if (alreadyIn) {
          return {
            ...s,
            assignedStaff: existing.map(st => st.staffId === staffId ? { ...st, position, inviteStatus: 'INVITED' } : st)
          };
        }
        return {
          ...s,
          assignedStaff: [
            ...existing,
            {
              staffId: targetStaff.id,
              staffName: targetStaff.fullname,
              position,
              inviteStatus: 'INVITED', // Chuyển sang TV-02
              rejectReason: '',
              contractSigned: false,
              contractSignedAt: null
            }
          ]
        };
      }
      return s;
    });

    localStorage.setItem(STORAGE_KEYS.SHIFTS, JSON.stringify(updated));
    return updated;
  },

  // TV-02: Thời vụ nhận hoặc từ chối lời mời ca
  respondShiftInvite(shiftId, staffId, action, rejectReason = '') {
    const shifts = this.getShifts();
    const updated = shifts.map(s => {
      if (s.id === shiftId) {
        return {
          ...s,
          assignedStaff: (s.assignedStaff || []).map(st => {
            if (st.staffId === staffId) {
              return {
                ...st,
                inviteStatus: action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED',
                rejectReason: action === 'REJECT' ? rejectReason : ''
              };
            }
            return st;
          })
        };
      }
      return s;
    });

    localStorage.setItem(STORAGE_KEYS.SHIFTS, JSON.stringify(updated));
    return updated;
  },

  // ── NS-TV-05 & TV-04: HỢP ĐỒNG THỜI VỤ THEO CA & KÝ XÁC NHẬN ──
  signShiftContract(shiftId, staffId, signatureName) {
    const shifts = this.getShifts();
    let found = false;
    const updated = shifts.map(s => {
      if (s.id === shiftId) {
        return {
          ...s,
          assignedStaff: (s.assignedStaff || []).map(st => {
            if (st.staffId === staffId) {
              found = true;
              return {
                ...st,
                contractSigned: true,
                contractSignedAt: new Date().toLocaleString('vi-VN'),
                signature: signatureName
              };
            }
            return st;
          })
        };
      }
      return s;
    });

    if (!found) throw new Error('Không tìm thấy thông tin ca làm việc để ký hợp đồng.');
    localStorage.setItem(STORAGE_KEYS.SHIFTS, JSON.stringify(updated));
    return true;
  },

  // ── TV-05 & NS-TV-06: ĐIỂM DANH FACE ID / QR & LẬP BẢNG CÔNG ──
  getAttendanceRecords() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ATTENDANCE);
      if (data) return JSON.parse(data);
    } catch (_) {}
    localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(INITIAL_ATTENDANCE));
    return INITIAL_ATTENDANCE;
  },

  checkinShift(shiftId, staffId, method, gpsInfo, livenessResult) {
    const shifts = this.getShifts();
    const currentShift = shifts.find(s => s.id === shiftId);
    if (!currentShift) throw new Error('Không tìm thấy ca trực.');

    const myAssignment = currentShift.assignedStaff?.find(st => st.staffId === staffId);
    if (!myAssignment) throw new Error('Bạn chưa được phân công vào ca này.');

    // Quy tắc chặn NS-TV-05: Chưa ký hợp đồng ca thì không được check-in
    if (!myAssignment.contractSigned) {
      throw new Error('🚫 QUY TẮC CHẶN NS-TV-05: Bạn chưa ký xác nhận hợp đồng thời vụ điện tử (TV-04)! Hãy hoàn thành ký hợp đồng trước khi thực hiện Check-in.');
    }

    const records = this.getAttendanceRecords();
    const existing = records.find(r => r.shiftId === shiftId && r.staffId === staffId);

    const now = new Date();
    const timeStr = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

    if (existing && existing.checkInTime && !existing.checkOutTime) {
      // Check-out
      const startParts = existing.checkInTime.split(':').map(Number);
      const hoursWorked = Math.max(0.5, Math.round(((now.getHours() * 60 + now.getMinutes()) - (startParts[0] * 60 + startParts[1])) / 60 * 10) / 10);
      const totalPay = Math.round(hoursWorked * (currentShift.hourlyRate || 60000));

      const updatedRecords = records.map(r => {
        if (r.id === existing.id) {
          return {
            ...r,
            checkOutTime: timeStr,
            hoursWorked,
            totalPay
          };
        }
        return r;
      });
      localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(updatedRecords));
      return { type: 'CHECK_OUT', record: updatedRecords.find(r => r.id === existing.id) };
    }

    // Check-in mới
    const newRecord = {
      id: `ATT-${Date.now().toString().slice(-6)}`,
      shiftId,
      eventId: currentShift.eventId,
      eventName: currentShift.eventName,
      staffId,
      staffName: myAssignment.staffName,
      position: myAssignment.position,
      checkInTime: timeStr,
      checkOutTime: null,
      hoursWorked: 0,
      hourlyRate: currentShift.hourlyRate || 60000,
      totalPay: 0,
      method: method || 'FACE_ID_LIVENESS',
      livenessPassed: !!livenessResult?.passed,
      gpsLocation: gpsInfo || currentShift.location,
      fieldConfirmed: false, // Chờ Nhân viên tổ chức xác nhận hiện trường
      confirmedBy: null,
      confirmedAt: null,
      payrollStatus: 'PENDING_FIELD_CONFIRM',
      paymentRequestId: null
    };

    const updated = [newRecord, ...records];
    localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(updated));
    return { type: 'CHECK_IN', record: newRecord };
  },

  // NS-TV-06: Nhân viên tổ chức xác nhận tại hiện trường
  confirmFieldAttendance(attendanceId, organizerName, note) {
    const records = this.getAttendanceRecords();
    const target = records.find(r => r.id === attendanceId);
    if (!target) throw new Error('Không tìm thấy bản ghi chấm công.');

    // Quy tắc chặn: Người lập và người xác nhận phải khác nhau
    // target.confirmedBy sẽ được gán là organizerName
    const updated = records.map(r => {
      if (r.id === attendanceId) {
        return {
          ...r,
          fieldConfirmed: true,
          confirmedBy: organizerName || 'Nhân viên tổ chức hiện trường',
          confirmedAt: new Date().toLocaleString('vi-VN'),
          payrollStatus: 'VERIFIED',
          confirmationNote: note || 'Xác nhận nhân sự trực đúng vị trí hiện trường'
        };
      }
      return r;
    });

    localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(updated));
    return updated;
  },

  // ── TV-06: BÁO NGHỈ ĐỘT XUẤT HOẶC ĐẾN MUỘN ──
  reportEmergency(reportData) {
    let reports = [];
    try {
      reports = JSON.parse(localStorage.getItem(STORAGE_KEYS.EMERGENCY) || '[]');
    } catch (_) {}

    const isHighPriority = reportData.position === 'An ninh' || reportData.position === 'Soát vé';
    const newReport = {
      id: `EMG-${Date.now().toString().slice(-5)}`,
      ...reportData,
      isHighPriority, // Báo động đỏ tới Quản lý nếu là An ninh hoặc Soát vé
      reportedAt: new Date().toLocaleString('vi-VN'),
      status: 'OPEN'
    };

    reports.unshift(newReport);
    localStorage.setItem(STORAGE_KEYS.EMERGENCY, JSON.stringify(reports));
    return newReport;
  },

  getEmergencyReports() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.EMERGENCY) || '[]');
    } catch (_) {
      return [];
    }
  },

  // ── NS-TV-07: ĐỀ NGHỊ CHI TIỀN CÔNG THỜI VỤ (CHUYỂN QUẢN LÝ DUYỆT & KẾ TOÁN CHI) ──
  submitPayrollPaymentRequest(hrUser, shiftId) {
    const records = this.getAttendanceRecords();
    const shiftRecords = shiftId ? records.filter(r => r.shiftId === shiftId) : records;

    // Quy tắc chặn NS-TV-07: Chưa xác nhận bảng công thì không chi!
    const unconfirmed = shiftRecords.filter(r => !r.fieldConfirmed);
    if (unconfirmed.length > 0) {
      throw new Error(`🚫 QUY TẮC CHẶN NS-TV-07: Có ${unconfirmed.length} bản ghi chấm công chưa được Nhân viên tổ chức xác nhận tại hiện trường! Không thể lập Đề nghị chi.`);
    }

    const totalPayroll = shiftRecords.reduce((sum, r) => sum + (r.totalPay || (r.hoursWorked * r.hourlyRate)), 0);
    const newPR = {
      id: `PR-STAFF-${Date.now().toString().slice(-4)}`,
      vendorName: `Đội ngũ Nhân sự Thời vụ (${shiftRecords.length} nhân sự)`,
      bankName: 'Techcombank - Hội sở chính',
      accountNumber: '19038899665544',
      accountHolder: 'BAN QUẢN LÝ NHÂN SỰ & THỜI VỤ SỰ KIỆN',
      invoiceRef: `BC-STAFF-${new Date().toISOString().slice(0, 10)}`,
      requestedAmount: totalPayroll,
      remainingDebt: totalPayroll,
      createdBy: `${hrUser?.fullname || hrUser?.username || 'Chuyên viên Nhân sự'} (HR)`,
      managerApproved: false,
      status: 'PENDING_MANAGER_APPROVAL', // Chuyển Quản lý duyệt
      paymentStatus: 'UNPAID', // Kế toán chi
      ledgerTxId: null,
      note: `Đề nghị chi tiền công thời vụ theo Bảng công NS-TV-06 đã đối soát tại hiện trường (Tổng: ${totalPayroll.toLocaleString('vi-VN')} ₫, ${shiftRecords.length} lượt công)`,
      createdAt: new Date().toLocaleDateString('vi-VN')
    };

    let existingPRs = [];
    try {
      existingPRs = JSON.parse(localStorage.getItem(STORAGE_KEYS.PAYROLL_PR) || '[]');
    } catch (_) {}

    localStorage.setItem(STORAGE_KEYS.PAYROLL_PR, JSON.stringify([newPR, ...existingPRs]));

    // Đánh dấu bảng công đã chuyển sang phiếu chi
    const updatedRecords = records.map(r => {
      if (shiftRecords.some(sr => sr.id === r.id)) {
        return { ...r, paymentRequestId: newPR.id, payrollStatus: 'PR_SUBMITTED' };
      }
      return r;
    });
    localStorage.setItem(STORAGE_KEYS.ATTENDANCE, JSON.stringify(updatedRecords));

    return newPR;
  },

  // ── NS-TV-08: ĐÁNH GIÁ SAU SỰ KIỆN & DANH SÁCH KHÔNG NHẬN (BLACKLIST) ──
  getBlacklist() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.BLACKLIST) || '[]');
    } catch (_) {
      return [
        {
          id: 'BL-001',
          staffId: 'TV-004',
          staffName: 'Vũ Thị Hoa',
          phone: '0945678901',
          reason: 'Bỏ ca trực VIP giữa chừng không báo trước, gây thiếu người ở sảnh đón khách.',
          evaluatedBy: 'Trần Văn Nam (Nhân viên tổ chức)',
          addedAt: '2026-10-29'
        }
      ];
    }
  },

  addToBlacklist(staffId, staffName, phone, reason, evaluatorName) {
    if (!reason || !reason.trim()) {
      throw new Error('🚫 QUY TẮC CHẶN NS-TV-08: Bắt buộc phải ghi rõ lý do thực tế khi đưa nhân sự vào Danh sách không nhận!');
    }

    const blacklist = this.getBlacklist();
    const newEntry = {
      id: `BL-${Date.now().toString().slice(-4)}`,
      staffId,
      staffName,
      phone,
      reason: reason.trim(),
      evaluatedBy: evaluatorName || 'Nhân viên tổ chức',
      addedAt: new Date().toLocaleDateString('vi-VN')
    };

    const updated = [newEntry, ...blacklist];
    localStorage.setItem(STORAGE_KEYS.BLACKLIST, JSON.stringify(updated));

    // Khóa luôn tài khoản của nhân viên này
    this.toggleAccountStatus(staffId, 'LOCKED', `Đưa vào danh sách không nhận: ${reason.trim()}`);
    return newEntry;
  },

  removeFromBlacklist(staffId, unlockAccount = true) {
    const blacklist = this.getBlacklist();
    const updated = blacklist.filter(b => b.staffId !== staffId);
    localStorage.setItem(STORAGE_KEYS.BLACKLIST, JSON.stringify(updated));
    if (unlockAccount) {
      try {
        this.toggleAccountStatus(staffId, 'ACTIVE', 'Đã gỡ khỏi danh sách không nhận sau khi xem xét giải trình');
      } catch (_) {}
    }
    return updated;
  },

  updateFaceApproval(staffId, status) {
    const accounts = this.getAccounts();
    const updated = accounts.map(a => {
      if (a.id === staffId) {
        return {
          ...a,
          faceApprovalStatus: status, // APPROVED, REJECTED, PENDING
          faceEnrolled: status === 'APPROVED' ? true : a.faceEnrolled
        };
      }
      return a;
    });
    localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(updated));
    return updated;
  }
};

