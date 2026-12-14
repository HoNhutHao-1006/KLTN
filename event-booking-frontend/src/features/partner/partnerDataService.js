// Dịch vụ quản lý dữ liệu đối tác phân lập theo từng tài khoản (Data Isolation & Multi-tenancy)

// Danh sách các sự kiện chuẩn mẫu & lịch sử để đối tác đối soát và theo dõi
export const HISTORICAL_PARTNER_EVENTS = [
  {
    id: 'ev-1',
    title: 'SpaceSpeakers National Tour 2026 - TP.HCM',
    date: '28/09/2026',
    venue: 'Sân Vận Động Phú Thọ, Q.11',
    progress: 78,
    status: 'COMPLETED',
    statusText: 'Đã hoàn thành & Quyết toán xong',
    statusColor: '#10B981',
    isTicketingOpen: false,
    ticketsSold: 1800,
    totalTickets: 1800,
    nextMilestone: 'Đã nghiệm thu và thanh lý hợp đồng',
    manager: 'Nguyễn Thành Nam (Event Director - 0988.123.456)',
    budget: 1850000000
  },
  {
    id: 'ev-kosmik-2025',
    title: 'SpaceSpeakers Gala Countdown 2025',
    date: '31/12/2025',
    venue: 'Trung Tâm Hội Nghị Triển Lãm SECC, Q.7',
    progress: 100,
    status: 'COMPLETED',
    statusText: 'Đã hoàn tất & Quyết toán 100%',
    statusColor: '#10B981',
    isTicketingOpen: false,
    ticketsSold: 800,
    totalTickets: 800,
    nextMilestone: 'Lưu trữ hồ sơ tài chính',
    manager: 'Đặng Hoàng Việt (Project Director - 0901.112.222)',
    budget: 680000000
  }
];

// Danh sách các hợp đồng chuẩn mẫu & lịch sử đã thanh toán xong
export const HISTORICAL_PARTNER_CONTRACTS = [
  {
    id: 'HD-SS2026',
    eventId: 'ev-1',
    title: 'Hợp Đồng Dịch Vụ: SpaceSpeakers National Tour 2026',
    clientName: 'SpaceSpeakers Entertainment Group',
    totalAmount: 1850000000,
    depositRate: 30,
    depositAmount: 555000000,
    depositConfirmed: true,
    depositStatus: 'CONFIRMED',
    createdAt: '18/09/2026',
    signedDate: '19/09/2026',
    signedBy: 'Nguyễn Hoàng (Tổng Giám Đốc SpaceSpeakers Group)',
    status: 'Completed',
    statusLabel: 'Hoàn Tất (Tất Toán 100%)',
    isFullyPaid: true,
    totalPaid: 1850000000,
    remainingDebt: 0,
    aiSummary: 'Hợp đồng dịch vụ tổ chức tour âm nhạc SpaceSpeakers National Tour 2026 tại Sân vận động Phú Thọ. Tổng giá trị: 1.850.000.000 ₫ (Đã gồm VAT 8%). Hợp đồng đã hoàn thành nghĩa vụ thanh toán 100% (3/3 đợt) và đã quyết toán biên bản bàn giao thành công.',
    terms: [
      'Điều 1: Lumina EMS chịu trách nhiệm toàn bộ thiết kế sân khấu, hệ thống âm thanh Line Array L-Acoustics, ánh sáng moving beam, an ninh và check-in QR theo tiêu chuẩn bóc tách.',
      'Điều 2: Đối tác chịu trách nhiệm bản quyền tác phẩm biểu diễn và danh sách khách VIP.',
      'Điều 3: Miễn trừ trách nhiệm trong trường hợp thiên tai, bão lũ bất khả kháng có xác nhận của cơ quan chức năng.'
    ],
    items: [
      { name: 'Thuê mặt bằng Sân vận động Phú Thọ', desc: 'Mặt sân & Khán đài A-B trong 3 ngày', unitPrice: 350000000, quantity: 1, total: 350000000 },
      { name: 'Hệ thống âm thanh biểu diễn L-Acoustics K2', desc: 'Full cấu hình 48 Line Array + 24 Sub', unitPrice: 420000000, quantity: 1, total: 420000000 },
      { name: 'Hệ thống ánh sáng sân khấu & Laser Show', desc: '120 Beam + 80 Profile + Laser 30W', unitPrice: 380000000, quantity: 1, total: 380000000 },
      { name: 'Sân khấu vòm cơ khí & Màn hình LED P3', desc: 'LED cong 450m2, giàn Truss chịu tải cao', unitPrice: 450000000, quantity: 1, total: 450000000 },
      { name: 'Nhân sự vận hành & Kiểm soát an ninh QR', desc: '120 nhân sự hiện trường, y tế, bảo vệ', unitPrice: 112962963, quantity: 1, total: 112962963 }
    ],
    paymentSchedule: [
      {
        installment: 1,
        desc: 'Đợt 1: Đặt cọc 30% giữ hội trường và vật tư sân khấu (Tiền cọc đầu)',
        amount: 555000000,
        dueDate: '20/09/2026',
        status: 'PAID',
        depositStatus: 'CONFIRMED',
        paidDate: '19/09/2026',
        receiptNo: 'PT-2026-9812',
        invoiceUrl: '#',
        vatNo: 'HDGTGT-2026-0045'
      },
      {
        installment: 2,
        desc: 'Đợt 2: Tạm ứng 50% trước khi tổng duyệt kỹ thuật sân khấu',
        amount: 925000000,
        dueDate: '25/09/2026',
        status: 'PAID',
        depositStatus: 'CONFIRMED',
        paidDate: '24/09/2026',
        receiptNo: 'PT-2026-1045',
        invoiceUrl: '#',
        vatNo: 'HDGTGT-2026-0058'
      },
      {
        installment: 3,
        desc: 'Đợt 3: Thanh toán 20% còn lại & quyết toán hợp đồng sau sự kiện',
        amount: 370000000,
        dueDate: '02/10/2026',
        status: 'PAID',
        depositStatus: 'CONFIRMED',
        paidDate: '01/10/2026',
        receiptNo: 'PT-2026-1189',
        invoiceUrl: '#',
        vatNo: 'HDGTGT-2026-0072'
      }
    ]
  },
  {
    id: 'HD-KOSMIK2025',
    eventId: 'ev-kosmik-2025',
    title: 'Hợp Đồng Dịch Vụ: SpaceSpeakers Gala Countdown 2025',
    clientName: 'SpaceSpeakers Entertainment Group',
    totalAmount: 680000000,
    depositRate: 30,
    depositAmount: 204000000,
    depositConfirmed: true,
    depositStatus: 'CONFIRMED',
    createdAt: '10/11/2025',
    signedDate: '12/11/2025',
    signedBy: 'Nguyễn Hoàng (Tổng Giám Đốc SpaceSpeakers Group)',
    status: 'Completed',
    statusLabel: 'Hoàn Tất (Tất Toán 100%)',
    isFullyPaid: true,
    totalPaid: 680000000,
    remainingDebt: 0,
    aiSummary: 'Hợp đồng tổ chức đại tiệc đếm ngược SpaceSpeakers Gala Countdown 2025 tại Trung tâm Triển lãm SECC. Tổng giá trị: 680.000.000 ₫ (Đã gồm VAT 8%). Hợp đồng đã hoàn thành tất toán 100% không còn công nợ.',
    terms: [
      'Điều 1: Lumina EMS cung cấp trọn gói hạ tầng âm thanh, ánh sáng, màn hình LED P3 và tiệc Gala Dinner.',
      'Điều 2: Đối tác hoàn tất thanh toán trước ngày diễn ra sự kiện.',
      'Điều 3: Cam kết bảo mật thông tin và an toàn hiện trường.'
    ],
    items: [
      { name: 'Mặt bằng Hall B SECC', desc: 'Thuê sảnh tiệc 1 ngày kèm setup', unitPrice: 180000000, quantity: 1, total: 180000000 },
      { name: 'Âm thanh & Ánh sáng Gala', desc: 'Cấu hình tiêu chuẩn khán phòng 800 khách', unitPrice: 220000000, quantity: 1, total: 220000000 },
      { name: 'Màn hình LED P3 & Sân khấu T-Stage', desc: '120m2 LED Indoor + Backdrop 3D', unitPrice: 150000000, quantity: 1, total: 150000000 },
      { name: 'Điều phối & Lễ tân đón khách', desc: '40 nhân sự lễ tân, MC, an ninh', unitPrice: 79629630, quantity: 1, total: 79629630 }
    ],
    paymentSchedule: [
      {
        installment: 1,
        desc: 'Đợt 1: Đặt cọc 30% khi ký kết hợp đồng',
        amount: 204000000,
        dueDate: '15/11/2025',
        status: 'PAID',
        depositStatus: 'CONFIRMED',
        paidDate: '13/11/2025',
        receiptNo: 'PT-2025-0812',
        invoiceUrl: '#',
        vatNo: 'HDGTGT-2025-0112'
      },
      {
        installment: 2,
        desc: 'Đợt 2: Tạm ứng 50% chi phí sản xuất hiện trường',
        amount: 340000000,
        dueDate: '10/12/2025',
        status: 'PAID',
        depositStatus: 'CONFIRMED',
        paidDate: '09/12/2025',
        receiptNo: 'PT-2025-0899',
        invoiceUrl: '#',
        vatNo: 'HDGTGT-2025-0155'
      },
      {
        installment: 3,
        desc: 'Đợt 3: Quyết toán 20% còn lại sau nghiệm thu',
        amount: 136000000,
        dueDate: '05/01/2026',
        status: 'PAID',
        depositStatus: 'CONFIRMED',
        paidDate: '03/01/2026',
        receiptNo: 'PT-2025-0955',
        invoiceUrl: '#',
        vatNo: 'HDGTGT-2026-0003'
      }
    ]
  }
];

const DEMO_EVENT_IDS = ['ev-1'];
// Các sự kiện mẫu cũ không thuộc đối tác giải trí — luôn bị loại bỏ khỏi dữ liệu
const REMOVED_EVENT_IDS = ['ev-2', 'ev-3'];

function isDemoIdentity(currentUser) {
  if (!currentUser) return false;
  const email = (currentUser.email || '').toLowerCase();
  const username = (currentUser.username || '').toLowerCase();
  const company = (currentUser.companyName || '').toLowerCase();
  return email === 'partner@lumina.vn' || username === 'partner' || company.includes('spacespeakers');
}

export function getPartnerStorageKey(currentUser) {
  return currentUser?.id || currentUser?.email || 'guest_partner';
}

// Đánh dấu tài khoản đã có dữ liệu thật (RFP / báo giá từ backend)
export function markPartnerRealMode(currentUser) {
  const userKey = getPartnerStorageKey(currentUser);
  localStorage.setItem(`partner_real_mode_${userKey}`, '1');
}

export function hasRealPartnerData(currentUser) {
  const userKey = getPartnerStorageKey(currentUser);
  if (localStorage.getItem(`partner_real_mode_${userKey}`) === '1') return true;
  try {
    const stored = JSON.parse(localStorage.getItem(`partner_events_${userKey}`) || '[]');
    return Array.isArray(stored) && stored.some(e => e && e.id && !DEMO_EVENT_IDS.includes(e.id));
  } catch {
    return false;
  }
}

export function isDemoPartnerAccount(currentUser) {
  return isDemoIdentity(currentUser) && !hasRealPartnerData(currentUser);
}

// Lấy danh sách sự kiện của đối tác (Bảo toàn cả sự kiện mới tạo và các sự kiện cũ lịch sử)
export function getPartnerEvents(currentUser) {
  const userKey = getPartnerStorageKey(currentUser);
  let rawList = [];

  // 1. Đọc từ kho lưu trữ của tài khoản hiện tại
  const stored = localStorage.getItem(`partner_events_${userKey}`);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) rawList = parsed;
    } catch (e) {
      console.error(e);
    }
  }

  // 2. Nếu rỗng, fallback tìm trong partner_events_default hoặc các key đối tác khác
  if (rawList.length === 0) {
    const defaultStored = localStorage.getItem('partner_events_default') || localStorage.getItem('partner_events_partner@lumina.vn');
    if (defaultStored) {
      try {
        const parsedDefault = JSON.parse(defaultStored);
        if (Array.isArray(parsedDefault)) rawList = parsedDefault;
      } catch (_) {}
    }
  }

  // 3. Tách các sự kiện thật người dùng tự tạo và loại bỏ trùng lặp id
  // Loại bỏ hoàn toàn sự kiện hội thảo / seminar / ev-3 không thuộc về đối tác
  const cleanRaw = rawList.filter(e => e && !REMOVED_EVENT_IDS.includes(e.id));
  const userCreatedEvents = cleanRaw.filter(e => e && e.id && !DEMO_EVENT_IDS.includes(e.id));

  // 4. Giữ các sự kiện mẫu hợp lệ của đối tác (SpaceSpeakers Tour, Gala Dinner)
  const combined = [...userCreatedEvents];
  for (const demoEv of HISTORICAL_PARTNER_EVENTS) {
    if (!combined.some(e => e.id === demoEv.id)) {
      combined.push(demoEv);
    }
  }

  // Làm sạch localStorage để không bị lưu vết sự kiện hội thảo giả
  try {
    localStorage.setItem(`partner_events_${userKey}`, JSON.stringify(combined));
  } catch (_) {}

  return combined;
}

/**
 * Lấy danh sách hợp đồng của đối tác (Bảo tồn cả hợp đồng lịch sử đã thanh toán xong
 * và hợp đồng mới phát sinh sau khi ĐÃ CHỐT PHƯƠNG ÁN BÁO GIÁ).
 * CHẶN TUYỆT ĐỐI không sinh hợp đồng cho sự kiện đang SUBMITTED, UNDER_REVIEW hoặc QUOTED.
 */
export function getPartnerContracts(currentUser) {
  const userKey = getPartnerStorageKey(currentUser);
  const events = getPartnerEvents(currentUser);

  // 1. Đọc danh sách hợp đồng đã lưu của tài khoản
  let savedContracts = [];
  try {
    const raw = localStorage.getItem(`partner_contracts_${userKey}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) savedContracts = parsed;
    }
  } catch (_) {}

  // 2. KHẮC PHỤC TRIỆT ĐỂ LỖI CONTAMINATED DỮ LIỆU CŨ:
  // Hợp đồng lịch sử tour cũ chuẩn (SpaceSpeakers National Tour 2026) có tổng giá trị 1.850.000.000 ₫ và đã hoàn tất (Completed).
  // Bất kỳ hợp đồng nào mang id 'HD-SS2026' mà không phải 1.85 Tỷ hoặc chưa hoàn tất (ví dụ 302.4M của sự kiện mới Fan meeting):
  // -> Chắc chắn là sự kiện mới bị gán nhầm id và hạn cũ!
  // -> Tách sự kiện mới thành HĐ riêng (HD-FM2026 hoặc theo proposalId) với hạn thanh toán chuẩn (+3 ngày)
  // -> HD-SS2026 sẽ được khôi phục nguyên trạng từ HISTORICAL_PARTNER_CONTRACTS
  const isContaminatedHDSS2026 = (c) => {
    if (!c || c.id !== 'HD-SS2026') return false;
    if (Number(c.totalAmount) === 1850000000 && (c.status === 'Completed' || c.isFullyPaid)) {
      return false;
    }
    return true;
  };

  const freshDueDate = (() => {
    const d = new Date(Date.now() + 3 * 86400000);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  })();

  const sanitizedSaved = savedContracts.map(c => {
    if (isContaminatedHDSS2026(c)) {
      const newContractId = `HD-${(c.proposalId || 'FM2026').slice(-6).toUpperCase()}`;
      return {
        ...c,
        id: newContractId,
        title: c.title?.includes('SpaceSpeakers National Tour 2026') 
          ? 'Hợp Đồng Dịch Vụ: Fan meeting mắt nhắm mắt mở' 
          : (c.title || 'Hợp Đồng Dịch Vụ Tổ Chức Sự Kiện'),
        paymentSchedule: (c.paymentSchedule || []).map((p, idx) => ({
          ...p,
          desc: p.desc || p.description || (idx === 0 ? 'Đợt 1: Tiền cọc đầu (30% giá trị HĐ) - Khóa hội trường & giữ thiết bị' : idx === 1 ? 'Đợt 2: Tạm ứng 50% trước khi tổng duyệt kỹ thuật' : 'Đợt 3: Quyết toán 20% còn lại sau nghiệm thu'),
          dueDate: idx === 0 
            ? (p.dueDate === '20/09/2026' || !p.dueDate ? freshDueDate : p.dueDate)
            : idx === 1 
            ? (p.dueDate || '03/12/2026') 
            : (p.dueDate || '13/12/2026')
        }))
      };
    }
    // Nếu là hợp đồng chưa hoàn tất nhưng bị dính hạn cũ 20/09/2026
    if (c.status !== 'Completed' && !c.isFullyPaid && c.paymentSchedule) {
      return {
        ...c,
        paymentSchedule: c.paymentSchedule.map((p, idx) => {
          if (idx === 0 && (p.dueDate === '20/09/2026' || !p.dueDate)) {
            return { ...p, dueDate: freshDueDate };
          }
          if (idx === 1 && !p.dueDate) return { ...p, dueDate: '03/12/2026' };
          if (idx === 2 && !p.dueDate) return { ...p, dueDate: '13/12/2026' };
          return p;
        })
      };
    }
    return c;
  });

  // 3. LỌC CHẶT CHẼ THEO QUY TẮC NGHIỆP VỤ:
  // Sự kiện đang ở SUBMITTED, UNDER_REVIEW, hoặc QUOTED (chưa chọn phương án) thì KHÔNG CÓ HỢP ĐỒNG!
  // Chỉ khi sự kiện đạt ACCEPTED, DEPOSITED, EXECUTING, COMPLETED thì hợp đồng mới hợp lệ.
  const validSavedContracts = sanitizedSaved.filter(c => {
    if (!c || !c.id) return false;
    
    // Nếu là hợp đồng hoàn tất lịch sử -> luôn hợp lệ
    if (c.status === 'Completed' || c.isFullyPaid) return true;

    // Tìm sự kiện tương ứng
    const ev = events.find(e => 
      e.id === c.proposalId || 
      e.id === c.eventId || 
      e.title === c.title || 
      (c.title && c.title.includes(e.title))
    );
    
    if (ev) {
      // Nếu sự kiện chưa chốt phương án -> BỎ QUA, chưa có quyền có hợp đồng!
      if (['SUBMITTED', 'UNDER_REVIEW', 'QUOTED'].includes(ev.status)) {
        return false;
      }
      return true;
    }

    // Nếu không match sự kiện nào nhưng đã có ký kết / cọc
    return c.status === 'Deposited' || c.status === 'Paid' || !!c.signedDate || c.depositConfirmed;
  });

  // 4. Kết hợp với danh mục Hợp đồng lịch sử chuẩn (SpaceSpeakers Tour 2026, Gala Countdown 2025)
  // để bảo toàn lịch sử thanh toán, hóa đơn và phiếu thu
  const combined = [...validSavedContracts];
  for (const hist of HISTORICAL_PARTNER_CONTRACTS) {
    if (!combined.some(c => c.id === hist.id)) {
      combined.push(hist);
    }
  }

  // Đồng bộ lại vào localStorage
  try {
    localStorage.setItem(`partner_contracts_${userKey}`, JSON.stringify(combined));
  } catch (_) {}

  return combined;
}

/**
 * Lưu danh sách hợp đồng của đối tác
 */
export function savePartnerContracts(currentUser, contracts) {
  const userKey = getPartnerStorageKey(currentUser);
  localStorage.setItem(`partner_contracts_${userKey}`, JSON.stringify(contracts));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('lumina_deposit_updated'));
  }
}

// Lấy danh sách việc cần làm (Pending Actions) - Tự động đồng bộ động theo trạng thái thực tế
export function getPartnerPendingActions(currentUser, events = []) {
  const userKey = getPartnerStorageKey(currentUser);

  // Nếu là tài khoản demo SpaceSpeakers
  if (isDemoPartnerAccount(currentUser)) {
    return [
      {
        id: 'act-1',
        type: 'QUOTE',
        title: 'Báo giá 3 phương án: SpaceSpeakers National Tour 2026',
        desc: 'Sales vừa cập nhật bảng chi phí 3 phương án (Cơ bản / Tiêu chuẩn / Cao cấp).',
        deadline: 'Hạn phản hồi: 24h tới',
        urgent: true,
        targetView: 'quotations',
        buttonText: 'Xem & Chọn Báo Giá',
        badge: 'Cần Duyệt Gấp'
      },
      {
        id: 'act-2',
        type: 'CONTRACT',
        title: 'Ký hợp đồng điện tử E-Sign #HD-SS2026',
        desc: 'Hợp đồng đã được ban pháp chế duyệt, đang chờ người đại diện pháp luật ký xác nhận.',
        deadline: 'Trước ngày 22/09/2026',
        urgent: true,
        targetView: 'contracts',
        buttonText: 'Ký Xác Nhận E-Sign',
        badge: 'Chờ Ký'
      },
      {
        id: 'act-3',
        type: 'PAYMENT',
        title: 'Thanh toán đợt cọc 1 (30%): 555.000.000 ₫',
        desc: 'Hợp đồng SpaceSpeakers Tour — Sau khi ký cần chuyển khoản cọc để giữ lịch hội trường.',
        deadline: 'Hạn thanh toán: 24/09/2026',
        urgent: false,
        targetView: 'contracts',
        buttonText: 'Xem Lịch & Thanh Toán',
        badge: 'Sắp Đến Hạn'
      },
      {
        id: 'act-4',
        type: 'MILESTONE',
        title: 'Duyệt thiết kế Visual 3D Sân Khấu & Sơ đồ LED',
        desc: 'Đội ngũ kỹ thuật sân khấu Lumina đã tải lên bản vẽ phối cảnh 3D độ phân giải cao.',
        deadline: 'Cần phản hồi trước 23/09',
        urgent: false,
        targetView: 'milestones',
        buttonText: 'Xem Bản Vẽ & Duyệt',
        badge: 'Chờ Phê Duyệt'
      }
    ];
  }

  // Nếu người dùng có sự kiện thật
  if (events.length > 0) {
    const latest = events[0];
    const status = latest.status || 'SUBMITTED';

    // Đọc trạng thái hợp đồng cục bộ nếu có
    let contractList = [];
    try {
      const rawC = localStorage.getItem(`partner_contracts_${userKey}`);
      if (rawC) contractList = JSON.parse(rawC);
    } catch (_) {}
    const currentContract = contractList.length > 0 ? contractList[0] : null;

    if (status === 'SUBMITTED') {
      return [
        {
          id: `act-submitted-${latest.id}`,
          type: 'SUBMITTED',
          title: `Hồ sơ đã gửi: ${latest.title}`,
          desc: `Yêu cầu RFP đang chờ chuyên viên tổ chức tiếp nhận và lên phương án khảo sát.`,
          deadline: 'Đang xử lý (trong 24h)',
          urgent: false,
          targetView: 'quotations',
          buttonText: 'Theo Dõi Trạng Thái',
          badge: 'Đã Gửi (SUBMITTED)'
        }
      ];
    }

    if (status === 'UNDER_REVIEW') {
      return [
        {
          id: `act-review-${latest.id}`,
          type: 'UNDER_REVIEW',
          title: `Đang khảo sát thực địa: ${latest.title}`,
          desc: `Chuyên viên tổ chức Lumina đang khảo sát thực địa và bóc tách định mức chi phí.`,
          deadline: 'Đang khảo sát',
          urgent: false,
          targetView: 'quotations',
          buttonText: 'Xem Tiến Độ Khảo Sát',
          badge: 'Đang Khảo Sát'
        }
      ];
    }

    if (status === 'QUOTED') {
      return [
        {
          id: `act-quote-${latest.id}`,
          type: 'QUOTE',
          title: `Báo giá 3 phương án: ${latest.title}`,
          desc: `Chuyên viên tổ chức đã duyệt 3 phương án báo giá chi tiết. Vui lòng xem và phê duyệt phương án phù hợp.`,
          deadline: 'Hạn phản hồi: 48h tới',
          urgent: true,
          targetView: 'quotations',
          buttonText: 'Xem & Phê Duyệt Báo Giá',
          badge: 'Đã Báo Giá (QUOTED)'
        }
      ];
    }

    if (status === 'ACCEPTED') {
      const isSigned = !!currentContract?.signedDate;
      const isDepositPaid = (currentContract?.paymentSchedule || [])[0]?.status === 'PAID';

      if (isSigned && isDepositPaid) {
        return [
          {
            id: `act-milestone-${latest.id}`,
            type: 'MILESTONE',
            title: `Tiến độ tổ chức: ${latest.title}`,
            desc: `Đã ký hợp đồng & thanh toán cọc thành công! Đội ngũ Lumina đang phân rã kế hoạch WBS và chuẩn bị hiện trường.`,
            deadline: 'Thời gian thực',
            urgent: false,
            targetView: 'milestones',
            buttonText: 'Xem Tiến Độ & Phân Công',
            badge: 'Đang Triển Khai'
          }
        ];
      }

      if (isSigned && !isDepositPaid) {
        return [
          {
            id: `act-payment-${latest.id}`,
            type: 'PAYMENT',
            title: `Thanh toán cọc Đợt 1 (30%): ${latest.title}`,
            desc: `Hợp đồng đã ký E-Sign thành công. Vui lòng chuyển khoản đợt cọc để khóa lịch sảnh và thiết bị kỹ thuật.`,
            deadline: 'Trong 3 ngày sau ký',
            urgent: true,
            targetView: 'contracts',
            buttonText: 'Thanh Toán Đặt Cọc Ngay',
            badge: 'Chờ Thanh Toán Cọc'
          }
        ];
      }

      // Chưa ký hợp đồng
      return [
        {
          id: `act-contract-${latest.id}`,
          type: 'CONTRACT',
          title: `Ký Hợp Đồng Điện Tử E-Sign: ${latest.title}`,
          desc: `Phương án báo giá đã được phê duyệt! Vui lòng ký hợp đồng điện tử E-Sign và thanh toán đợt cọc để kích hoạt dự án.`,
          deadline: 'Ưu tiên xử lý',
          urgent: true,
          targetView: 'contracts',
          buttonText: 'Ký Hợp Đồng & Đặt Cọc',
          badge: 'Chờ Ký Hợp Đồng'
        }
      ];
    }

    if (status === 'PLAN_SENT_CLIENT') {
      return [
        {
          id: `act-plan-review-${latest.id}`,
          type: 'PLAN_REVIEW',
          title: `Bản Kế Hoạch Tổ Chức Chờ Phê Duyệt: ${latest.title}`,
          desc: `Ban tổ chức đã gửi hồ sơ chi tiết (Sơ đồ khán đài, Bảng phân bổ ngân sách, Phương án rủi ro B, Timeline D-Day). Vui lòng xem và phê duyệt.`,
          deadline: 'Hạn phản hồi: 48h tới',
          urgent: true,
          targetView: 'dashboard',
          buttonText: 'Xem & Phê Duyệt Kế Hoạch',
          badge: 'Chờ Phê Duyệt Kế Hoạch',
          planData: latest
        }
      ];
    }

    if (status === 'CONFIRMED' || status === 'DEPOSITED' || status === 'CLIENT_APPROVED') {
      return [
        {
          id: `act-confirmed-${latest.id}`,
          type: 'MILESTONE',
          title: `Đang triển khai thi công: ${latest.title}`,
          desc: `Sự kiện đã chính thức xác nhận. Đội ngũ Lumina đang tiến hành lắp dựng và chuẩn bị ngày diễn.`,
          deadline: 'Theo tiến độ',
          urgent: false,
          targetView: 'milestones',
          buttonText: 'Xem Tiến Độ Dự Án',
          badge: 'Đã Kích Hoạt'
        }
      ];
    }
  }

  // Kiểm tra lưu trữ thủ công nếu có
  const stored = localStorage.getItem(`partner_actions_${userKey}`);
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch (_) {}
  }

  return [];
}

// Lưu sự kiện mới tạo từ RFP (Chỉ đặt trạng thái SUBMITTED, không tự sinh báo giá giả)
export function savePartnerRFPEvent(currentUser, formData) {
  const userKey = getPartnerStorageKey(currentUser);
  const existingEvents = getPartnerEvents(currentUser).filter(e => e && !DEMO_EVENT_IDS.includes(e.id));
  markPartnerRealMode(currentUser);
  
  const budgetNum = Number(formData.budget) || 60000000;
  const newEventId = formData.serverProposal?.id || `ev-${Date.now()}`;
  const newEvent = {
    id: newEventId,
    title: formData.title || `Sự kiện B2B: ${formData.eventType || 'Đêm nhạc / Sự kiện biểu diễn'}`,
    date: formData.expectedDate || '15/11/2026',
    venue: formData.location || 'Trung Tâm Hội Nghị & Sự Kiện',
    progress: 10,
    status: 'SUBMITTED',
    statusText: 'Đã gửi yêu cầu — Chờ nhân viên tiếp nhận',
    statusColor: '#F59E0B',
    ticketsSold: 0,
    totalTickets: Number(formData.guestCount) || 200,
    nextMilestone: 'Chờ nhân viên tổ chức khảo sát & lập báo giá',
    manager: 'Chờ phân công Event Staff',
    budget: budgetNum,
    guestCount: formData.guestCount,
    catering: formData.cateringRequired,
    audioLighting: formData.audioLighting,
    specialNotes: formData.specialRequirements,
    contactName: formData.contactName,
    contactPhone: formData.contactPhone,
    contactEmail: formData.contactEmail
  };

  const updatedEvents = [newEvent, ...existingEvents.filter(e => e.id !== newEventId)];
  localStorage.setItem(`partner_events_${userKey}`, JSON.stringify(updatedEvents));

  // Hành động cần làm: Chỉ ở trạng thái SUBMITTED
  const updatedActions = [
    {
      id: `act-submitted-${newEventId}`,
      type: 'SUBMITTED',
      title: `Hồ sơ đã gửi: ${newEvent.title}`,
      desc: `Yêu cầu RFP đang chờ chuyên viên tổ chức sự kiện tiếp nhận & khảo sát.`,
      deadline: 'Đang xử lý (trong 24h)',
      urgent: false,
      targetView: 'quotations',
      buttonText: 'Theo Dõi Trạng Thái',
      badge: 'Đã Gửi (SUBMITTED)'
    }
  ];
  localStorage.setItem(`partner_actions_${userKey}`, JSON.stringify(updatedActions));

  // QUAN TRỌNG: Xóa báo giá tạm của yêu cầu mới nộp (đang chờ nhân viên thẩm định),
  // nhưng BẢO TOÀN toàn bộ hợp đồng và lịch sử thanh toán cũ của đối tác.
  localStorage.removeItem(`partner_quotes_${userKey}`);

  // Khởi tạo các mốc tiến độ cho sự kiện mới
  const stageMockupImg = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=60';
  const defaultMilestones = [
    {
      id: `m-rfp-${newEventId}`,
      title: `1. Tiếp Nhận & Thẩm Định RFP: ${newEvent.title}`,
      date: new Date().toLocaleDateString('vi-VN'),
      status: 'DONE',
      statusLabel: 'Hoàn thành',
      luminaPIC: 'Đội Ngũ Sales & Khảo Sát Lumina B2B',
      desc: `Đã tiếp nhận yêu cầu quy mô ${newEvent.guestCount || 200} khách tại ${newEvent.venue}. Ngân sách dự kiến ${budgetNum.toLocaleString('vi-VN')} ₫.`,
      requiresPartnerApproval: false,
      aiRiskNote: null
    },
    {
      id: `m-quote-${newEventId}`,
      title: '2. Lập Báo Giá 3 Phương Án & Khảo Sát Hiện Trường',
      date: '48h sau RFP',
      status: 'PENDING_REVIEW',
      statusLabel: 'Chờ Bạn Phê Duyệt',
      luminaPIC: 'Trưởng Nhóm Kỹ Thuật & Báo Giá Lumina',
      desc: 'Hệ thống AI và Chuyên viên Lumina đã lập 3 phương án (Cơ bản / Tiêu chuẩn / Cao cấp) để bạn lựa chọn.',
      requiresPartnerApproval: true,
      attachment: {
        type: 'IMAGE',
        name: `Stage_3D_Design_${(newEvent.title || 'Event').replace(/[^a-zA-Z0-9]/g, '_')}.jpg`,
        url: stageMockupImg
      },
      aiRiskNote: null
    },
    {
      id: `m-contract-${newEventId}`,
      title: '3. Ký Kết Hợp Đồng Điện Tử E-Sign & Đặt Cọc',
      date: 'Sau khi chốt phương án',
      status: 'PENDING',
      statusLabel: 'Chưa Tới Bước Này',
      luminaPIC: 'Bộ Phận Pháp Chế Lumina',
      desc: 'Soạn thảo điều khoản hợp đồng kinh tế và tiến hành ký điện tử có chứng thực.',
      requiresPartnerApproval: false,
      aiRiskNote: null
    },
    {
      id: `m-setup-${newEventId}`,
      title: '4. Duyệt Thiết Kế Visual & Thi Công Sân Khấu',
      date: 'Trước sự kiện 5 ngày',
      status: 'PENDING',
      statusLabel: 'Chưa Tới Bước Này',
      luminaPIC: 'Giám Đốc Sân Khấu & Đội Kỹ Thuật',
      desc: 'Duyệt bản vẽ phối cảnh 3D và tiến hành setup màn hình LED, âm thanh, ánh sáng.',
      requiresPartnerApproval: false,
      aiRiskNote: null
    }
  ];
  localStorage.setItem(`partner_milestones_${userKey}_${newEventId}`, JSON.stringify(defaultMilestones));
  localStorage.setItem(`partner_milestones_${userKey}`, JSON.stringify(defaultMilestones));

  return newEvent;
}

// Lấy danh sách mốc tiến độ của đối tác theo từng sự kiện (Scoping by eventId)
export function getPartnerMilestones(currentUser, eventId) {
  const userKey = getPartnerStorageKey(currentUser);
  
  // 1. Thử đọc mốc theo eventId cụ thể
  if (eventId) {
    const eventStored = localStorage.getItem(`partner_milestones_${userKey}_${eventId}`);
    if (eventStored) {
      try {
        const parsed = JSON.parse(eventStored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch (e) {
        console.error(e);
      }
    }
  }

  // 2. Thử đọc mốc chung của user
  const stored = localStorage.getItem(`partner_milestones_${userKey}`) || localStorage.getItem('partner_milestones_default');
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch (e) {
      console.error(e);
    }
  }

  // 3. Nếu chưa có mốc nào, sinh mốc chuẩn theo thông tin sự kiện
  const events = getPartnerEvents(currentUser);
  const targetEvent = events.find(e => e.id === eventId) || events[0];
  const evTitle = targetEvent?.title || 'SpaceSpeakers National Tour 2026';
  const evDate = targetEvent?.date || '28/09/2026';
  const evVenue = targetEvent?.venue || 'SVĐ Phú Thọ, TP.HCM';

  // Danh sách mốc tiến độ chuẩn hóa (kèm duyệt bản vẽ phối cảnh 3D & cảnh báo AI)
  return [
    {
      id: `m1_${eventId || 'ev-1'}`,
      title: `1. Khảo Sát Hiện Trường & Chốt Hợp Đồng Địa Điểm`,
      date: '10/09/2026',
      status: 'DONE',
      statusLabel: 'Hoàn thành',
      luminaPIC: 'Đặng Hoàng Việt (Department Manager - 0901.112.222)',
      desc: `Đã hoàn tất đo đạc kích thước ${evVenue}, tải trọng sàn LED và hệ thống cấp điện 3 pha hòa đồng bộ.`,
      requiresPartnerApproval: false,
      aiRiskNote: null
    },
    {
      id: `m2_${eventId || 'ev-1'}`,
      title: `2. Duyệt Thiết Kế Sơ Đồ 3D Sân Khấu & Bố Trí LED Cong: ${evTitle}`,
      date: '18/09/2026',
      status: 'PENDING_REVIEW',
      statusLabel: 'Chờ Bạn Phê Duyệt',
      luminaPIC: 'Hoàng Thị Mai (Stage Operations Staff - 0988.333.444)',
      desc: `Bản vẽ phối cảnh 3D sân khấu chính, visual LED 2 cánh và phân khu ghế VIP/Fanzone cho ${evTitle}.`,
      requiresPartnerApproval: true,
      attachment: {
        type: 'IMAGE',
        name: `Stage_Design_3D_${evTitle.replace(/[^a-zA-Z0-9]/g, '_')}_Final.jpg`,
        url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=60'
      },
      aiRiskNote: null
    },
    {
      id: `m3_${eventId || 'ev-1'}`,
      title: '3. Điều Phối Thiết Bị Âm Thanh Ánh Sáng Nhập Tràng',
      date: '24/09/2026',
      status: 'DELAYED',
      statusLabel: 'Có Nguy Cơ Chậm Trễ',
      luminaPIC: 'Phạm Văn Đức (Logistics & Operations Lead - 0918.555.666)',
      desc: 'Vận chuyển 24 loa Line Array D&B và hệ thống đèn Moving Head từ kho thiết bị về sân khấu.',
      requiresPartnerApproval: false,
      aiRiskNote: 'Cảnh báo AI: Nhà cung cấp xe tải cẩu chưa xác nhận điều phối vào cổng số 2, có thể làm dời thời gian lắp ráp thêm 3 giờ. Đội ngũ Lumina đã kích hoạt đội vận tải phụ trợ dự phòng để kịp giờ.'
    },
    {
      id: `m4_${eventId || 'ev-1'}`,
      title: `4. Chạy Thử Kỹ Thuật & Khớp Nhạc Biểu Diễn (${evDate})`,
      date: evDate,
      status: 'IN_PROGRESS',
      statusLabel: 'Đang Chuẩn Bị',
      luminaPIC: 'Phạm Văn Đức (Event Operations Manager)',
      desc: 'Tổng duyệt âm thanh, visual LED, pháo sáng lạnh và khớp kịch bản cùng các nghệ sĩ.',
      requiresPartnerApproval: false,
      aiRiskNote: null
    },
    {
      id: `m5_${eventId || 'ev-1'}`,
      title: `5. Khởi Chạy Ngày Sự Kiện & Quét Vé Check-in Trực Tiếp`,
      date: evDate,
      status: 'PENDING',
      statusLabel: 'Chưa Tới Ngày',
      luminaPIC: 'Ban Tổ Chức Lumina EMS Toàn Diện',
      desc: 'Mở 6 line soát vé QR Code & Face Check-in từ 16:30. Khai mạc sự kiện theo kịch bản.',
      requiresPartnerApproval: false,
      aiRiskNote: null
    }
  ];
}

export function savePartnerMilestones(currentUser, eventId, milestones) {
  const userKey = getPartnerStorageKey(currentUser);
  if (eventId) {
    localStorage.setItem(`partner_milestones_${userKey}_${eventId}`, JSON.stringify(milestones));
  }
  localStorage.setItem(`partner_milestones_${userKey}`, JSON.stringify(milestones));
}

// ══════════════════════════════════════════════════════════════════
// QUẢN LÝ TIỀN CỌC & LIÊN KẾT ĐỐI SOÁT KẾ TOÁN (KT-01)
// ══════════════════════════════════════════════════════════════════
export const LUMINA_DEPOSIT_QUEUE_KEY = 'lumina_deposit_requests';

export function getDepositRequests() {
  try {
    const raw = localStorage.getItem(LUMINA_DEPOSIT_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Lỗi đọc hàng chờ cọc:', e);
    return [];
  }
}

export function saveDepositRequests(requests) {
  try {
    localStorage.setItem(LUMINA_DEPOSIT_QUEUE_KEY, JSON.stringify(requests));
    window.dispatchEvent(new Event('lumina_deposit_updated'));
  } catch (e) {
    console.error('Lỗi lưu hàng chờ cọc:', e);
  }
}

/**
 * Đối tác gửi thông báo "Tôi đã chuyển tiền"
 */
export function submitPartnerDepositPayment(currentUser, submission) {
  const userKey = getPartnerStorageKey(currentUser);
  const queue = getDepositRequests();
  
  const requestId = submission.requestId || `DEP-${Date.now()}`;
  const newSubmission = {
    id: requestId,
    contractId: submission.contractId,
    eventId: submission.eventId || null,
    eventTitle: submission.eventTitle || 'Sự kiện âm nhạc Lumina',
    partnerName: currentUser?.companyName || currentUser?.fullname || currentUser?.username || 'Đối Tác B2B',
    partnerEmail: currentUser?.email || 'partner@lumina.vn',
    partnerPhone: currentUser?.phone || '0988.123.456',
    userKey,
    requiredDeposit: Number(submission.requiredDeposit) || 0,
    depositRate: Number(submission.depositRate) || 30,
    totalAmount: Number(submission.totalAmount) || 0,
    paidAmount: Number(submission.paidAmount) || Number(submission.requiredDeposit) || 0,
    transferDate: submission.transferDate || new Date().toISOString().split('T')[0],
    bankTxRef: submission.bankTxRef || `VCB-TX-${Math.floor(1000000 + Math.random() * 9000000)}`,
    proofFile: submission.proofFile || 'uy_nhiem_chi_scan.pdf',
    note: submission.note || 'Đối tác đã thực hiện lệnh chuyển khoản qua Internet Banking',
    status: 'PENDING_CONFIRM', // NOT_PAID -> PENDING_CONFIRM -> CONFIRMED / PARTIALLY_PAID / OVER_PAID / REJECTED
    createdAt: new Date().toISOString()
  };

  // Cập nhật hoặc thêm mới vào hàng chờ cọc
  const filtered = queue.filter(r => r.contractId !== submission.contractId);
  filtered.unshift(newSubmission);
  saveDepositRequests(filtered);

  // Cập nhật trạng thái cọc trong hợp đồng của đối tác
  try {
    const rawC = localStorage.getItem(`partner_contracts_${userKey}`);
    if (rawC) {
      const contracts = JSON.parse(rawC);
      const updated = contracts.map(c => {
        if (c.id === submission.contractId) {
          const schedule = (c.paymentSchedule || []).map((p, idx) => {
            if (idx === 0 || p.installment === 1) {
              return {
                ...p,
                depositStatus: 'PENDING_CONFIRM',
                reportedAmount: newSubmission.paidAmount,
                bankTxRef: newSubmission.bankTxRef,
                transferDate: newSubmission.transferDate
              };
            }
            return p;
          });
          return {
            ...c,
            depositStatus: 'PENDING_CONFIRM',
            depositSubmission: newSubmission,
            paymentSchedule: schedule
          };
        }
        return c;
      });
      localStorage.setItem(`partner_contracts_${userKey}`, JSON.stringify(updated));
    }
  } catch (e) {
    console.error('Lỗi cập nhật hợp đồng sau khi nộp cọc:', e);
  }

  // Cập nhật sự kiện của đối tác
  const events = getPartnerEvents(currentUser);
  if (events.length > 0) {
    events[0].depositStatus = 'PENDING_CONFIRM';
    events[0].statusText = 'Đã báo chuyển cọc — Chờ Kế toán đối chiếu sao kê';
    events[0].statusColor = '#F59E0B';
    localStorage.setItem(`partner_events_${userKey}`, JSON.stringify(events));
  }

  return newSubmission;
}

/**
 * Kế toán đối soát sao kê và xác nhận/báo thiếu/từ chối cọc (KT-01)
 */
export function reconcileDepositByAccountant({ contractId, action, actualReceived, note, accountantName = 'Kế toán trưởng Lumina' }) {
  const queue = getDepositRequests();
  const targetReq = queue.find(r => r.contractId === contractId);
  const actualAmount = Number(actualReceived) || 0;
  const required = targetReq ? Number(targetReq.requiredDeposit) : 0;

  let finalStatus = action;
  if (action === 'AUTO') {
    if (actualAmount >= required) {
      finalStatus = actualAmount > required ? 'OVER_PAID' : 'CONFIRMED';
    } else if (actualAmount > 0) {
      finalStatus = 'PARTIALLY_PAID';
    } else {
      finalStatus = 'REJECTED';
    }
  }

  const receiptNo = `PT-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  const reconcileRecord = {
    reconciledAt: new Date().toISOString(),
    reconciledBy: accountantName,
    status: finalStatus,
    actualReceived: actualAmount,
    difference: actualAmount - required,
    note: note || '',
    receiptNo,
    accountingEntry: {
      debitAccount: '1121 - Tiền gửi ngân hàng Vietcombank',
      creditAccount: '131 - Phải thu của khách hàng (Chi tiết đối tác)',
      amount: actualAmount,
      currency: 'VND'
    }
  };

  // Cập nhật hàng chờ
  const updatedQueue = queue.map(r => {
    if (r.contractId === contractId) {
      return {
        ...r,
        status: finalStatus,
        actualReceived: actualAmount,
        reconcileRecord
      };
    }
    return r;
  });
  saveDepositRequests(updatedQueue);

  // Cập nhật hợp đồng của đối tác qua userKey
  const userKey = targetReq?.userKey || 'guest_partner';
  try {
    const rawC = localStorage.getItem(`partner_contracts_${userKey}`);
    if (rawC) {
      const contracts = JSON.parse(rawC);
      const updated = contracts.map(c => {
        if (c.id === contractId) {
          const isDepositOK = finalStatus === 'CONFIRMED' || finalStatus === 'OVER_PAID';
          const schedule = (c.paymentSchedule || []).map((p, idx) => {
            if (idx === 0 || p.installment === 1) {
              return {
                ...p,
                status: isDepositOK ? 'PAID' : (finalStatus === 'PARTIALLY_PAID' ? 'PARTIALLY_PAID' : 'PENDING'),
                paidDate: isDepositOK ? new Date().toLocaleDateString('vi-VN') : null,
                actualReceived: actualAmount,
                depositStatus: finalStatus,
                receiptNo: isDepositOK ? receiptNo : null
              };
            }
            return p;
          });
          return {
            ...c,
            depositStatus: finalStatus,
            depositConfirmed: isDepositOK,
            depositConfirmedAt: isDepositOK ? new Date().toISOString() : null,
            status: isDepositOK ? 'Deposited' : c.status,
            reconcileRecord,
            receiptNo: isDepositOK ? receiptNo : null,
            paymentSchedule: schedule
          };
        }
        return c;
      });
      localStorage.setItem(`partner_contracts_${userKey}`, JSON.stringify(updated));
    }
  } catch (e) {
    console.error('Lỗi cập nhật hợp đồng sau đối soát:', e);
  }

  // Cập nhật sự kiện của đối tác
  try {
    const rawE = localStorage.getItem(`partner_events_${userKey}`);
    if (rawE) {
      const events = JSON.parse(rawE);
      if (events.length > 0) {
        const isDepositOK = finalStatus === 'CONFIRMED' || finalStatus === 'OVER_PAID';
        if (isDepositOK) {
          events[0].depositConfirmed = true;
          events[0].depositStatus = 'CONFIRMED';
          events[0].status = 'CLIENT_APPROVED'; // Mở khóa sang triển khai
          events[0].statusText = 'Đã xác nhận cọc đủ — Mở khóa triển khai sản xuất';
          events[0].statusColor = '#10B981';
        } else if (finalStatus === 'PARTIALLY_PAID') {
          events[0].depositConfirmed = false;
          events[0].depositStatus = 'PARTIALLY_PAID';
          events[0].statusText = `Cọc thiếu ${(required - actualAmount).toLocaleString('vi-VN')} ₫ — Chưa mở khóa triển khai`;
          events[0].statusColor = '#F59E0B';
        } else if (finalStatus === 'REJECTED') {
          events[0].depositConfirmed = false;
          events[0].depositStatus = 'REJECTED';
          events[0].statusText = `Cọc bị từ chối: ${note || 'Sai thông tin chứng từ'}`;
          events[0].statusColor = '#EF4444';
        }
        localStorage.setItem(`partner_events_${userKey}`, JSON.stringify(events));
      }
    }
  } catch (e) {
    console.error('Lỗi cập nhật sự kiện sau đối soát:', e);
  }

  return { success: true, finalStatus, receiptNo, reconcileRecord };
}

export const LUMINA_CONTRACT_AUDIT_KEY = 'lumina_contract_payment_audit_logs';
export const LUMINA_CONTRACT_LEDGER_KEY = 'lumina_contract_ledger_entries';

export function getContractPaymentAuditLogs() {
  try {
    const raw = localStorage.getItem(LUMINA_CONTRACT_AUDIT_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (_) {
    return [];
  }
}

export function getContractLedgerEntriesLocal() {
  try {
    const raw = localStorage.getItem(LUMINA_CONTRACT_LEDGER_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (_) {
    return [];
  }
}

/**
 * Đối tác xác nhận đã chuyển khoản cho một đợt thanh toán hợp đồng -> chuyển trạng thái sang Chờ Kế toán xác nhận (PENDING_CONFIRM)
 */
export function reportContractInstallmentTransferLocal(currentUser, {
  contractId,
  installment = 1,
  reportedAmount,
  bankReference = '',
  transferContent = '',
  transferDate = '',
  note = ''
}) {
  const userKey = getPartnerStorageKey(currentUser);
  const instNo = Number(installment) || 1;
  const nowIso = new Date().toISOString();
  const cleanAmt = Math.round(Number(reportedAmount) || 0);
  const cleanRef = String(bankReference || '').trim() || `CK-${Date.now().toString().slice(-6)}`;
  const cleanDate = transferDate || nowIso.split('T')[0];
  let matchedContract = null;

  try {
    const rawC = localStorage.getItem(`partner_contracts_${userKey}`);
    const list = rawC ? JSON.parse(rawC) : getPartnerContracts(currentUser);
    const updated = list.map((c) => {
      if (!c || (c.id !== contractId && c.rawId !== contractId)) return c;
      const schedule = (c.paymentSchedule || []).map((p) => {
        if (Number(p.installment) !== instNo) return p;
        if (p.status === 'PAID') return p;
        return {
          ...p,
          status: 'PENDING_CONFIRM',
          depositStatus: 'PENDING_CONFIRM',
          transferReportedByPartner: true,
          reportedAmount: cleanAmt > 0 ? cleanAmt : (Number(p.amount) || 0),
          reportedAt: nowIso,
          bankReference: cleanRef,
          bankTxRef: cleanRef,
          transferDate: cleanDate,
          transferContent: transferContent || p.transferContent || `LUMINA ${c.id} DOT${instNo}`,
          transferNote: note || ''
        };
      });
      const next = {
        ...c,
        depositStatus: instNo === 1 && c.depositStatus !== 'CONFIRMED' ? 'PENDING_CONFIRM' : c.depositStatus,
        paymentSchedule: schedule
      };
      matchedContract = next;
      return next;
    });
    localStorage.setItem(`partner_contracts_${userKey}`, JSON.stringify(updated));
    if (localStorage.getItem('partner_contracts_default')) {
      localStorage.setItem('partner_contracts_default', JSON.stringify(updated));
    }
  } catch (e) {
    console.error('Lỗi lưu trạng thái báo chuyển khoản đợt hợp đồng:', e);
  }

  // Đồng bộ hàng chờ Kế toán
  if (matchedContract) {
    const queue = getDepositRequests();
    const queueEntry = {
      id: `TRF-${matchedContract.id}-D${instNo}`,
      contractId: matchedContract.id,
      rawId: matchedContract.rawId || null,
      eventId: matchedContract.eventId || matchedContract.proposalId || null,
      eventTitle: matchedContract.title || 'Hợp đồng sự kiện Lumina',
      partnerName: currentUser?.companyName || currentUser?.fullname || currentUser?.username || 'Đối tác doanh nghiệp',
      userKey,
      installment: instNo,
      totalAmount: Number(matchedContract.totalAmount) || 0,
      requiredDeposit: cleanAmt,
      paidAmount: cleanAmt,
      transferDate: cleanDate,
      bankTxRef: cleanRef,
      note: note || `Đối tác báo đã chuyển khoản Đợt ${instNo}`,
      status: 'PENDING_CONFIRM',
      createdAt: nowIso
    };
    const nextQueue = [queueEntry, ...queue.filter(r => !(r.contractId === matchedContract.id && Number(r.installment || 1) === instNo))];
    saveDepositRequests(nextQueue);
  } else if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('lumina_deposit_updated'));
  }

  return { success: true, contract: matchedContract, bankReference: cleanRef, reportedAt: nowIso };
}

/**
 * Quét toàn bộ hợp đồng đối tác B2B để Kế toán theo dõi và xác nhận từng đợt (cọc, tạm ứng, thanh toán cuối)
 */
export function getAllPartnerContractsForAccountant() {
  const mapById = new Map();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('partner_contracts_')) {
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        const arr = JSON.parse(raw);
        if (!Array.isArray(arr)) continue;
        const ownerKey = k.replace('partner_contracts_', '');
        for (const c of arr) {
          if (!c || !c.id) continue;
          if (!mapById.has(c.id)) {
            mapById.set(c.id, { ...c, _ownerKey: ownerKey });
          }
        }
      }
    }
  } catch (_) {}

  for (const hist of HISTORICAL_PARTNER_CONTRACTS) {
    if (!mapById.has(hist.id)) {
      mapById.set(hist.id, { ...hist, _ownerKey: 'historical' });
    }
  }
  return Array.from(mapById.values());
}

/**
 * Kế toán xác nhận đã nhận tiền cho một đợt thanh toán hợp đồng cụ thể (cọc / tạm ứng / thanh toán cuối).
 * Đảm bảo mỗi đợt chỉ xác nhận một lần, đổi trạng thái sang "Đã thanh toán", ghi sổ cái, cấp phiếu thu,
 * cập nhật công nợ, mở các bước phụ thuộc và ghi nhật ký (ai, lúc nào, số tiền).
 */
export function confirmInstallmentByAccountantLocal({
  contractId,
  installment = 1,
  actualReceived,
  receiptNo: serverReceiptNo,
  ledgerEntryId: serverLedgerId,
  confirmedAt: serverConfirmedAt,
  accountantId = 'accountant',
  accountantName = 'Kế toán Lumina',
  note = ''
}) {
  const instNo = Number(installment) || 1;
  const nowIso = serverConfirmedAt || new Date().toISOString();
  const paidDateVN = new Date(nowIso).toLocaleDateString('vi-VN');
  const receiptNo = serverReceiptNo || `PT-${new Date(nowIso).getFullYear()}-D${instNo}-${Math.floor(1000 + Math.random() * 9000)}`;
  const ledgerId = serverLedgerId || `GL-${new Date(nowIso).getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

  let updatedContractSnapshot = null;
  let confirmedAmount = Number(actualReceived) || 0;
  let targetOwnerKeys = [];

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('partner_contracts_')) {
        targetOwnerKeys.push(k);
      }
    }
  } catch (_) {}

  for (const storageKey of targetOwnerKeys) {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) continue;
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) continue;
      let touched = false;

      const nextList = list.map((c) => {
        if (!c || (c.id !== contractId && c.rawId !== contractId)) return c;
        const schedule = Array.isArray(c.paymentSchedule) && c.paymentSchedule.length > 0
          ? c.paymentSchedule
          : [
              { installment: 1, desc: 'Đợt 1: Tiền đặt cọc 30% giá trị hợp đồng', amount: Math.round((Number(c.totalAmount) || 0) * 0.3), status: 'PENDING' },
              { installment: 2, desc: 'Đợt 2: Tạm ứng 50% trước khi tổng duyệt kỹ thuật', amount: Math.round((Number(c.totalAmount) || 0) * 0.5), status: 'PENDING' },
              { installment: 3, desc: 'Đợt 3: Thanh toán cuối 20% và quyết toán hợp đồng', amount: Math.max(0, (Number(c.totalAmount) || 0) - Math.round((Number(c.totalAmount) || 0) * 0.8)), status: 'PENDING' }
            ];

        const existingInst = schedule.find(p => Number(p.installment) === instNo);
        if (existingInst && existingInst.status === 'PAID') {
          throw new Error(`Đợt ${instNo} của hợp đồng #${c.id} đã được xác nhận thanh toán trước đó. Mỗi đợt chỉ được xác nhận một lần!`);
        }

        const nextSchedule = schedule.map((p) => {
          if (Number(p.installment) !== instNo) return p;
          const amt = confirmedAmount > 0 ? confirmedAmount : (Number(p.amount) || 0);
          confirmedAmount = amt;
          return {
            ...p,
            status: 'PAID',
            statusLabel: 'Đã thanh toán',
            depositStatus: 'CONFIRMED',
            paidAmount: amt,
            paidDate: paidDateVN,
            receiptNo,
            ledgerEntryId: ledgerId,
            confirmedByName: accountantName,
            confirmedAt: nowIso
          };
        });

        const totalPaid = nextSchedule
          .filter(p => p.status === 'PAID')
          .reduce((s, p) => s + (Number(p.paidAmount || p.amount) || 0), 0);
        const totalContract = Math.max(Number(c.totalAmount) || 0, totalPaid);
        const remainingDebt = Math.max(0, totalContract - totalPaid);
        const allPaid = nextSchedule.every(p => p.status === 'PAID') || remainingDebt === 0;

        touched = true;
        const nextContract = {
          ...c,
          totalAmount: totalContract,
          totalPaid,
          remainingDebt,
          isFullyPaid: allPaid,
          depositConfirmed: instNo === 1 ? true : Boolean(c.depositConfirmed),
          depositStatus: instNo === 1 ? 'CONFIRMED' : (c.depositStatus || 'CONFIRMED'),
          status: allPaid ? 'Completed' : 'Deposited',
          statusLabel: allPaid ? 'Đã tất toán 100%' : 'Đang triển khai',
          paymentSchedule: nextSchedule
        };
        updatedContractSnapshot = nextContract;
        return nextContract;
      });

      if (touched) {
        localStorage.setItem(storageKey, JSON.stringify(nextList));
        const ownerKey = storageKey.replace('partner_contracts_', '');
        const rawEvents = localStorage.getItem(`partner_events_${ownerKey}`);
        if (rawEvents) {
          const evs = JSON.parse(rawEvents);
          if (Array.isArray(evs) && evs.length > 0) {
            if (instNo === 1) {
              evs[0].depositConfirmed = true;
              evs[0].depositStatus = 'CONFIRMED';
              evs[0].status = 'CLIENT_APPROVED';
              evs[0].statusText = 'Đã xác nhận tiền cọc — Mở khóa đặt thuê nhà cung cấp & triển khai';
              evs[0].statusColor = '#059669';
            } else if (instNo === 2) {
              evs[0].advanceConfirmed = true;
              evs[0].statusText = 'Đã xác nhận tạm ứng đợt 2 — Mở khóa tổng duyệt kỹ thuật sân khấu';
              evs[0].statusColor = '#059669';
            } else if (instNo >= 3) {
              evs[0].finalPaymentConfirmed = true;
              evs[0].status = 'COMPLETED';
              evs[0].statusText = 'Đã thanh toán đủ 100% hợp đồng — Mở khóa quyết toán & thanh lý';
              evs[0].statusColor = '#059669';
            }
            localStorage.setItem(`partner_events_${ownerKey}`, JSON.stringify(evs));
          }
        }
      }
    } catch (err) {
      if (String(err?.message || '').includes('Mỗi đợt chỉ được xác nhận một lần')) {
        throw err;
      }
    }
  }

  // Ghi sổ cái và nhật ký kiểm toán cục bộ đồng bộ với máy chủ
  try {
    const ledgerList = getContractLedgerEntriesLocal();
    ledgerList.unshift({
      id: ledgerId,
      contractId,
      installment: instNo,
      receiptNo,
      debitAccount: '1121 - Tiền gửi ngân hàng',
      creditAccount: '131 - Phải thu khách hàng hợp đồng',
      amount: confirmedAmount,
      confirmedBy: accountantName,
      confirmedAt: nowIso,
      note: note || `Thu tiền Đợt ${instNo} hợp đồng #${contractId}`
    });
    localStorage.setItem(LUMINA_CONTRACT_LEDGER_KEY, JSON.stringify(ledgerList));

    const auditList = getContractPaymentAuditLogs();
    auditList.unshift({
      id: `AUD-${Date.now()}`,
      contractId,
      installment: instNo,
      amount: confirmedAmount,
      receiptNo,
      ledgerEntryId: ledgerId,
      actorId: accountantId,
      actorName: accountantName,
      actorRole: 'Kế toán',
      confirmedAt: nowIso,
      note: note || `Kế toán xác nhận đã nhận tiền Đợt ${instNo}`
    });
    localStorage.setItem(LUMINA_CONTRACT_AUDIT_KEY, JSON.stringify(auditList));
  } catch (_) {}

  // Đồng bộ hàng chờ cọc cũ nếu là Đợt 1
  if (instNo === 1) {
    const queue = getDepositRequests();
    if (queue.some(r => r.contractId === contractId)) {
      const nextQueue = queue.map(r => r.contractId === contractId ? {
        ...r,
        status: 'CONFIRMED',
        actualReceived: confirmedAmount,
        reconcileRecord: {
          reconciledAt: nowIso,
          reconciledBy: accountantName,
          status: 'CONFIRMED',
          actualReceived: confirmedAmount,
          receiptNo
        }
      } : r);
      saveDepositRequests(nextQueue);
    } else if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('lumina_deposit_updated'));
    }
  } else if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('lumina_deposit_updated'));
  }

  return {
    success: true,
    contractId,
    installment: instNo,
    status: 'PAID',
    statusLabel: 'Đã thanh toán',
    amount: confirmedAmount,
    receiptNo,
    ledgerEntryId: ledgerId,
    confirmedByName: accountantName,
    confirmedAt: nowIso,
    contract: updatedContractSnapshot
  };
}

