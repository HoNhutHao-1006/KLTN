const Event = require('../models/Event');
const Task = require('../models/Task');
const TaskTemplate = require('../models/TaskTemplate');
const Kpi = require('../models/Kpi');
const Risk = require('../models/Risk');
const BudgetLine = require('../models/BudgetLine');
const Permit = require('../models/Permit');
const StaffAssignment = require('../models/StaffAssignment');
const RundownItem = require('../models/RundownItem');
const TicketTier = require('../models/TicketTier');
const AuditLog = require('../models/AuditLog');
const mongoose = require('mongoose');

/**
 * Lấy ngày hôm nay theo múi giờ Asia/Ho_Chi_Minh (chuỗi YYYY-MM-DD)
 */
function getTodayVietnamDate() {
  const now = new Date();
  const vnFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return vnFormatter.format(now); // "YYYY-MM-DD"
}

/**
 * Kiểm tra tính hợp lệ của ngày diễn (backend bắt buộc)
 * Tự động chuẩn hóa các định dạng DD/MM/YYYY hoặc YYYY-MM-DD
 * Không cho tạo/sửa sự kiện với ngày diễn ở quá khứ
 */
function validateEventDate(dateStr) {
  if (!dateStr) {
    throw new Error('Ngày sự kiện không được để trống');
  }
  let normalized = String(dateStr).trim();
  // Nếu có định dạng DD/MM/YYYY hoặc DD-MM-YYYY
  const vnMatch = normalized.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (vnMatch) {
    const day = vnMatch[1].padStart(2, '0');
    const month = vnMatch[2].padStart(2, '0');
    const year = vnMatch[3];
    normalized = `${year}-${month}-${day}`;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    // Thử parse Date
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      normalized = d.toISOString().split('T')[0];
    } else {
      throw new Error('Định dạng ngày sự kiện không hợp lệ (hỗ trợ YYYY-MM-DD hoặc DD/MM/YYYY)');
    }
  }

  const todayVn = getTodayVietnamDate();
  if (normalized < todayVn) {
    throw new Error(`Ngày sự kiện không thể ở quá khứ! Hôm nay là ${todayVn} (múi giờ Asia/Ho_Chi_Minh), ngày bạn chọn là ${normalized}.`);
  }
  return normalized;
}

/**
 * Tính số ngày còn lại đến D-day (âm là trước ngày diễn, dương là sau ngày diễn)
 */
function calculateDDay(eventDateStr) {
  if (!eventDateStr) return 0;
  let eventDate = new Date(eventDateStr);
  if (isNaN(eventDate.getTime())) {
    const parts = String(eventDateStr).trim().split(/[-/T\s]/);
    if (parts.length >= 3) {
      if (parts[0].length === 4) {
        eventDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      } else {
        eventDate = new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
      }
    }
  }
  if (isNaN(eventDate.getTime())) return 0;

  const todayStr = getTodayVietnamDate();
  const today = new Date(`${todayStr}T00:00:00+07:00`);
  const diffTime = eventDate.getTime() - today.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
  return isNaN(diffDays) ? 0 : diffDays;
}

/**
 * Chuyển đổi nhãn D-Day hiển thị (VD: D-60, D-1, D-Day, D+3)
 */
function formatDDayLabel(dDayOffset) {
  if (dDayOffset === 0) return 'D-Day';
  if (dDayOffset < 0) return `D${dDayOffset}`;
  return `D+${dDayOffset}`;
}

/**
 * 10 Giai đoạn chuẩn hóa của Lumina EMS & 2 luồng chạy song song
 * Theo đặc tả bảng 10 giai đoạn:
 * 0. Tiếp nhận yêu cầu
 * 1. Sàng lọc khả thi
 * 2. Báo giá và hợp đồng
 * 3. Kế hoạch chi tiết và duyệt
 * 4. Pháp lý (chạy song song 3 đến 5)
 * 5. Mở bán
 * 5b. Bán vé và theo dõi (song song 5 đến 9)
 * 6. Sản xuất và chuẩn bị
 * 7. Lắp dựng và tổng duyệt
 * 8. Ngày diễn
 * 9. Hậu kỳ
 */
const STAGES_CONFIG = [
  {
    index: 0,
    code: 'STAGE_0_REQUEST',
    name: 'Tiếp nhận yêu cầu',
    primaryOwnerRole: 'employee',
    primaryOwnerLabel: 'Nhân viên tổ chức (được phân công theo từng yêu cầu)',
    collaboratorsLabel: '',
    gateCode: 'GATE_0_REQUEST',
    gateLabel: 'Đủ thông tin tối thiểu, ngày hợp lệ'
  },
  {
    index: 1,
    code: 'STAGE_1_SCREENING',
    name: 'Sàng lọc khả thi',
    primaryOwnerRole: 'employee',
    primaryOwnerLabel: 'Nhân viên tổ chức',
    collaboratorsLabel: 'Quản lý (nếu vượt ngưỡng), Pháp chế',
    gateCode: 'GATE_1_SCREENING',
    gateLabel: 'Đạt địa điểm, nghệ sĩ, ngân sách, thời gian xin phép; không đạt thì báo khách thẳng'
  },
  {
    index: 2,
    code: 'STAGE_2_PROPOSAL_CONTRACT',
    name: 'Báo giá và hợp đồng',
    primaryOwnerRole: 'employee',
    primaryOwnerLabel: 'Nhân viên tổ chức (làm việc với khách, chọn mô hình A hoặc B)',
    collaboratorsLabel: 'Tài chính (giá, cọc), Pháp chế (hợp đồng), Quản lý duyệt',
    gateCode: 'GATE_2_CONTRACT_DEPOSIT',
    gateLabel: 'Đã ký và đã cọc; đã chốt mô hình bán vé và người bán'
  },
  {
    index: 3,
    code: 'STAGE_3_DETAILED_PLAN',
    name: 'Kế hoạch chi tiết và duyệt',
    primaryOwnerRole: 'employee',
    primaryOwnerLabel: 'Nhân viên tổ chức (cả hạng vé và giá)',
    collaboratorsLabel: 'Quản lý duyệt',
    gateCode: 'GATE_3_DETAILED_PLAN',
    gateLabel: 'Quản lý duyệt, ngân sách khóa'
  },
  {
    index: 4,
    code: 'STAGE_4_LEGAL_PERMITS',
    name: 'Pháp lý (chạy song song 3 đến 5)',
    primaryOwnerRole: 'employee',
    primaryOwnerLabel: 'Nhân viên tổ chức',
    collaboratorsLabel: 'Pháp chế',
    gateCode: 'GATE_4_LEGAL',
    gateLabel: 'Có văn bản chấp thuận trước khi thi công lớn',
    isParallel: true,
    parallelSpan: 'Giai đoạn 3 đến 5'
  },
  {
    index: 5,
    code: 'STAGE_5_TICKET_LAUNCH',
    name: 'Mở bán',
    primaryOwnerRole: 'sales',
    primaryOwnerLabel: 'Nhân viên bán vé (đăng bài, lịch mở bán, đợt bán theo cấu hình đã duyệt)',
    collaboratorsLabel: 'Nhân viên tổ chức xác nhận "đủ điều kiện mở bán"',
    gateCode: 'GATE_5_TICKET_LAUNCH',
    gateLabel: 'Đủ điều kiện mở bán'
  },
  {
    index: 55,
    code: 'STAGE_5B_TICKET_SALES_MONITORING',
    name: 'Bán vé và theo dõi (song song 5 đến 9)',
    primaryOwnerRole: 'sales',
    primaryOwnerLabel: 'Nhân viên bán vé (doanh thu vé, tiến độ bán, hoàn và đổi vé, vé đoàn, cảnh báo bán chậm)',
    collaboratorsLabel: 'Báo cáo định kỳ cho nhân viên tổ chức',
    gateCode: 'GATE_5B_MONITORING',
    gateLabel: 'Không có cổng; có ngưỡng cảnh báo',
    isParallel: true,
    parallelSpan: 'Giai đoạn 5 đến 9'
  },
  {
    index: 6,
    code: 'STAGE_6_PRODUCTION_PREP',
    name: 'Sản xuất và chuẩn bị',
    primaryOwnerRole: 'employee',
    primaryOwnerLabel: 'Nhân viên tổ chức (điều phối)',
    collaboratorsLabel: 'Production/nhà cung cấp, HR',
    gateCode: 'GATE_6_CHECKLIST_D7',
    gateLabel: 'Checklist D-7'
  },
  {
    index: 7,
    code: 'STAGE_7_SETUP_REHEARSAL',
    name: 'Lắp dựng và tổng duyệt',
    primaryOwnerRole: 'employee',
    primaryOwnerLabel: 'Nhân viên tổ chức',
    collaboratorsLabel: 'Production',
    gateCode: 'GATE_7_CHECKLIST_D1',
    gateLabel: 'Checklist D-1, nghiệm thu an toàn'
  },
  {
    index: 8,
    code: 'STAGE_8_EVENT_DAY',
    name: 'Ngày diễn',
    primaryOwnerRole: 'employee',
    primaryOwnerLabel: 'Nhân viên tổ chức (chỉ huy hiện trường)',
    collaboratorsLabel: 'Trưởng ca, nhân sự thời vụ; nhân viên bán vé hỗ trợ quầy vé nếu có',
    gateCode: 'GATE_8_GO_NO_GO',
    gateLabel: 'Go/No-go ở giờ cố định'
  },
  {
    index: 9,
    code: 'STAGE_9_POST_EVENT',
    name: 'Hậu kỳ',
    primaryOwnerRole: 'employee',
    primaryOwnerLabel: 'Nhân viên tổ chức (nghiệm thu, báo cáo cho khách)',
    collaboratorsLabel: 'Tài chính (đối soát, quyết toán); nhân viên bán vé chốt báo cáo doanh thu vé và xử lý hoàn vé còn lại',
    gateCode: 'GATE_9_POST_EVENT',
    gateLabel: 'Đóng sự kiện'
  }
];

/**
 * Danh mục 5 đầu việc tiêu chuẩn của Checklist D-7 (Giai đoạn 6)
 */
const D7_STANDARD_CHECKLIST = [
  { key: 'D7_TECH_SPECS', title: 'Xác nhận thông số kỹ thuật sân khấu & hệ thống AV (Âm thanh - Ánh sáng - Màn LED)', isDone: false },
  { key: 'D7_VENDOR_CONTRACTS', title: 'Khóa hợp đồng thi công & thời gian bàn giao mặt bằng của toàn bộ nhà cung cấp chính', isDone: false },
  { key: 'D7_STAFF_DEPLOYMENT', title: 'Chốt danh sách phân công nhân sự, sơ đồ ca trực (Shifts) và tài liệu Onsite', isDone: false },
  { key: 'D7_ARTIST_RIDER', title: 'Hoàn tất rider kỹ thuật, đón tiếp nghệ sĩ, khách VIP & phương án di chuyển', isDone: false },
  { key: 'D7_CONTINGENCY_PREP', title: 'Kiểm tra máy phát điện dự phòng, lều bạt che chắn thời tiết & phương án an ninh', isDone: false }
];

/**
 * Danh mục 8 đầu việc tiêu chuẩn của Checklist D-1 (Giai đoạn 7)
 */
const D1_STANDARD_CHECKLIST = [
  { key: 'LOCK_GUEST_LIST', title: 'Khóa danh sách khách mời & phân bổ khu vực', isDone: false },
  { key: 'CONFIRM_SUPPLIERS', title: 'Xác nhận lần cuối với toàn bộ nhà cung cấp (AV, LED, Sân khấu, F&B)', isDone: false },
  { key: 'INSPECT_VENUE', title: 'Kiểm tra thực địa địa điểm, nguồn điện & PCCC onsite', isDone: false },
  { key: 'APPROVE_PRINT_MEDIA', title: 'Duyệt toàn bộ ấn phẩm in ấn, thẻ đeo, backdrop và vòng tay', isDone: false },
  { key: 'MC_SCRIPT_RUNDOWN', title: 'Chốt kịch bản MC, cue âm thanh/ánh sáng & khớp rundown', isDone: false },
  { key: 'STAFF_BRIEFING', title: 'Chốt danh sách nhân sự onsite & hoàn thành họp briefing', isDone: false },
  { key: 'TEST_PLAN_B', title: 'Kiểm tra sẵn sàng phương án B (máy phát, lều che, soát vé offline)', isDone: false },
  { key: 'MEDIA_COMM_PLAN', title: 'Khóa kế hoạch truyền thông, livestream và thông cáo báo chí', isDone: false }
];

/**
 * Danh mục 5 tiêu chí tiêu chuẩn kiểm tra Go / No-Go ở giờ cố định (Giai đoạn 8)
 */
const GNG_STANDARD_CHECKLIST = [
  { key: 'GNG_SECURITY', title: 'Nghiệm thu an ninh trật tự, hàng rào kiểm soát & phân luồng lối vào/ra', isPassed: false },
  { key: 'GNG_FIRE_SAFETY', title: 'Kiểm tra an toàn PCCC, lối thoát hiểm khẩn cấp & trạm y tế / sơ cứu', isPassed: false },
  { key: 'GNG_AV_POWER', title: 'Tổng duyệt hệ thống điện, máy phát dự phòng & kiểm tra âm thanh - ánh sáng', isPassed: false },
  { key: 'GNG_WEATHER', title: 'Đánh giá điều kiện thời tiết thực địa & kích hoạt phương án che chắn nếu cần', isPassed: false },
  { key: 'GNG_TICKETING_GATES', title: 'Kiểm tra đường truyền internet, cổng quét QR soát vé & bàn hỗ trợ vé cứng', isPassed: false }
];

/**
 * Seed các đầu việc mẫu cho loại hình Hòa nhạc (Concert) theo đặc tả:
 * D-90 đến D-60, D-60 đến D-45, D-45 đến D-30, D-30 đến D-15, D-15 đến D-7, D-7 đến D-3, D-2 đến D-1, Ngày diễn, D+1 đến D+7
 */
async function seedDefaultConcertTemplates() {
  const count = await TaskTemplate.countDocuments({ eventType: 'CONCERT' });
  if (count >= 15) return; // Đã có dữ liệu mẫu

  const templates = [
    // D-90 đến D-60
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D90_01',
      name: 'Chốt mục tiêu, KPI và ngân sách sơ bộ',
      category: 'PLANNING',
      defaultRole: 'PROJECT_LEAD',
      dDayOffset: -60,
      durationDays: 7,
      defaultChecklist: ['Thống nhất KPI số lượng khán giả', 'Lập dự toán ngân sách khung', 'Chốt quỹ dự phòng 10%']
    },
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D90_02',
      name: 'Khảo sát và giữ địa điểm tổ chức',
      category: 'OPERATION',
      defaultRole: 'OPERATION',
      dDayOffset: -60,
      durationDays: 10,
      defaultChecklist: ['Khảo sát thực địa sức chứa', 'Ký thỏa thuận đặt cọc địa điểm', 'Đo đạc kích thước sân khấu']
    },
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D90_03',
      name: 'Ký hợp đồng nghệ sĩ & chốt lịch biểu diễn',
      category: 'LIAISON',
      defaultRole: 'LIAISON',
      dDayOffset: -60,
      durationDays: 14,
      defaultChecklist: ['Gửi thư mời và báo giá nghệ sĩ', 'Chốt rider kỹ thuật', 'Ký hợp đồng biểu diễn']
    },
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D90_04',
      name: 'Nộp hồ sơ xin phép biểu diễn nghệ thuật',
      category: 'LEGAL',
      defaultRole: 'PROJECT_LEAD',
      dDayOffset: -60,
      durationDays: 15,
      defaultChecklist: ['Chuẩn bị danh mục bài hát', 'Giấy ủy quyền tác giả', 'Nộp hồ sơ Sở Văn hóa']
    },

    // D-60 đến D-45
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D60_01',
      name: 'Duyệt concept thiết kế và Key Visual chính thức',
      category: 'CREATIVE',
      defaultRole: 'CREATIVE',
      dDayOffset: -45,
      durationDays: 10,
      dependentOnCodes: ['CONCERT_D90_01'],
      defaultChecklist: ['Trình bày 3 moodboard', 'Duyệt bảng màu và font chữ', 'Xuất file master Key Visual']
    },
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D60_02',
      name: 'Thiết kế sơ đồ sân khấu, khán đài và khu vực ghế ngồi',
      category: 'PRODUCTION',
      defaultRole: 'PRODUCTION',
      dDayOffset: -45,
      durationDays: 7,
      dependentOnCodes: ['CONCERT_D90_02'],
      defaultChecklist: ['Phân zone VIP / Standard / FOH', 'Kiểm tra góc nhìn khán giả', 'Chốt sơ đồ layout 2D/3D']
    },
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D60_03',
      name: 'Kiểm tra khả thi bằng AI và trình Quản lý duyệt kế hoạch',
      category: 'PLANNING',
      defaultRole: 'PROJECT_LEAD',
      dDayOffset: -45,
      durationDays: 3,
      dependentOnCodes: ['CONCERT_D60_01', 'CONCERT_D60_02'],
      defaultChecklist: ['Chạy AI Feasibility engine', 'Đối soát mục tiêu và KPI', 'Gửi duyệt cấp Quản lý']
    },

    // D-45 đến D-30
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D45_01',
      name: 'Chốt hạng vé, giá vé và sơ đồ mở bán',
      category: 'FINANCE',
      defaultRole: 'FINANCE',
      dDayOffset: -30,
      durationDays: 5,
      dependentOnCodes: ['CONCERT_D60_02', 'CONCERT_D60_03'],
      defaultChecklist: ['Xác định cơ cấu giá các hạng vé', 'Kiểm tra không vượt sức chứa', 'Cài đặt cổng thanh toán']
    },
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D45_02',
      name: 'Ký hợp đồng nhà cung cấp chính (Âm thanh, Ánh sáng, LED, Truss)',
      category: 'PRODUCTION',
      defaultRole: 'PRODUCTION',
      dDayOffset: -30,
      durationDays: 10,
      dependentOnCodes: ['CONCERT_D60_02'],
      defaultChecklist: ['So sánh 3 bảng báo giá', 'Chốt specs kỹ thuật âm thanh ánh sáng', 'Ký hợp đồng thi công']
    },
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D45_03',
      name: 'Chốt kế hoạch, khóa ngân sách chi tiết và mở bán vé Early Bird',
      category: 'FINANCE',
      defaultRole: 'FINANCE',
      dDayOffset: -30,
      durationDays: 3,
      dependentOnCodes: ['CONCERT_D45_01'],
      defaultChecklist: ['Khóa hạn mức chi tiêu', 'Kích hoạt đợt bán Early Bird', 'Theo dõi dòng tiền thu']
    },

    // D-30 đến D-15
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D30_01',
      name: 'Triển khai chiến dịch truyền thông đa kênh & PR',
      category: 'MEDIA',
      defaultRole: 'MEDIA',
      dDayOffset: -15,
      durationDays: 15,
      defaultChecklist: ['Chạy Ads Facebook / TikTok', 'Phát hành thông cáo báo chí', 'Book KOL / Reviewer']
    },
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D30_02',
      name: 'Tuyển dụng, phân bổ ca và đào tạo nhân sự Onsite',
      category: 'OPERATION',
      defaultRole: 'OPERATION',
      dDayOffset: -15,
      durationDays: 10,
      defaultChecklist: ['Lập danh sách điều phối và PG/PB', 'Phân bổ ca trực theo khu vực', 'Soạn tài liệu hướng dẫn onsite']
    },
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D30_03',
      name: 'Mua bảo hiểm sự kiện & nộp hồ sơ PCCC, an ninh trật tự',
      category: 'LEGAL',
      defaultRole: 'OPERATION',
      dDayOffset: -15,
      durationDays: 7,
      defaultChecklist: ['Hợp đồng bảo hiểm trách nhiệm công cộng', 'Phương án thoát hiểm PCCC', 'Phê duyệt an ninh trật tự']
    },
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D30_04',
      name: 'Chốt tài trợ và layout các gian hàng đối tác F&B',
      category: 'LIAISON',
      defaultRole: 'LIAISON',
      dDayOffset: -15,
      durationDays: 7,
      defaultChecklist: ['Chốt quyền lợi nhà tài trợ', 'Vị trí gian hàng F&B', 'Quy định vệ sinh an toàn thực phẩm']
    },

    // D-15 đến D-7
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D15_01',
      name: 'Hoàn thiện kịch bản chi tiết và Rundown từng phút',
      category: 'CREATIVE',
      defaultRole: 'CREATIVE',
      dDayOffset: -7,
      durationDays: 5,
      defaultChecklist: ['Khớp cue âm thanh - ánh sáng từng tiết mục', 'Kịch bản dẫn của MC', 'Lập phương án dự phòng thời gian']
    },
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D15_02',
      name: 'In ấn toàn bộ ấn phẩm, vòng tay, vé cứng và thẻ ban tổ chức',
      category: 'CREATIVE',
      defaultRole: 'CREATIVE',
      dDayOffset: -7,
      durationDays: 5,
      defaultChecklist: ['In vòng tay chống giả có mã vạch', 'In thẻ VIP / Ban tổ chức', 'Kiểm tra chất lượng mẫu in']
    },
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D15_03',
      name: 'Kiểm tra hệ thống bán vé và thử nghiệm cổng soát vé QR',
      category: 'OPERATION',
      defaultRole: 'OPERATION',
      dDayOffset: -7,
      durationDays: 4,
      defaultChecklist: ['Kiểm tra máy quét mã và đường truyền', 'Thử nghiệm tốc độ soát vé < 3s/người', 'Cài đặt chế độ soát vé Offline']
    },

    // D-7 đến D-3
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D7_01',
      name: 'Xác nhận lần cuối với toàn bộ nhà cung cấp và nghệ sĩ',
      category: 'OPERATION',
      defaultRole: 'OPERATION',
      dDayOffset: -3,
      durationDays: 3,
      defaultChecklist: ['Xác nhận giờ xe đưa đón nghệ sĩ', 'Kiểm tra tiến độ giao thiết bị AV', 'Chốt danh sách vào cổng sớm']
    },
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D7_02',
      name: 'Họp Briefing toàn thể nhân sự và kiểm tra phương án B',
      category: 'OPERATION',
      defaultRole: 'PROJECT_LEAD',
      dDayOffset: -3,
      durationDays: 2,
      defaultChecklist: ['Phổ biến nội quy và số điện thoại khẩn cấp', 'Phân công trưởng khu vực', 'Rà soát 5 kịch bản rủi ro chính']
    },

    // D-2 đến D-1
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D2_01',
      name: 'Thi công sân khấu, kiểm tra hệ thống điện và kỹ thuật AV',
      category: 'PRODUCTION',
      defaultRole: 'PRODUCTION',
      dDayOffset: -1,
      durationDays: 2,
      defaultChecklist: ['Lắp đặt khung truss và sàn sân khấu', 'Kiểm tra máy phát điện dự phòng 100% công suất', 'Cân chỉnh âm thanh FOH']
    },
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_D2_02',
      name: 'Tổng duyệt (Rehearsal) và chạy Checklist D-1 bắt buộc',
      category: 'ONSITE',
      defaultRole: 'PROJECT_LEAD',
      dDayOffset: -1,
      durationDays: 1,
      defaultChecklist: ['Khóa danh sách khách', 'Xác nhận nhà cung cấp', 'Chạy kịch bản tổng duyệt cùng nghệ sĩ', 'Hoàn tất 8 mục D-1 checklist']
    },

    // Ngày diễn (D-Day)
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_DDAY_01',
      name: 'Mở cửa, vận hành soát vé, điều phối sân khấu & xử lý sự cố realtime',
      category: 'ONSITE',
      defaultRole: 'PROJECT_LEAD',
      dDayOffset: 0,
      durationDays: 1,
      defaultChecklist: ['Mở cửa đúng giờ quy định', 'Soát vé và phân luồng làn VIP/Standard', 'Giám sát âm thanh, ánh sáng theo rundown', 'Trực ban y tế và an ninh']
    },

    // D+1 đến D+7 (Hậu kỳ)
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_DPLUS_01',
      name: 'Dỡ sân khấu, thu hồi thiết bị vật tư và hoàn trả mặt bằng',
      category: 'POST_EVENT',
      defaultRole: 'PRODUCTION',
      dDayOffset: 2,
      durationDays: 2,
      defaultChecklist: ['Kiểm kê vật tư thu hồi', 'Biên bản bàn giao hoàn trả mặt bằng', 'Xác nhận hiện trạng với chủ địa điểm']
    },
    {
      eventType: 'CONCERT',
      taskCode: 'CONCERT_DPLUS_02',
      name: 'Nghiệm thu nhà cung cấp, đối soát vé, báo cáo chi phí và đánh giá KPI',
      category: 'POST_EVENT',
      defaultRole: 'FINANCE',
      dDayOffset: 7,
      durationDays: 5,
      defaultChecklist: ['Đối soát doanh thu vé thực tế', 'Ký biên bản nghiệm thu nhà cung cấp', 'Khảo sát độ hài lòng khán giả', 'Lập báo cáo tổng kết và bài học kinh nghiệm']
    }
  ];

  await TaskTemplate.deleteMany({ eventType: 'CONCERT' });
  await TaskTemplate.insertMany(templates);
  console.log(`[TaskTemplate] Đã khởi tạo thành công ${templates.length} đầu việc mẫu cho Hòa nhạc (Concert).`);
}

/**
 * Tự sinh đầu việc từ mẫu theo ngày diễn của sự kiện
 * Nếu ngày diễn quá gần khiến hạn chót rơi vào quá khứ -> đánh dấu OVERDUE ngay và báo cảnh báo
 */
async function generateTasksFromTemplate(eventId, eventType = 'CONCERT', creatorId) {
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện');

  // Đảm bảo có mẫu
  await seedDefaultConcertTemplates();

  let templates = await TaskTemplate.find({ eventType: eventType || 'CONCERT' }).sort({ dDayOffset: 1 });
  if (templates.length === 0) {
    // Fallback sang mẫu tiêu chuẩn CONCERT nếu chưa có mẫu riêng cho loại hình này
    templates = await TaskTemplate.find({ eventType: 'CONCERT' }).sort({ dDayOffset: 1 });
  }
  if (templates.length === 0) {
    await seedDefaultConcertTemplates();
    templates = await TaskTemplate.find({ eventType: 'CONCERT' }).sort({ dDayOffset: 1 });
  }

  const todayStr = getTodayVietnamDate();
  const today = new Date(`${todayStr}T00:00:00+07:00`);
  const eventDate = new Date(`${event.date}T00:00:00+07:00`);

  // Xóa task cũ sinh từ template nếu chưa bắt đầu
  await Task.deleteMany({ eventId, status: 'TODO', phase: { $in: ['PLANNING', 'PREPARATION', 'SETUP', 'EXECUTION', 'TEARDOWN', 'POST_EVENT'] } });

  const roleAssigneeMap = {
    PROJECT_LEAD: event.projectLeadId || creatorId,
    CREATIVE: event.creativeLeadId || event.projectLeadId || creatorId,
    PRODUCTION: event.productionLeadId || event.projectLeadId || creatorId,
    OPERATION: event.operationLeadId || event.projectLeadId || creatorId,
    FINANCE: event.financeLeadId || event.projectLeadId || creatorId,
    LIAISON: event.liaisonLeadId || event.projectLeadId || creatorId,
    MEDIA: event.mediaLeadId || event.projectLeadId || creatorId
  };

  const createdTasks = [];
  let overdueCount = 0;
  const warnings = [];

  for (const tmpl of templates) {
    // Tính hạn chót (dueDate): Ngày sự kiện + (dDayOffset ngày)
    const dueDate = new Date(eventDate.getTime() + (tmpl.dDayOffset * 24 * 60 * 60 * 1000));
    // Ngày bắt đầu: dueDate - (durationDays ngày)
    const startDate = new Date(dueDate.getTime() - ((tmpl.durationDays || 3) * 24 * 60 * 60 * 1000));

    let status = 'TODO';
    // Nếu hạn chót đã qua so với hôm nay
    if (dueDate < today) {
      status = 'OVERDUE';
      overdueCount++;
      warnings.push(`Đầu việc "${tmpl.name}" (mốc ${formatDDayLabel(tmpl.dDayOffset)}) đã quá hạn so với ngày diễn đã chọn!`);
    }

    const task = new Task({
      taskCode: tmpl.taskCode,
      title: tmpl.name,
      description: tmpl.description || `Đầu việc mẫu theo quy trình D-day (${formatDDayLabel(tmpl.dDayOffset)})`,
      eventId: event._id,
      assigneeRole: tmpl.defaultRole,
      assigneeId: roleAssigneeMap[tmpl.defaultRole] || creatorId,
      creatorId: creatorId,
      status: status,
      priority: tmpl.dDayOffset >= -7 && tmpl.dDayOffset <= 0 ? 'HIGH' : 'MEDIUM',
      dDayOffset: tmpl.dDayOffset,
      durationDays: tmpl.durationDays || 3,
      startDate: startDate,
      dueDate: dueDate,
      dependentOnCodes: tmpl.dependentOnCodes || [],
      phase: tmpl.category === 'POST_EVENT' ? 'POST_EVENT' : tmpl.dDayOffset < -30 ? 'PLANNING' : tmpl.dDayOffset < -7 ? 'PREPARATION' : tmpl.dDayOffset < 0 ? 'SETUP' : 'EXECUTION',
      category: tmpl.category,
      checklist: (tmpl.defaultChecklist || []).map(item => ({ title: item, isDone: false }))
    });

    await task.save();
    createdTasks.push(task);
  }

  // Cập nhật lại số việc quá hạn và checklist D-1 của Event
  event.overdueTasksCount = overdueCount;
  if (!event.dDayChecklist || event.dDayChecklist.length === 0) {
    event.dDayChecklist = D1_STANDARD_CHECKLIST.map(item => ({ ...item }));
  }
  await event.save();

  // Ghi AuditLog
  await AuditLog.create({
    eventId: event._id,
    userId: creatorId || new mongoose.Types.ObjectId(),
    userName: 'Hệ thống Lumina EMS',
    userRole: 'PROJECT_LEAD',
    action: 'TASKS_GENERATED',
    entityType: 'TASK',
    newValue: { generatedCount: createdTasks.length, overdueCount },
    reason: `Tự sinh ${createdTasks.length} đầu việc D-day theo mẫu sự kiện ${eventType}`
  });

  return {
    success: true,
    totalTasks: createdTasks.length,
    overdueCount,
    warnings,
    tasks: createdTasks
  };
}

/**
 * Đổi ngày diễn của sự kiện -> Tự động dời hạn chót của toàn bộ đầu việc
 */
async function shiftEventDate(eventId, newDateStr, userId, reason) {
  validateEventDate(newDateStr);

  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện');
  if (event.isPlanLocked && !reason) {
    throw new Error('Kế hoạch đã chốt và khóa! Mọi thay đổi ngày diễn phải có lý do bằng văn bản.');
  }

  const oldDateStr = event.date;
  const oldDate = new Date(`${oldDateStr}T00:00:00+07:00`);
  const newDate = new Date(`${newDateStr}T00:00:00+07:00`);
  const shiftDiffDays = Math.round((newDate.getTime() - oldDate.getTime()) / (1000 * 60 * 60 * 24));

  const todayStr = getTodayVietnamDate();
  const today = new Date(`${todayStr}T00:00:00+07:00`);

  // Cập nhật ngày sự kiện
  event.date = newDateStr;
  
  // Dời hạn tất cả các task
  const tasks = await Task.find({ eventId });
  let overdueCount = 0;

  for (const task of tasks) {
    if (task.dueDate) {
      // Dời ngày theo dDayOffset cố định so với ngày diễn mới
      let newDueDate;
      if (typeof task.dDayOffset === 'number' && task.dDayOffset !== 0) {
        newDueDate = new Date(newDate.getTime() + (task.dDayOffset * 24 * 60 * 60 * 1000));
      } else {
        newDueDate = new Date(task.dueDate.getTime() + (shiftDiffDays * 24 * 60 * 60 * 1000));
      }

      const duration = task.durationDays || 3;
      const newStartDate = new Date(newDueDate.getTime() - (duration * 24 * 60 * 60 * 1000));

      task.dueDate = newDueDate;
      task.startDate = newStartDate;

      // Cập nhật trạng thái quá hạn
      if (task.status !== 'DONE' && task.status !== 'CANCELLED') {
        if (newDueDate < today) {
          task.status = 'OVERDUE';
          overdueCount++;
        } else if (task.status === 'OVERDUE') {
          task.status = 'TODO'; // Phục hồi lại TODO nếu hạn mới đã hợp lệ
        }
      }
      await task.save();
    }
  }

  event.overdueTasksCount = overdueCount;
  await event.save();

  // Ghi AuditLog bắt buộc
  await AuditLog.create({
    eventId: event._id,
    userId: userId || new mongoose.Types.ObjectId(),
    userName: 'Quản trị viên / Project Lead',
    userRole: 'PROJECT_LEAD',
    action: 'DDAY_SHIFTED',
    entityType: 'EVENT',
    oldValue: { date: oldDateStr },
    newValue: { date: newDateStr, shiftDiffDays, overdueCount },
    reason: reason || `Dời ngày diễn từ ${oldDateStr} sang ${newDateStr}`
  });

  return {
    success: true,
    eventId: event._id,
    oldDate: oldDateStr,
    newDate: newDateStr,
    shiftDiffDays,
    overdueCount
  };
}

/**
 * Tính điểm sẵn sàng (%) của sự kiện (Readiness Score)
 */
async function calculateReadinessScore(eventId) {
  const event = await Event.findById(eventId);
  if (!event) return 0;

  const [tasks, kpis, risks, budgetLines, permits, ticketTiers] = await Promise.all([
    Task.find({ eventId }),
    Kpi.find({ eventId }),
    Risk.find({ eventId }),
    BudgetLine.find({ eventId }),
    Permit.find({ eventId }),
    TicketTier.find({ eventId })
  ]);

  let score = 0;

  // 1. Tiến độ đầu việc (Tối đa 30 điểm)
  if (tasks.length > 0) {
    const doneTasks = tasks.filter(t => t.status === 'DONE').length;
    score += Math.round((doneTasks / tasks.length) * 30);
  }

  // 2. Thiết lập KPI cụ thể (Tối đa 15 điểm)
  if (kpis.length >= 3 && kpis.every(k => typeof k.targetValue === 'number' && k.targetValue > 0)) {
    score += 15;
  } else if (kpis.length > 0) {
    score += 8;
  }

  // 3. Quản trị rủi ro & Phương án B (Tối đa 15 điểm)
  if (risks.length >= 2 && risks.every(r => r.planB && r.planB.trim().length > 5)) {
    score += 15;
  } else if (risks.length > 0) {
    score += 8;
  }

  // 4. Ngân sách & Quỹ dự phòng 5-10% (Tối đa 15 điểm)
  const contingencyLine = budgetLines.find(b => b.group === 'CONTINGENCY');
  if (contingencyLine && contingencyLine.estimatedCost > 0) {
    score += 15;
  } else if (budgetLines.length > 0) {
    score += 7;
  }

  // 5. Pháp lý & Giấy phép (Tối đa 15 điểm)
  if (permits.length > 0 && permits.some(p => p.status === 'APPROVED' || p.status === 'SUBMITTED')) {
    score += 15;
  }

  // 6. Cấu hình vé & Sơ đồ (Tối đa 10 điểm)
  if (ticketTiers.length > 0 && event.seatMapUrl) {
    score += 10;
  } else if (ticketTiers.length > 0) {
    score += 5;
  }

  score = Math.min(100, Math.max(0, score));
  event.readinessScore = score;
  await event.save();
  return score;
}

/**
 * Kiểm tra các cổng kiểm soát (Gate Control) ở Backend theo chuẩn 10 Giai đoạn
 */
async function checkEventGates(eventId, targetGate) {
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện');

  const [tasks, kpis, risks, budgetLines, permits, ticketTiers] = await Promise.all([
    Task.find({ eventId }),
    Kpi.find({ eventId }),
    Risk.find({ eventId }),
    BudgetLine.find({ eventId }),
    Permit.find({ eventId }),
    TicketTier.find({ eventId })
  ]);

  const errors = [];
  const warnings = [];

  switch (targetGate) {
    case 'GATE_0_REQUEST':
    case 'SUBMIT_REQUEST': {
      // Giai đoạn 0: Đủ thông tin tối thiểu, ngày hợp lệ
      if (!event.title || event.title.trim().length === 0) {
        errors.push('Chưa nhập tên sự kiện');
      }
      if (!event.date) {
        errors.push('Chưa chọn ngày diễn');
      } else {
        const todayVn = getTodayVietnamDate();
        if (event.date < todayVn) {
          errors.push(`Ngày sự kiện (${event.date}) không thể ở quá khứ (hôm nay là ${todayVn})`);
        }
      }
      if (!event.expectedScale && !event.venueCapacity) {
        errors.push('Chưa cung cấp số lượng khán giả dự kiến');
      }
      break;
    }

    case 'GATE_1_SCREENING':
    case 'SUBMIT_FEASIBILITY': {
      // Giai đoạn 1: Đạt địa điểm, nghệ sĩ, ngân sách, thời gian xin phép; không đạt thì báo khách thẳng
      if (!event.location || event.location.trim().length === 0) {
        errors.push('Chưa cấu hình địa điểm tổ chức');
      }
      if (!event.date) {
        errors.push('Chưa xác định ngày diễn');
      }
      const capacity = event.venueCapacity || 0;
      const expected = event.expectedScale || 0;
      if (capacity > 0 && expected > 0 && expected > capacity) {
        errors.push(`Số lượng khán giả dự kiến (${expected.toLocaleString('vi-VN')}) vượt quá sức chứa địa điểm (${capacity.toLocaleString('vi-VN')})`);
      }
      // Kiểm tra trùng lịch địa điểm cùng ngày (Mức 1: Chặn)
      if (event.location && event.date) {
        const conflict = await Event.findOne({
          _id: { $ne: event._id },
          location: event.location,
          date: event.date,
          lifecycleStatus: { $nin: ['CANCELLED', 'CLOSED'] }
        });
        if (conflict) {
          errors.push(`Xung đột lịch mức 1: Địa điểm "${event.location}" đã có sự kiện "${conflict.title}" tổ chức cùng ngày ${event.date}`);
        }
      }
      // Thời gian xin phép: Tối thiểu 15 ngày
      if (event.date) {
        const daysLeft = calculateDDay(event.date);
        if (daysLeft < 15) {
          errors.push(`Thời gian chuẩn bị còn lại (${daysLeft} ngày) không đủ tối thiểu 15 ngày để hoàn tất thủ tục xin phép biểu diễn và an ninh`);
        }
      }
      if ((event.budgetTotal || 0) <= 0 && budgetLines.length === 0) {
        errors.push('Chưa có ngân sách sơ bộ');
      }
      break;
    }

    case 'GATE_2_CONTRACT_DEPOSIT': {
      // Giai đoạn 2: Đã ký và đã cọc; đã chốt mô hình bán vé và người bán
      if (!event.contractSigned && event.status === 'Draft' && !event.contractId) {
        errors.push('Hợp đồng đại lý hoặc dịch vụ tổ chức chưa được ký kết');
      }
      if (!event.depositConfirmed && (event.depositAmount || 0) <= 0) {
        errors.push('Kế toán chưa xác nhận tiền đặt cọc từ đối tác/khách hàng');
      }
      if (!['MODEL_A', 'MODEL_B'].includes(event.salesModelSelected)) {
        errors.push('Chưa chốt mô hình bán vé (A - Khách tự bán, hoặc B - Lumina bán hộ hưởng hoa hồng)');
      }
      if (!event.sellerTaxId || !/^\d{10}(-\d{3})?$/.test(event.sellerTaxId.trim())) {
        errors.push('Người bán chưa có Mã số thuế hợp lệ (bắt buộc là pháp nhân hoặc hộ kinh doanh có MST 10 hoặc 14 chữ số)');
      }
      break;
    }

    case 'GATE_3_DETAILED_PLAN':
    case 'SUBMIT_APPROVAL':
    case 'LOCK_PLAN': {
      // Giai đoạn 3: Quản lý duyệt, ngân sách khóa
      if (!['Approved', 'Locked'].includes(event.status) && !['APPROVED', 'LOCKED'].includes(event.lifecycleStatus)) {
        errors.push('Kế hoạch chi tiết chưa được Quản lý phê duyệt');
      }
      if (!event.isPlanLocked) {
        errors.push('Ngân sách và kế hoạch chi tiết chưa được khóa (Lock Plan)');
      }
      if (ticketTiers.length === 0) {
        errors.push('Chưa cấu hình các hạng vé và giá vé chi tiết');
      }
      const contingency = budgetLines.find(b => b.group === 'CONTINGENCY');
      if (!contingency || contingency.estimatedCost <= 0) {
        if (!event.contingencyBudget || event.contingencyBudget <= 0) {
          errors.push('Ngân sách bắt buộc phải có Quỹ dự phòng (tối thiểu 5% - 10%)');
        }
      }
      const validRisks = risks.filter(r => r.planB && r.planB.trim().length > 5);
      if (validRisks.length === 0) {
        errors.push('Bắt buộc phải xác định ít nhất 1 rủi ro và phương án B khả thi');
      }
      break;
    }

    case 'GATE_4_LEGAL': {
      // Giai đoạn 4: Có văn bản chấp thuận trước khi thi công lớn (Song song 3 đến 5)
      const hasApprovedPermit = permits.some(p => p.status === 'APPROVED');
      const isLegalApproved = event.legalStream?.status === 'APPROVED' || hasApprovedPermit;
      if (!isLegalApproved) {
        errors.push('Chưa có văn bản chấp thuận biểu diễn nghệ thuật / PCCC chính thức từ cơ quan chức năng');
      }
      break;
    }

    case 'GATE_5_TICKET_LAUNCH':
    case 'OPEN_TICKETING': {
      // Giai đoạn 5: Đủ điều kiện mở bán
      if (!event.seatMapUrl && !event.location) {
        errors.push('Chưa có sơ đồ chỗ ngồi hoặc vị trí khán đài');
      }
      if (ticketTiers.length === 0) {
        errors.push('Chưa có hạng vé nào được tạo');
      }
      const tierNames = ticketTiers.map(t => t.tierName.trim().toLowerCase());
      const hasDuplicate = tierNames.some((name, idx) => tierNames.indexOf(name) !== idx);
      if (hasDuplicate) errors.push('Tên các hạng vé không được trùng nhau');

      const totalTickets = ticketTiers.reduce((sum, t) => sum + (t.totalQuantity || 0), 0);
      if (event.venueCapacity > 0 && totalTickets > event.venueCapacity) {
        errors.push(`Tổng số lượng vé (${totalTickets.toLocaleString('vi-VN')}) vượt quá sức chứa địa điểm (${event.venueCapacity.toLocaleString('vi-VN')} người)`);
      }

      const todayVn = getTodayVietnamDate();
      const pastTiers = ticketTiers.filter(t => t.saleStartDate && t.saleStartDate.toISOString().slice(0, 10) < todayVn);
      if (pastTiers.length > 0) {
        errors.push('Lịch mở bán của các hạng vé phải từ hôm nay trở đi (không ở quá khứ)');
      }

      // Xác nhận của Nhân viên tổ chức "đủ điều kiện mở bán"
      if (!event.organizerConfirmedLaunch) {
        errors.push('Nhân viên tổ chức chưa xác nhận "đủ điều kiện mở bán"');
      }

      // Kiểm tra mô hình bán vé A/B
      try {
        const { checkTicketingReadiness } = require('./salesModel.service');
        const readiness = await checkTicketingReadiness(eventId);
        if (!readiness.ready) {
          errors.push(...readiness.missing.map(m => `[Mô hình bán vé] ${m}`));
        }
      } catch (err) {
        errors.push(`[Mô hình bán vé] Lỗi kiểm tra: ${err.message}`);
      }
      break;
    }

    case 'GATE_5B_MONITORING': {
      // Giai đoạn 5b: Bán vé và theo dõi (Không có cổng; có ngưỡng cảnh báo)
      const totalCap = event.totalTicketCapacity || ticketTiers.reduce((sum, t) => sum + (t.totalQuantity || 0), 0);
      const sold = event.ticketsSold || 0;
      const pace = totalCap > 0 ? (sold / totalCap) * 100 : 0;
      const daysLeft = calculateDDay(event.date);

      if (daysLeft <= 14 && pace < 30) {
        warnings.push(`Cảnh báo bán chậm: Còn ${daysLeft} ngày đến sự kiện nhưng mới bán được ${pace.toFixed(1)}% vé (${sold}/${totalCap})`);
      }
      if (event.ticketingSalesStream?.slowSalesAlert) {
        warnings.push(`Nhân viên bán vé đã bật cờ cảnh báo bán chậm: ${event.ticketingSalesStream.slowSalesReason || 'Cần đẩy mạnh truyền thông'}`);
      }
      break;
    }

    case 'GATE_6_CHECKLIST_D7': {
      // Giai đoạn 6: Checklist D-7 (Điều kiện tiên quyết: Phải có giấy phép pháp lý ở Giai đoạn 4)
      const hasApprovedPermit = permits.some(p => p.status === 'APPROVED');
      const isLegalApproved = event.legalStream?.status === 'APPROVED' || hasApprovedPermit;
      if (!isLegalApproved) {
        errors.push('Vi phạm cổng Pháp lý: Phải có văn bản chấp thuận biểu diễn trước khi thi công lớn');
      }

      // Cổng kiểm tra đủ người: Khi mọi dòng bắt buộc đều Đã nhận, hệ thống mới tính là "lịch ca đã xếp đủ" (Cổng AND trước lắp dựng)
      const CaLam = require('../models/CaLam');
      const totalShifts = await CaLam.countDocuments({ suKien: event._id });
      if (totalShifts > 0) {
        const notAccepted = await CaLam.countDocuments({
          suKien: event._id,
          trangThai: { $in: ['nhap', 'cho_phan_hoi', 'da_moi', 'tu_choi', 'qua_han'] }
        });
        if (notAccepted > 0) {
          errors.push(`Cổng AND trước lắp dựng (D-7): Còn ${notAccepted}/${totalShifts} dòng phân công chưa ở trạng thái "Đã nhận"!`);
        }
      }

      const checklist = event.checklistD7 && event.checklistD7.length > 0 ? event.checklistD7 : D7_STANDARD_CHECKLIST;
      const unfinished = checklist.filter(c => !c.isDone);
      if (unfinished.length > 0) {
        errors.push(`Còn ${unfinished.length}/5 hạng mục Checklist D-7 chưa hoàn thành: ${unfinished.map(u => u.title).join('; ')}`);
      }
      break;
    }

    case 'GATE_7_CHECKLIST_D1':
    case 'D_MINUS_1': {
      // Giai đoạn 7: Checklist D-1, nghiệm thu an toàn
      const checklist = event.dDayChecklist && event.dDayChecklist.length > 0 ? event.dDayChecklist : D1_STANDARD_CHECKLIST;
      const unfinished = checklist.filter(c => !c.isDone);
      if (unfinished.length > 0) {
        errors.push(`Còn ${unfinished.length}/8 hạng mục Checklist D-1 chưa hoàn thành: ${unfinished.map(u => u.title).join('; ')}`);
      }
      break;
    }

    case 'GATE_8_GO_NO_GO': {
      // Giai đoạn 8: Go/No-go ở giờ cố định
      if (!event.goNoGoDecision || event.goNoGoDecision.decision !== 'GO') {
        errors.push('Chưa hoàn tất quyết định GO tại giờ cố định (14:00 ngày diễn)');
      }
      const gngList = event.goNoGoChecklist && event.goNoGoChecklist.length > 0 ? event.goNoGoChecklist : GNG_STANDARD_CHECKLIST;
      const failed = gngList.filter(item => !item.isPassed);
      if (failed.length > 0) {
        errors.push(`Có ${failed.length}/5 tiêu chí an toàn hiện trường chưa đạt: ${failed.map(f => f.title).join('; ')}`);
      }
      break;
    }

    case 'GATE_9_POST_EVENT':
    case 'CLOSE_EVENT': {
      // Giai đoạn 9: Đóng sự kiện (Hậu kỳ, nghiệm thu, đối soát quyết toán)
      const post = event.postEvent || {};
      if (!post.materialsReturned) errors.push('Chưa xác nhận thu hồi vật tư & hoàn trả mặt bằng');
      if (!post.costReportFinalized) errors.push('Chưa hoàn tất báo cáo chi phí tổng thể');
      if (!post.supplierAcceptanceDone) errors.push('Chưa hoàn tất nghiệm thu các nhà cung cấp');
      if (!post.kpiEvaluated) errors.push('Chưa hoàn tất đánh giá KPI thực tế');

      const unpaidSuppliers = budgetLines.filter(b => b.paymentStatus !== 'PAID' && b.group !== 'EXPECTED_REVENUE');
      if (unpaidSuppliers.length > 0) {
        errors.push(`Còn ${unpaidSuppliers.length} khoản chi phí nhà cung cấp chưa hoàn tất thanh toán`);
      }
      break;
    }

    default:
      break;
  }

  return {
    passed: errors.length === 0,
    gate: targetGate,
    errors,
    warnings
  };
}

/**
 * Chuyển giai đoạn sự kiện theo quy trình 10 Giai đoạn Lumina EMS
 */
async function advanceEventStage(eventId, targetStageIndex, userId, userRole, reason) {
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện');

  const currentStageIndex = event.currentStageIndex || 0;

  // Kiểm tra quyền và không nhảy cóc
  const isPrivileged = ['manager', 'admin', 'MANAGER', 'ADMIN'].includes(userRole);
  if (targetStageIndex !== currentStageIndex + 1 && !isPrivileged) {
    throw new Error(`Quy trình nghiêm ngặt: Không thể nhảy cóc từ Giai đoạn ${currentStageIndex} sang Giai đoạn ${targetStageIndex}. Cần hoàn thành tuần tự từng giai đoạn.`);
  }

  // Xác định cổng kiểm soát tương ứng của giai đoạn hiện tại
  const gateMap = {
    0: 'GATE_0_REQUEST',
    1: 'GATE_1_SCREENING',
    2: 'GATE_2_CONTRACT_DEPOSIT',
    3: 'GATE_3_DETAILED_PLAN',
    5: 'GATE_5_TICKET_LAUNCH',
    6: 'GATE_6_CHECKLIST_D7',
    7: 'GATE_7_CHECKLIST_D1',
    8: 'GATE_8_GO_NO_GO',
    9: 'GATE_9_POST_EVENT'
  };

  const currentGate = gateMap[currentStageIndex];
  if (currentGate) {
    const gateCheck = await checkEventGates(eventId, currentGate);
    if (!gateCheck.passed) {
      throw new Error(`Chưa đủ điều kiện qua Cổng Giai đoạn ${currentStageIndex} (${currentGate}):\n- ${gateCheck.errors.join('\n- ')}`);
    }
  }

  // Kiểm tra đặc biệt: Trước khi bước vào Giai đoạn 6 (Sản xuất và chuẩn bị thi công lớn), Luồng Pháp lý (Giai đoạn 4) phải ĐÃ DUYỆT
  if (targetStageIndex === 6) {
    const legalCheck = await checkEventGates(eventId, 'GATE_4_LEGAL');
    if (!legalCheck.passed) {
      throw new Error(`Không thể chuyển sang Giai đoạn 6 (Sản xuất): Bắt buộc phải có văn bản chấp thuận biểu diễn từ Giai đoạn 4 (Pháp lý) trước khi thi công lớn!`);
    }
  }

  // Cập nhật stage index & code
  const stageCodes = [
    'STAGE_0_REQUEST',
    'STAGE_1_SCREENING',
    'STAGE_2_PROPOSAL_CONTRACT',
    'STAGE_3_DETAILED_PLAN',
    'STAGE_4_LEGAL_PERMITS', // Luồng song song
    'STAGE_5_TICKET_LAUNCH',
    'STAGE_6_PRODUCTION_PREP',
    'STAGE_7_SETUP_REHEARSAL',
    'STAGE_8_EVENT_DAY',
    'STAGE_9_POST_EVENT',
    'STAGE_CLOSED'
  ];

  event.currentStageIndex = targetStageIndex;
  event.currentStageCode = stageCodes[targetStageIndex] || 'STAGE_CLOSED';

  // Đồng bộ hóa lifecycleStatus để tương thích toàn hệ thống
  const lifecycleMap = {
    0: 'DRAFT',
    1: 'FEASIBILITY_PENDING',
    2: 'APPROVAL_PENDING',
    3: 'APPROVED',
    5: 'TICKETING',
    6: 'UPCOMING',
    7: 'UPCOMING',
    8: 'LIVE',
    9: 'SETTLEMENT',
    10: 'CLOSED'
  };
  if (lifecycleMap[targetStageIndex]) {
    event.lifecycleStatus = lifecycleMap[targetStageIndex];
  }

  // Kích hoạt luồng song song 5b khi bước vào giai đoạn 5 (Mở bán)
  if (targetStageIndex === 5 && (!event.ticketingSalesStream || event.ticketingSalesStream.status === 'NOT_OPEN')) {
    event.ticketingSalesStream = event.ticketingSalesStream || {};
    event.ticketingSalesStream.status = 'ACTIVE';
    event.ticketingSalesStream.lastReportedAt = new Date();
  }

  // Đóng luồng 5b khi hoàn tất hậu kỳ (Stage 10 / Closed)
  if (targetStageIndex >= 10 && event.ticketingSalesStream) {
    event.ticketingSalesStream.status = 'CLOSED';
  }

  // Ghi nhật ký lịch sử
  event.lifecycleHistory.push({
    fromStatus: `STAGE_${currentStageIndex}`,
    toStatus: `STAGE_${targetStageIndex}`,
    changedBy: userId,
    reason: reason || `Chuyển tiến trình sang Giai đoạn ${targetStageIndex} (${event.currentStageCode})`,
    changedAt: new Date()
  });

  await event.save();

  // Ghi AuditLog
  await AuditLog.create({
    eventId: event._id,
    userId: userId || new mongoose.Types.ObjectId(),
    userName: userRole || 'Người dùng Lumina',
    userRole: userRole || 'STAFF',
    action: 'ADVANCE_EVENT_STAGE',
    entityType: 'EVENT',
    oldValue: { stageIndex: currentStageIndex },
    newValue: { stageIndex: targetStageIndex, stageCode: event.currentStageCode },
    reason: reason || `Chuyển sang Giai đoạn ${targetStageIndex} theo quy trình chuẩn`
  });

  return event;
}

/**
 * Đánh dấu Checklist D-7 (Giai đoạn 6)
 */
async function toggleChecklistD7Item(eventId, key, isDone, userId) {
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện');

  if (!event.checklistD7 || event.checklistD7.length === 0) {
    event.checklistD7 = D7_STANDARD_CHECKLIST.map(item => ({ ...item }));
  }

  const target = event.checklistD7.find(c => c.key === key);
  if (!target) {
    throw new Error(`Không tìm thấy hạng mục checklist D-7 với mã "${key}"`);
  }

  // Kết nối kiểm tra điều kiện lịch ca đủ người vào đúng D7_STAFF_DEPLOYMENT (Cổng AND trước lắp dựng)
  if (key === 'D7_STAFF_DEPLOYMENT' && isDone) {
    const CaLam = require('../models/CaLam');
    const totalShifts = await CaLam.countDocuments({ suKien: eventId });
    if (totalShifts > 0) {
      const unconfirmed = await CaLam.countDocuments({
        suKien: eventId,
        trangThai: { $in: ['nhap', 'cho_phan_hoi', 'da_moi', 'tu_choi', 'qua_han'] }
      });
      if (unconfirmed > 0) {
        throw new Error(`Cổng kiểm tra đủ người (D-7): Còn ${unconfirmed}/${totalShifts} dòng phân công chưa ở trạng thái "Đã nhận". Bắt buộc 100% dòng phải "Đã nhận" trước khi chốt lịch ca!`);
      }
    }
  }

  target.isDone = isDone;
  target.checkedBy = userId;
  target.checkedAt = new Date();

  await event.save();
  return event;
}

/**
 * Đánh dấu Checklist D-1 (Giai đoạn 7)
 */
async function toggleChecklistD1Item(eventId, key, isDone, userId, notes) {
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện');

  if (!event.dDayChecklist || event.dDayChecklist.length === 0) {
    event.dDayChecklist = D1_STANDARD_CHECKLIST.map(item => ({ ...item }));
  }

  const target = event.dDayChecklist.find(c => c.key === key);
  if (!target) {
    throw new Error(`Không tìm thấy hạng mục checklist D-1 với mã "${key}"`);
  }

  target.isDone = isDone;
  target.checkedBy = userId;
  target.checkedAt = new Date();
  if (notes) target.notes = notes;

  await event.save();
  return event;
}

/**
 * Chốt quyết định Go / No-Go ở giờ cố định (Giai đoạn 8)
 * Quy tắc 3: Quản lý (manager) là cấp duyệt duy nhất
 */
async function submitGoNoGoDecision(eventId, decision, checklistResults, userIdOrUser, notes) {
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện');

  if (!['GO', 'NO_GO'].includes(decision)) {
    throw new Error('Quyết định bắt buộc phải là "GO" hoặc "NO_GO"');
  }

  // Quy tắc 3: Quản lý là cấp duyệt duy nhất
  const User = require('../models/User');
  let actor = null;
  let actorId = null;
  if (userIdOrUser && typeof userIdOrUser === 'object' && userIdOrUser.role) {
    actor = userIdOrUser;
    actorId = actor._id || actor.id;
  } else if (userIdOrUser) {
    actorId = userIdOrUser;
    actor = await User.findById(userIdOrUser);
  }

  if (actor) {
    const role = (actor.role || '').toLowerCase();
    if (!['manager', 'bizadmin', 'admin'].includes(role)) {
      throw new Error('Chỉ Quản lý (manager) mới có quyền ra quyết định Go/No-go giờ G.');
    }
  }

  // Khởi tạo checklist nếu chưa có
  if (!event.goNoGoChecklist || event.goNoGoChecklist.length === 0) {
    event.goNoGoChecklist = GNG_STANDARD_CHECKLIST.map(item => ({ ...item }));
  }

  if (Array.isArray(checklistResults)) {
    for (const res of checklistResults) {
      const item = event.goNoGoChecklist.find(c => c.key === res.key);
      if (item) {
        item.isPassed = Boolean(res.isPassed);
        if (res.notes) item.notes = res.notes;
      }
    }
  }

  event.goNoGoDecision = {
    decision,
    decisionTime: event.goNoGoDecision?.decisionTime || '14:00',
    decidedAt: new Date(),
    decidedBy: actorId,
    notes: notes || `Chốt quyết định ${decision} lúc ${new Date().toLocaleTimeString('vi-VN')}`
  };

  await event.save();

  await AuditLog.create({
    eventId: event._id,
    actorId: actorId || new mongoose.Types.ObjectId(),
    userId: actorId || new mongoose.Types.ObjectId(),
    userName: actor?.fullname || 'Quản lý sự kiện',
    userRole: actor?.role || 'MANAGER',
    action: 'SUBMIT_GO_NO_GO',
    entity: 'EVENT',
    entityId: event._id.toString(),
    newValue: { decision, notes },
    reason: `Chốt quyết định Go/No-Go: ${decision}`
  });

  return event;
}

/**
 * Xác nhận đủ điều kiện mở bán bởi Nhân viên tổ chức (Giai đoạn 5)
 */
async function confirmOrganizerTicketLaunch(eventId, userId, confirmed = true) {
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện');

  event.organizerConfirmedLaunch = Boolean(confirmed);
  event.organizerConfirmedAt = new Date();
  event.organizerConfirmedBy = userId;

  await event.save();
  return event;
}

/**
 * Cập nhật luồng Pháp lý song song (Giai đoạn 4)
 */
async function updateLegalPermitStream(eventId, status, permitNumber, fileUrl, notes, userId) {
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện');

  event.legalStream = {
    status: status || 'IN_PROGRESS',
    permitNumber: permitNumber || event.legalStream?.permitNumber || '',
    fileUrl: fileUrl || event.legalStream?.fileUrl || '',
    notes: notes || event.legalStream?.notes || '',
    approvedAt: status === 'APPROVED' ? new Date() : event.legalStream?.approvedAt,
    approvedBy: status === 'APPROVED' ? userId : event.legalStream?.approvedBy
  };

  await event.save();
  return event;
}

/**
 * Báo cáo định kỳ luồng Bán vé và theo dõi song song (Giai đoạn 5b)
 */
async function reportTicketingSalesStream(eventId, salesData = {}, userId) {
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện');

  event.ticketingSalesStream = {
    status: salesData.status || event.ticketingSalesStream?.status || 'ACTIVE',
    ticketsSold: salesData.ticketsSold !== undefined ? salesData.ticketsSold : event.ticketsSold || 0,
    ticketsRevenue: salesData.ticketsRevenue !== undefined ? salesData.ticketsRevenue : event.actualRevenue || 0,
    refundRequestsCount: salesData.refundRequestsCount || event.ticketingSalesStream?.refundRequestsCount || 0,
    groupSalesCount: salesData.groupSalesCount || event.ticketingSalesStream?.groupSalesCount || 0,
    salesPacePercent: salesData.salesPacePercent || 0,
    slowSalesAlert: Boolean(salesData.slowSalesAlert),
    slowSalesReason: salesData.slowSalesReason || '',
    lastReportedAt: new Date(),
    lastReportedBy: userId
  };

  await event.save();
  return event;
}

/**
 * Lấy tổng quan trạng thái 10 Giai đoạn & 2 Luồng song song
 */
async function getEventStagesOverview(eventId) {
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện');

  // Đảm bảo checklist D-7 và D-1 sẵn sàng
  if (!event.checklistD7 || event.checklistD7.length === 0) {
    event.checklistD7 = D7_STANDARD_CHECKLIST.map(i => ({ ...i }));
  }
  if (!event.dDayChecklist || event.dDayChecklist.length === 0) {
    event.dDayChecklist = D1_STANDARD_CHECKLIST.map(i => ({ ...i }));
  }
  if (!event.goNoGoChecklist || event.goNoGoChecklist.length === 0) {
    event.goNoGoChecklist = GNG_STANDARD_CHECKLIST.map(i => ({ ...i }));
  }

  const currentIdx = event.currentStageIndex || 0;

  const stageResults = await Promise.all(STAGES_CONFIG.map(async (stage) => {
    let gateCheck = { passed: false, errors: [], warnings: [] };
    try {
      gateCheck = await checkEventGates(eventId, stage.gateCode);
    } catch (err) {
      gateCheck = { passed: false, errors: [err.message], warnings: [] };
    }

    const isCurrent = stage.index === currentIdx;
    const isCompleted = stage.index < currentIdx;

    return {
      index: stage.index,
      code: stage.code,
      name: stage.name,
      primaryOwnerRole: stage.primaryOwnerRole,
      primaryOwnerLabel: stage.primaryOwnerLabel,
      collaboratorsLabel: stage.collaboratorsLabel,
      gateCode: stage.gateCode,
      gateLabel: stage.gateLabel,
      isParallel: Boolean(stage.isParallel),
      parallelSpan: stage.parallelSpan || '',
      gatePassed: gateCheck.passed,
      gateErrors: gateCheck.errors || [],
      gateWarnings: gateCheck.warnings || [],
      isCurrent,
      isCompleted
    };
  }));

  return {
    currentStageIndex: currentIdx,
    currentStageCode: event.currentStageCode || 'STAGE_0_REQUEST',
    stages: stageResults,
    legalStream: event.legalStream || { status: 'NOT_STARTED' },
    ticketingSalesStream: event.ticketingSalesStream || { status: 'NOT_OPEN' },
    checklistD7: event.checklistD7 || [],
    dDayChecklist: event.dDayChecklist || [],
    goNoGoChecklist: event.goNoGoChecklist || [],
    goNoGoDecision: event.goNoGoDecision || { decision: 'PENDING', decisionTime: '14:00' },
    organizerConfirmedLaunch: Boolean(event.organizerConfirmedLaunch)
  };
}

/**
 * Chuyển trạng thái vòng đời sự kiện theo máy trạng thái nghiêm ngặt (legacy compatibility)
 */
async function transitionEventLifecycle(eventId, targetStatus, userId, userRole, reason) {
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Không tìm thấy sự kiện');

  const currentStatus = event.lifecycleStatus || 'DRAFT';

  // Định nghĩa các bước chuyển tiếp hợp lệ
  const validTransitions = {
    DRAFT: ['FEASIBILITY_PENDING', 'APPROVAL_PENDING', 'CANCELLED'],
    FEASIBILITY_PENDING: ['APPROVAL_PENDING', 'DRAFT', 'CANCELLED'],
    APPROVAL_PENDING: ['APPROVED', 'DRAFT', 'CANCELLED'],
    APPROVED: ['LOCKED', 'TICKETING', 'UPCOMING', 'CANCELLED', 'POSTPONED'],
    LOCKED: ['TICKETING', 'UPCOMING', 'CANCELLED', 'POSTPONED'],
    TICKETING: ['UPCOMING', 'CANCELLED', 'POSTPONED'],
    UPCOMING: ['LIVE', 'CANCELLED', 'POSTPONED'],
    LIVE: ['COMPLETED'],
    COMPLETED: ['SETTLEMENT'],
    SETTLEMENT: ['CLOSED'],
    CLOSED: [],
    CANCELLED: ['DRAFT'],
    POSTPONED: ['DRAFT', 'UPCOMING']
  };

  const allowed = validTransitions[currentStatus] || [];
  if (!allowed.includes(targetStatus)) {
    throw new Error(`Không thể chuyển trạng thái từ "${currentStatus}" sang "${targetStatus}"`);
  }

  // Lưu lịch sử trạng thái
  event.lifecycleStatus = targetStatus;
  event.lifecycleHistory.push({
    fromStatus: currentStatus,
    toStatus: targetStatus,
    changedBy: userId,
    reason: reason || `Chuyển trạng thái sang ${targetStatus}`,
    changedAt: new Date()
  });

  await event.save();

  // Ghi AuditLog
  await AuditLog.create({
    eventId: event._id,
    userId: userId || new mongoose.Types.ObjectId(),
    userName: userRole || 'Người dùng Lumina',
    userRole: userRole || 'STAFF',
    action: 'LIFECYCLE_TRANSITION',
    entityType: 'EVENT',
    oldValue: { status: currentStatus },
    newValue: { status: targetStatus },
    reason: reason || `Chuyển trạng thái vòng đời từ ${currentStatus} sang ${targetStatus}`
  });

  return event;
}

module.exports = {
  getTodayVietnamDate,
  validateEventDate,
  calculateDDay,
  formatDDayLabel,
  STAGES_CONFIG,
  D7_STANDARD_CHECKLIST,
  D1_STANDARD_CHECKLIST,
  GNG_STANDARD_CHECKLIST,
  seedDefaultConcertTemplates,
  generateTasksFromTemplate,
  shiftEventDate,
  calculateReadinessScore,
  checkEventGates,
  advanceEventStage,
  toggleChecklistD7Item,
  toggleChecklistD1Item,
  submitGoNoGoDecision,
  confirmOrganizerTicketLaunch,
  updateLegalPermitStream,
  reportTicketingSalesStream,
  getEventStagesOverview,
  transitionEventLifecycle
};
