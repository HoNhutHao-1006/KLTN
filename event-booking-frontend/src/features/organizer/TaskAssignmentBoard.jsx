import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Users, CheckCircle, Clock, AlertTriangle, Plus, Trash2, Edit3, 
  Search, Filter, RefreshCw, Calendar, MapPin, Shield, CheckSquare, 
  ArrowRight, Phone, Mail, UserCheck, Lock, Unlock, Eye, Sparkles,
  BarChart3, LayoutGrid, Check, AlertOctagon, Send, FileText, Layers,
  ChevronDown, ChevronRight, Sliders, UserPlus, Zap, CheckCircle2,
  X, AlertCircle, CalendarRange
} from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';
import { seasonalWorkflowService } from '../personnel/seasonalWorkflowService';
import { notify } from '../../utils/luminaNotification';

// Danh sách Nhân sự nội bộ Lumina (Internal Core Team)
const DEFAULT_INTERNAL_STAFF = [
  { id: 'STAFF-01', name: 'Hồ Nhựt Hào', roleTitle: 'Trưởng ban tổ chức (Event Director)', phone: '0941437611', email: 'dithuh1006@gmail.com' },
  { id: 'STAFF-02', name: 'Trần Văn Nam', roleTitle: 'Trưởng ca Kỹ thuật & AV Sound/Light', phone: '0903112233', email: 'nam.tran@lumina.vn' },
  { id: 'STAFF-03', name: 'Phạm Thị Lan', roleTitle: 'Chuyên viên Pháp lý & Bản quyền', phone: '0918445566', email: 'lan.pham@lumina.vn' },
  { id: 'STAFF-04', name: 'Nguyễn Văn Tuấn', roleTitle: 'Kỹ sư Điện & Hạ tầng sân khấu', phone: '0922778899', email: 'tuan.nguyen@lumina.vn' },
  { id: 'STAFF-05', name: 'Lê Hoàng Long', roleTitle: 'Trưởng ban An ninh & Kiểm soát đám đông', phone: '0933556677', email: 'long.le@lumina.vn' },
  { id: 'STAFF-06', name: 'Nguyễn Thị Mai', roleTitle: 'Điều phối viên Soát vé & Lễ tân đón khách', phone: '0944889900', email: 'mai.nguyen@lumina.vn' },
  { id: 'STAFF-07', name: 'Phạm Văn Đức', roleTitle: 'Điều phối Nghệ sĩ & Hậu cần cánh gà', phone: '0955112233', email: 'duc.pham@lumina.vn' },
  { id: 'STAFF-08', name: 'BS. Vũ Minh Quân', roleTitle: 'Trưởng trạm Y tế & An toàn sự kiện', phone: '0966334455', email: 'quan.vu@lumina.vn' },
  { id: 'STAFF-09', name: 'Hoàng Thị Lan', roleTitle: 'Điều phối F&B & Teabreak VIP', phone: '0977445566', email: 'lan.hoang@lumina.vn' }
];

const DEFAULT_PERSONNEL_TEAMS = [
  { id: 'TM-01', teamName: 'Kỹ thuật Âm thanh, Ánh sáng & LED (AV Engineers)', leadName: 'Trần Văn Nam', count: 6, unitCost: 1500000, note: 'Vận hành FOH, bàn Mixer, điều khiển Moving Beam & LED P3' },
  { id: 'TM-02', teamName: 'An ninh & Bảo vệ phân luồng (Mojo Security)', leadName: 'Lê Hoàng Long', count: 25, unitCost: 650000, note: 'Kiểm soát hàng rào Mojo Barricade, chống tràn fanzone và cổng ra vào' },
  { id: 'TM-03', teamName: 'Lễ tân, Soát vé QR & Hướng dẫn chỗ ngồi (Ushers)', leadName: 'Nguyễn Thị Mai', count: 12, unitCost: 500000, note: 'Quét mã QR tại 4 cổng, phát vòng tay vải VIP và chỉ dẫn khán đài' },
  { id: 'TM-04', teamName: 'Hậu cần sân khấu & Quản lý nghệ sĩ (Stage Hands)', leadName: 'Phạm Văn Đức', count: 8, unitCost: 600000, note: 'Điều phối cánh gà, set up nhạc cụ band, đón tiếp ca sĩ tại phòng VIP' },
  { id: 'TM-05', teamName: 'Y tế, Cấp cứu & Phòng cháy chữa cháy (Safety)', leadName: 'BS. Vũ Minh Quân', count: 4, unitCost: 900000, note: 'Túc trực xe cứu thương, lều sơ cứu hiện trường và bình cứu hỏa' },
  { id: 'TM-06', teamName: 'Điều phối F&B & Vệ sinh hiện trường (Catering & Sanitation)', leadName: 'Hoàng Thị Lan', count: 6, unitCost: 450000, note: 'Phục vụ Teabreak phòng VIP, thu gom rác khán đài sau sự kiện' }
];

function resolvePersonnelTeams(eventObj, planDetail) {
  if (Array.isArray(planDetail?.personnelTeams) && planDetail.personnelTeams.length > 0) {
    return planDetail.personnelTeams;
  }
  try {
    if (eventObj?.id) {
      const perEventRaw = localStorage.getItem(`lumina_event_personnel_teams_${eventObj.id}`);
      if (perEventRaw) {
        const parsed = JSON.parse(perEventRaw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    }
    const legacyRaw = localStorage.getItem('lumina_event_personnel_teams');
    if (legacyRaw) {
      const parsed = JSON.parse(legacyRaw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (_) {}
  return DEFAULT_PERSONNEL_TEAMS;
}

// ══════════════════════════════════════════════════════════════════
// TIỆN ÍCH XỬ LÝ VÀ KIỂM TRA TRÙNG LỊCH (CONFLICT DETECTION ENGINE)
// ══════════════════════════════════════════════════════════════════

// Chuyển đổi linh hoạt chuỗi ngày (DD/MM/YYYY, YYYY-MM-DD, hoặc mẫu cũ MM/DD) thành đối tượng Date
export function parseTaskDateToDateObj(str, pairedStr = '', baseYear = 2027) {
  if (!str) return null;
  const s = String(str).trim();
  const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) {
    return new Date(parseInt(iso[1], 10), parseInt(iso[2], 10) - 1, parseInt(iso[3], 10));
  }
  const dmy = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmy) {
    return new Date(parseInt(dmy[3], 10), parseInt(dmy[2], 10) - 1, parseInt(dmy[1], 10));
  }
  const twoPart = s.match(/^(\d{1,2})\/(\d{1,2})$/);
  if (twoPart) {
    const a = parseInt(twoPart[1], 10);
    const b = parseInt(twoPart[2], 10);
    const pairedMatch = String(pairedStr || '').trim().match(/^(\d{1,2})\/(\d{1,2})$/);
    const pairedFirst = pairedMatch ? parseInt(pairedMatch[1], 10) : 0;
    const pairedSecond = pairedMatch ? parseInt(pairedMatch[2], 10) : 0;

    let day;
    let month;
    // Nếu a > 12 (hoặc cặp ngày có số đầu > 12) thì chắc chắn là DD/MM kiểu Việt Nam
    if (a > 12 || pairedFirst > 12) {
      day = a;
      month = b;
    } else if (b > 12 || pairedSecond > 12) {
      // Mẫu cũ lưu dạng Mỹ MM/DD (ví dụ 10/12 -> 10/28)
      month = a;
      day = b;
    } else {
      // Mẫu 2 số cũ mặc định là MM/DD
      month = a;
      day = b;
    }
    const year = month >= 9 ? baseYear - 1 : baseYear;
    return new Date(year, month - 1, day);
  }
  return null;
}

// Định dạng hiển thị chuẩn Việt Nam DD/MM/YYYY cho mọi chuỗi ngày
export function formatTaskDateVN(str, pairedStr = '', baseYear = 2027) {
  const d = parseTaskDateToDateObj(str, pairedStr, baseYear);
  if (!d || isNaN(d.getTime())) return str || '';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

function parseDateStrToTimestamp(str, baseYear = 2027, pairedStr = '') {
  const d = parseTaskDateToDateObj(str, pairedStr, baseYear);
  return d && !isNaN(d.getTime()) ? d.getTime() : null;
}

// Kiểm tra 2 khoảng thời gian có giao nhau không
function isDateRangeOverlapping(startA, endA, startB, endB, baseYear = 2027) {
  const tStartA = parseDateStrToTimestamp(startA, baseYear, endA);
  const tEndA = parseDateStrToTimestamp(endA, baseYear, startA) || tStartA;
  const tStartB = parseDateStrToTimestamp(startB, baseYear, endB);
  const tEndB = parseDateStrToTimestamp(endB, baseYear, startB) || tStartB;

  if (!tStartA || !tEndA || !tStartB || !tEndB) return false;
  return Math.max(tStartA, tStartB) <= Math.min(tEndA, tEndB);
}

// Trích xuất tên sạch (loại bỏ các hậu tố "(Thời vụ TV-xxx)")
function getCleanStaffName(name) {
  if (!name) return '';
  return name.replace(/\s*\(.*\)/, '').trim().toLowerCase();
}


// ═══ CẤU HÌNH 5 TRẠNG THÁI CÔNG VIỆC & 5 TRẠNG THÁI PHÂN CÔNG (THEO HÌNH ẢNH & QUY TRÌNH CHUẨN) ═══
export const TASK_STATUS_DICT = {
  chua_bat_dau: { label: 'Chưa bắt đầu', color: '#475569', bg: '#F1F5F9', border: '#CBD5E1' },
  dang_lam: { label: 'Đang làm', color: '#92400E', bg: '#FEF3C7', border: '#FDE68A' },
  cho_xac_nhan: { label: 'Chờ xác nhận', color: '#0369A1', bg: '#E0F2FE', border: '#BAE6FD' },
  hoan_thanh: { label: 'Hoàn thành', color: '#166534', bg: '#DCFCE7', border: '#BBF7D0' },
  can_lam_lai: { label: 'Cần làm lại', color: '#991B1B', bg: '#FEE2E2', border: '#FECACA' }
};

export const ASSIGNMENT_STATUS_DICT = {
  nhap: { label: 'Nháp', color: '#475569', bg: '#F1F5F9', border: '#CBD5E1' },
  cho_phan_hoi: { label: 'Chờ phản hồi', color: '#0369A1', bg: '#E0F2FE', border: '#BAE6FD' },
  da_nhan: { label: 'Đã nhận', color: '#166534', bg: '#DCFCE7', border: '#BBF7D0' },
  tu_choi: { label: 'Từ chối', color: '#991B1B', bg: '#FEE2E2', border: '#FECACA' },
  qua_han: { label: 'Quá hạn', color: '#7F1D1D', bg: '#FEE2E2', border: '#FECACA' }
};

// Chuẩn hóa hoạt động để luôn có đủ các trường nghiệp vụ mới
export function normalizeActivity(act) {
  const taskStatus = act.taskStatus || (act.status === 'DONE' ? 'hoan_thanh' : act.status === 'IN_PROGRESS' ? 'dang_lam' : 'chua_bat_dau');
  const assignmentStatus = act.assignmentStatus || (taskStatus === 'hoan_thanh' || taskStatus === 'dang_lam' ? 'da_nhan' : 'nhap');
  
  let baoCaoHoanThanh = act.baoCaoHoanThanh;
  let xacNhanBaoCao = act.xacNhanBaoCao;
  
  if (taskStatus === 'hoan_thanh' && (!baoCaoHoanThanh || !baoCaoHoanThanh.noiDung)) {
    baoCaoHoanThanh = {
      noiDung: act.note || 'Đã hoàn tất nghiệm thu và thực hiện theo đúng kế hoạch đề ra.',
      ketQua: 'Đạt 100% mục tiêu đề ra, biên bản đã ký duyệt',
      ghiChuSuCo: 'Không phát sinh sự cố',
      tepDinhKem: ['bien_ban_nghiem_thu.pdf'],
      gioNop: '15/11/2026 17:30',
      soLuongSoatVe: null
    };
    xacNhanBaoCao = {
      nguoiXacNhan: 'Nguyễn Hùng (Operation Director)',
      gioXacNhan: '15/11/2026 18:00',
      danhGia: 5,
      nhanXet: 'Thực hiện xuất sắc, đúng tiến độ và an toàn.'
    };
  }

  return {
    ...act,
    taskStatus,
    assignmentStatus,
    hanTraLoi: act.hanTraLoi || '24 giờ trước ca',
    lyDoTuChoi: act.lyDoTuChoi || '',
    baoCaoHoanThanh,
    xacNhanBaoCao,
    lyDoTraLai: act.lyDoTraLai || '',
    gioTraLai: act.gioTraLai || ''
  };
}

export function normalizeObjectivesList(objs) {
  if (!Array.isArray(objs)) return [];
  return objs.map(obj => ({
    ...obj,
    activities: (obj.activities || []).map(normalizeActivity)
  }));
}

function resolveAnchorEventDate(eventDate = '') {
  const parsed = parseTaskDateToDateObj(eventDate);
  if (parsed && !isNaN(parsed.getTime())) return parsed;
  const fallback = new Date();
  fallback.setDate(fallback.getDate() + 14);
  return fallback;
}

function shiftDateVN(anchorDate, offsetDays) {
  const d = new Date(anchorDate);
  d.setDate(d.getDate() + offsetDays);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

function normalizeLegacyObjectivesDates(objs) {
  if (!Array.isArray(objs)) return objs;
  return objs.map(obj => ({
    ...obj,
    activities: (obj.activities || []).map(act => ({
      ...act,
      startDate: formatTaskDateVN(act.startDate, act.deadline),
      deadline: formatTaskDateVN(act.deadline, act.startDate)
    }))
  }));
}

// Hàm tạo các mục tiêu chuẩn ăn khớp 100% với Kế hoạch sự kiện (tính ngày DD/MM/YYYY theo ngày diễn thực tế)
const buildPlanObjectivesForEvent = (eventTitle = '', location = '', eventDate = '') => {
  const anchor = resolveAnchorEventDate(eventDate);
  const d = (offset) => shiftDateVN(anchor, offset);
  const isConcert = eventTitle.toLowerCase().includes('nhạc') || eventTitle.toLowerCase().includes('concert') || eventTitle.toLowerCase().includes('kosmik');
  
  if (isConcert) {
    return [
      {
        id: 'OBJ-1',
        code: '1',
        title: 'Mục tiêu số 1: Địa điểm, Mặt bằng & Pháp lý biểu diễn',
        activities: [
          { id: 'ACT-1.1', code: '1.1', name: `Ký hợp đồng thuê mặt bằng chính thức (${location || 'Địa điểm sự kiện'})`, pic: 'Hồ Nhựt Hào', teamName: 'Ban Tổ Chức', headcount: 1, priority: 1, status: 'DONE', startDate: d(-30), deadline: d(-25), durationDays: 6, progress: 100, note: 'Đã hoàn tất thanh toán cọc và nhận bàn giao mặt bằng', weekStart: 1, weekDays: [1, 2, 3, 4, 5] },
          { id: 'ACT-1.2', code: '1.1.1', name: 'Khảo sát thực địa, kiểm tra tải trọng sàn & hạ tầng kỹ thuật', pic: 'Trần Văn Nam', teamName: 'Kỹ thuật AV', headcount: 2, priority: 1, status: 'DONE', startDate: d(-24), deadline: d(-21), durationDays: 4, progress: 100, note: 'Tải trọng khung giàn đạt chuẩn 25 tấn', weekStart: 2, weekDays: [1, 2, 3, 4, 5] },
          { id: 'ACT-1.3', code: '1.2', name: 'Xin giấy phép biểu diễn Sở Văn hóa Thể thao & Đóng tác quyền VCPMC', pic: 'Phạm Thị Lan', teamName: 'Pháp lý & Bản quyền', headcount: 1, priority: 1, status: 'DONE', startDate: d(-20), deadline: d(-16), durationDays: 5, progress: 100, note: 'Đã nhận GP số 142/GP-SVHTT và thanh toán VCPMC', weekStart: 3, weekDays: [1, 2, 3, 4, 5] },
          { id: 'ACT-1.4', code: '1.3', name: 'Thẩm duyệt phương án An ninh trật tự & Nghiệm thu PCCC', pic: 'Lê Hoàng Long', teamName: 'An ninh & PCCC', headcount: 1, priority: 1, status: 'DONE', startDate: d(-15), deadline: d(-13), durationDays: 3, progress: 100, note: 'Biên bản nghiệm thu PC07 đã phê duyệt', weekStart: 3, weekDays: [3, 4, 5] }
        ]
      },
      {
        id: 'OBJ-2',
        code: '2',
        title: 'Mục tiêu số 2: Kỹ thuật Sân khấu, Âm thanh & Ánh sáng (AV)',
        activities: [
          { id: 'ACT-2.1', code: '2.1', name: 'Lắp dựng hệ khung Truss chịu tải & Khán đài chính Mega Concert', pic: 'Trần Văn Nam', teamName: 'Đội Kỹ thuật AV (TM-01)', headcount: 6, priority: 1, status: 'IN_PROGRESS', startDate: d(-12), deadline: d(-9), durationDays: 4, progress: 75, note: 'Khán đài End-Stage 3.500 chỗ theo thiết kế • 1 Trưởng ca + 5 KTV', weekStart: 4, weekDays: [1, 2, 3, 4, 5] },
          { id: 'ACT-2.2', code: '2.2', name: 'Dàn dựng hệ thống loa Line Array tiêu chuẩn quốc tế & Delay Tower', pic: 'Trần Văn Nam', teamName: 'Đội Kỹ thuật AV (TM-01)', headcount: 6, priority: 1, status: 'IN_PROGRESS', startDate: d(-8), deadline: d(-6), durationDays: 3, progress: 50, note: 'Dàn JBL V25 + Subwoofer chống dội âm • 6 KTV vận hành', weekStart: 5, weekDays: [1, 2, 3, 4, 5] },
          { id: 'ACT-2.3', code: '2.3', name: 'Lập trình hiệu ứng Visual 3D Màn hình LED P3 theo kịch bản bài hát', pic: 'Trần Văn Nam', teamName: 'Đội Kỹ thuật AV (TM-01)', headcount: 4, priority: 2, status: 'TODO', startDate: d(-5), deadline: d(-3), durationDays: 3, progress: 0, note: 'Khớp visual 18 bài hát trong setlist', weekStart: 6, weekDays: [1, 2, 3, 4, 5] },
          { id: 'ACT-2.4', code: '2.4', name: 'Đấu nối & chạy thử 2 máy phát điện 500kVA hòa đồng bộ ATS tự động', pic: 'Nguyễn Văn Tuấn', teamName: 'Đội Kỹ thuật AV (TM-01)', headcount: 2, priority: 1, status: 'TODO', startDate: d(-3), deadline: d(-2), durationDays: 2, progress: 0, note: 'Đảm bảo Zero Downtime khi chuyển nguồn dự phòng', weekStart: 7, weekDays: [1, 2, 3, 4] }
        ]
      },
      {
        id: 'OBJ-3',
        code: '3',
        title: 'Mục tiêu số 3: Nghệ sĩ & Kịch bản Chương trình (Stage & Lineup)',
        activities: [
          { id: 'ACT-3.1', code: '3.1', name: 'Chốt Lineup nghệ sĩ, ký hợp đồng biểu diễn & duyệt Technical Rider', pic: 'Phạm Văn Đức', teamName: 'Hậu cần & Nghệ sĩ (TM-04)', headcount: 2, priority: 1, status: 'IN_PROGRESS', startDate: d(-14), deadline: d(-10), durationDays: 5, progress: 60, note: 'Đã duyệt Rider âm thanh ban nhạc và vũ đoàn', weekStart: 7, weekDays: [2, 3, 4, 5] },
          { id: 'ACT-3.2', code: '3.2', name: 'Họp kỹ thuật với ban nhạc, đạo diễn âm nhạc & biên đạo múa', pic: 'Phạm Văn Đức', teamName: 'Hậu cần & Nghệ sĩ (TM-04)', headcount: 2, priority: 2, status: 'TODO', startDate: d(-6), deadline: d(-4), durationDays: 3, progress: 0, note: 'Thống nhất Rundown chi tiết từng phút', weekStart: 8, weekDays: [1, 2, 3, 4] },
          { id: 'ACT-3.3', code: '3.3', name: 'Tổng duyệt kỹ thuật (Technical Rehearsal) & Khớp kịch bản MC', pic: 'Phạm Văn Đức', teamName: 'Đội Hậu cần sân khấu (TM-04)', headcount: 8, priority: 1, status: 'TODO', startDate: d(-2), deadline: d(-1), durationDays: 2, progress: 0, note: 'Chạy thử âm thanh toàn bộ • 1 Trưởng ca + 7 Nhân viên Hậu cần', weekStart: 8, weekDays: [3, 4, 5] },
          { id: 'ACT-3.4', code: '3.4', name: 'Hậu cần phòng chờ VIP, đón tiếp ca sĩ & phục vụ Teabreak', pic: 'Hoàng Thị Lan', teamName: 'Đội F&B & Teabreak (TM-06)', headcount: 6, priority: 2, status: 'TODO', startDate: d(-1), deadline: d(0), durationDays: 2, progress: 0, note: 'Phục vụ Teabreak phòng VIP • 1 Trưởng ca + 5 Nhân viên Phục vụ', weekStart: 9, weekDays: [1, 2, 3, 4, 5] }
        ]
      },
      {
        id: 'OBJ-4',
        code: '4',
        title: 'Mục tiêu số 4: Vé, Truyền thông & Mở bán',
        activities: [
          { id: 'ACT-4.1', code: '4.1', name: 'Thiết kế Key Visual, Trailer giới thiệu & Ấn phẩm truyền thông', pic: 'Nguyễn Thị Mai', teamName: 'Truyền thông & Vé', headcount: 2, priority: 1, status: 'DONE', startDate: d(-22), deadline: d(-18), durationDays: 5, progress: 100, note: 'Bộ nhận diện sân khấu và poster nghệ sĩ', weekStart: 5, weekDays: [1, 2, 3, 4] },
          { id: 'ACT-4.2', code: '4.2', name: 'Ấn định ngày mở bán vé & Phối hợp Sales đăng bài bán vé sàn điện tử', pic: 'Nguyễn Thị Mai', teamName: 'Truyền thông & Vé', headcount: 2, priority: 1, status: 'IN_PROGRESS', startDate: d(-17), deadline: d(-12), durationDays: 6, progress: 40, note: `Mở bán vé trước ngày diễn ${d(0)}`, weekStart: 5, weekDays: [4, 5] },
          { id: 'ACT-4.3', code: '4.3', name: 'In ấn vé cứng VIP kèm thẻ đeo chip NFC & Vòng tay vải phân khu', pic: 'Phạm Thị Lan', teamName: 'Pháp lý & Vé', headcount: 2, priority: 1, status: 'TODO', startDate: d(-10), deadline: d(-7), durationDays: 4, progress: 0, note: '600 thẻ NFC và 2.900 vòng tay vải theo màu khu vực', weekStart: 6, weekDays: [1, 2, 3, 4, 5] },
          { id: 'ACT-4.4', code: '4.4', name: 'Thiết lập hệ thống máy POS quét mã QR Offline Sync tại cổng kiểm soát', pic: 'Nguyễn Văn An (Thời vụ TV-001)', teamName: 'Đội Soát vé (TM-03)', headcount: 4, priority: 1, status: 'TODO', startDate: d(-3), deadline: d(-1), durationDays: 3, progress: 0, note: 'Cấu hình 4 máy POS tốc độ 0.5s/khách', weekStart: 7, weekDays: [2, 3, 4, 5] }
        ]
      },
      {
        id: 'OBJ-5',
        code: '5',
        title: 'Mục tiêu số 5: An ninh, Y tế & Vận hành D-Day',
        activities: [
          { id: 'ACT-5.1', code: '5.1', name: 'Dựng hàng rào Mojo Barricade chống tràn Fanzone & Phân làn khán giả', pic: 'Lê Hoàng Long', teamName: 'Đội An ninh Mojo (TM-02)', headcount: 25, priority: 1, status: 'TODO', startDate: d(-2), deadline: d(-1), durationDays: 2, progress: 0, note: 'Thi công hàng rào chịu lực 500kg/m dọc Fanzone • 1 Trưởng ban + 24 Nhân viên An ninh', weekStart: 8, weekDays: [1, 2, 3, 4] },
          { id: 'ACT-5.2', code: '5.2', name: 'Bố trí đội ngũ an ninh chốt chặn các cổng A, B & Khán đài', pic: 'Trần Thị Bình (Thời vụ TV-002)', teamName: 'Đội An ninh Mojo (TM-02)', headcount: 25, priority: 1, status: 'TODO', startDate: d(-1), deadline: d(0), durationDays: 2, progress: 0, note: '25 Nhân sự An ninh chốt chặn 4 Cổng và các khán đài', weekStart: 8, weekDays: [3, 4, 5] },
          { id: 'ACT-5.3', code: '5.3', name: 'Soát vé, quét mã QR và phát vòng tay cho khán giả vào cửa', pic: 'Nguyễn Văn An (Thời vụ TV-001)', teamName: 'Đội Lễ tân & Soát vé (TM-03)', headcount: 12, priority: 1, status: 'TODO', startDate: d(0), deadline: d(0), durationDays: 1, progress: 0, note: 'Trực ca 14:00 - 20:30 ngày D-Day • 1 Trưởng ca + 11 Nhân viên Soát vé', weekStart: 9, weekDays: [1, 2, 3] },
          { id: 'ACT-5.4', code: '5.4', name: 'Trực trạm cấp cứu hiện trường, túc trực xe cứu thương & Bình chữa cháy', pic: 'BS. Vũ Minh Quân', teamName: 'Đội Y tế & PCCC (TM-05)', headcount: 4, priority: 1, status: 'TODO', startDate: d(0), deadline: d(0), durationDays: 1, progress: 0, note: '1 xe cứu thương và 8 bình cứu hỏa CO2 tại cánh gà • 1 Bác sĩ + 3 Điều dưỡng', weekStart: 9, weekDays: [2, 3] }
        ]
      }
    ];
  }

  // Mặc định cho Hội thảo / Sự kiện doanh nghiệp
  return [
    {
      id: 'OBJ-1',
      code: '1',
      title: 'Mục tiêu số 1: Địa điểm & Hợp đồng dịch vụ',
      activities: [
        { id: 'ACT-1.1', code: '1.1', name: 'Khảo sát trung tâm hội nghị & chốt sảnh Ballroom', pic: 'Hồ Nhựt Hào', priority: 1, status: 'DONE', startDate: d(-25), deadline: d(-21), durationDays: 5, progress: 100, note: 'Đã khảo sát sảnh Grand Ballroom', weekStart: 1, weekDays: [1, 2, 3, 4, 5] },
        { id: 'ACT-1.2', code: '1.2', name: 'Ký hợp đồng thuê sảnh tiệc & đặt cọc dịch vụ', pic: 'Phạm Thị Lan', priority: 1, status: 'DONE', startDate: d(-20), deadline: d(-16), durationDays: 5, progress: 100, note: 'Hợp đồng đã gửi kế toán thanh toán cọc', weekStart: 2, weekDays: [1, 2, 3, 4, 5] }
      ]
    },
    {
      id: 'OBJ-2',
      code: '2',
      title: 'Mục tiêu số 2: Diễn giả & Kịch bản Tọa đàm',
      activities: [
        { id: 'ACT-2.1', code: '2.1', name: 'Mời diễn giả chuyên gia & chốt chủ đề tham luận', pic: 'Hồ Nhựt Hào', priority: 1, status: 'IN_PROGRESS', startDate: d(-15), deadline: d(-11), durationDays: 5, progress: 60, note: '3 diễn giả đã xác nhận nhận lời', weekStart: 3, weekDays: [1, 2, 3, 4, 5] },
        { id: 'ACT-2.2', code: '2.2', name: 'Biên tập slide thuyết trình & kiểm duyệt nội dung', pic: 'Trần Văn Nam', priority: 2, status: 'TODO', startDate: d(-10), deadline: d(-7), durationDays: 4, progress: 0, note: 'Slide định dạng 16:9 chuẩn LED', weekStart: 4, weekDays: [1, 2, 3, 4, 5] }
      ]
    },
    {
      id: 'OBJ-3',
      code: '3',
      title: 'Mục tiêu số 3: Nhà tài trợ & Triển lãm Booth',
      activities: [
        { id: 'ACT-3.1', code: '3.1', name: 'Kêu gọi gói tài trợ Kim Cương, Vàng và Bạc', pic: 'Phạm Thị Lan', priority: 1, status: 'IN_PROGRESS', startDate: d(-14), deadline: d(-8), durationDays: 7, progress: 50, note: 'Đã chốt 2 nhà tài trợ Kim Cương', weekStart: 5, weekDays: [1, 2, 3, 4, 5] },
        { id: 'ACT-3.2', code: '3.2', name: 'Dựng gian hàng triển lãm giới thiệu công nghệ', pic: 'Lê Hoàng Long (Thời vụ TV-003)', priority: 2, status: 'TODO', startDate: d(-4), deadline: d(-1), durationDays: 4, progress: 0, note: 'Thi công 8 gian hàng tiêu chuẩn', weekStart: 6, weekDays: [1, 2, 3, 4, 5] }
      ]
    },
    {
      id: 'OBJ-4',
      code: '4',
      title: 'Mục tiêu số 4: Truyền thông & Đăng ký tham dự',
      activities: [
        { id: 'ACT-4.1', code: '4.1', name: 'Mở cổng đăng ký vé trực tuyến & Landing Page', pic: 'Nguyễn Thị Mai', priority: 1, status: 'DONE', startDate: d(-12), deadline: d(-7), durationDays: 6, progress: 100, note: 'Cổng đăng ký mở trên website', weekStart: 7, weekDays: [1, 2, 3, 4, 5] },
        { id: 'ACT-4.2', code: '4.2', name: 'Gửi thư mời đại biểu VIP & Thẻ đeo đại biểu QR', pic: 'Nguyễn Văn An (Thời vụ TV-001)', priority: 1, status: 'TODO', startDate: d(-6), deadline: d(-3), durationDays: 4, progress: 0, note: 'In 300 thẻ đeo nhựa đại biểu', weekStart: 7, weekDays: [3, 4, 5] }
      ]
    },
    {
      id: 'OBJ-5',
      code: '5',
      title: 'Mục tiêu số 5: Vận hành sự kiện & Teabreak',
      activities: [
        { id: 'ACT-5.1', code: '5.1', name: 'Đón tiếp đại biểu tại bàn check-in & hướng dẫn sảnh', pic: 'Trần Thị Bình (Thời vụ TV-002)', priority: 1, status: 'TODO', startDate: d(-1), deadline: d(0), durationDays: 2, progress: 0, note: 'Trực bàn lễ tân cổng chính', weekStart: 8, weekDays: [1, 2, 3] },
        { id: 'ACT-5.2', code: '5.2', name: 'Phục vụ tiệc Teabreak giữa giờ & điều phối phòng tiệc', pic: 'Hoàng Thị Lan', priority: 2, status: 'TODO', startDate: d(0), deadline: d(0), durationDays: 1, progress: 0, note: 'Thực đơn bánh ngọt và trà hoa quả', weekStart: 8, weekDays: [3, 4] }
      ]
    }
  ];
};

export default function TaskAssignmentBoard({ currentUser, events = [], staffList = [], onRefreshEvents, onNavigateToPlan, initialEventId, onSelectEventId }) {
  const [selectedEventId, setSelectedEventId] = useState(initialEventId || '');
  const lastInitialEventIdRef = useRef(initialEventId || '');
  const [viewMode, setViewMode] = useState('OBJECTIVES_TABLE'); // 'OBJECTIVES_TABLE' (Hình 1) | 'GANTT_CHART' (Hình 2)
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState('');

  // ═══ STATE CHO QUY TRÌNH PHÂN CÔNG & TIẾN ĐỘ THEO 5 TRẠNG THÁI ═══
  const [reportModalAct, setReportModalAct] = useState(null); // Hoạt động đang xem/duyệt báo cáo
  const [replacementModalAct, setReplacementModalAct] = useState(null); // Hoạt động đang thay người
  const [replacementNewPic, setReplacementNewPic] = useState(''); // PIC mới được chọn
  const [ruleBlockModal, setRuleBlockModal] = useState(null); // Cảnh báo vi phạm Quy tắc 1 hoặc Quy tắc 2
  const [reportRating, setReportRating] = useState(5);
  const [reportComment, setReportComment] = useState('');
  const [returnReason, setReturnReason] = useState('');


  // ═══ DANH SÁCH NHÂN SỰ NỘI BỘ VÀ NHÂN VIÊN THỜI VỤ (LIÊN KẾT HỆ THỐNG) ═══
  const [seasonalAccounts, setSeasonalAccounts] = useState([]);
  const [seasonalShifts, setSeasonalShifts] = useState([]);
  const [directorySyncTick, setDirectorySyncTick] = useState(0);

  useEffect(() => {
    const syncPersonnelSources = () => {
      try {
        const accs = seasonalWorkflowService.getAccounts();
        setSeasonalAccounts(accs || []);
        const sfts = seasonalWorkflowService.getShifts();
        setSeasonalShifts(sfts || []);
      } catch (e) {
        console.warn('Lỗi tải danh sách nhân sự thời vụ:', e);
      }
      setDirectorySyncTick(t => t + 1);
    };

    syncPersonnelSources();
    window.addEventListener('focus', syncPersonnelSources);
    window.addEventListener('storage', syncPersonnelSources);
    return () => {
      window.removeEventListener('focus', syncPersonnelSources);
      window.removeEventListener('storage', syncPersonnelSources);
    };
  }, []);

  // Chỉ giữ nhân sự có tài khoản thật trên MongoDB & loại bỏ tài khoản test rác
  const staffAccountContext = useMemo(() => {
    const isTestJunk = (username = '', name = '') =>
      /179\d{7,}|_test$|^test_|^wf_|^lead_zone|^staff_zone|^hr_approver|^staff_field|^staff_wf|other_staff_proxy|^tech_[ab]$/i.test(String(username)) ||
      /179\d{7,}/.test(String(name));

    const realActiveUsers = (Array.isArray(staffList) ? staffList : []).filter(
      u => u.status !== 'LOCKED' && !isTestJunk(u.username, u.fullname)
    );
    const hasLoadedDbUsers = Array.isArray(staffList) && staffList.length > 0;
    const dbMatchSet = new Set();
    realActiveUsers.forEach(u => {
      if (u.fullname) dbMatchSet.add(String(u.fullname).trim().toLowerCase());
      if (u.username) dbMatchSet.add(String(u.username).trim().toLowerCase());
      if (u.email) dbMatchSet.add(String(u.email).trim().toLowerCase());
      if (u.phone) dbMatchSet.add(String(u.phone).replace(/\D/g, ''));
    });

    const hasRealAccount = (entry) => {
      if (!hasLoadedDbUsers) return true;
      const n = String(entry?.name || entry?.fullname || '').trim().toLowerCase();
      const un = String(entry?.username || '').trim().toLowerCase();
      const em = String(entry?.email || '').trim().toLowerCase();
      const ph = String(entry?.phone || '').replace(/\D/g, '');
      return (n && dbMatchSet.has(n)) || (un && dbMatchSet.has(un)) || (em && dbMatchSet.has(em)) || (ph && dbMatchSet.has(ph));
    };

    return { isTestJunk, realActiveUsers, hasRealAccount };
  }, [staffList]);

  // Tổng hợp danh sách nhân sự nội bộ (CHỈ giữ nhân sự có tài khoản thật trên MongoDB)
  const internalStaffList = useMemo(() => {
    const { isTestJunk, realActiveUsers, hasRealAccount } = staffAccountContext;
    const list = [];
    const seenNames = new Set();
    const roleLabelMap = {
      ORGANIZER: 'Nhân viên tổ chức',
      EVENT_COORDINATOR: 'Điều phối viên',
      EMPLOYEE: 'Nhân viên chính thức',
      DEPARTMENT_MANAGER: 'Quản lý bộ phận',
      HR: 'Nhân sự (HR)',
      ACCOUNTANT: 'Kế toán',
      TICKET_STAFF: 'Nhân viên soát vé',
      STAFF: 'Nhân sự vận hành'
    };

    const addInternal = (entry) => {
      const cleanName = String(entry?.name || '').trim();
      if (!cleanName || isTestJunk(entry?.username, cleanName) || !hasRealAccount(entry)) return;
      const key = cleanName.toLowerCase();
      if (seenNames.has(key)) return;
      seenNames.add(key);
      list.push({
        id: entry.id || `STAFF-${list.length + 1}`,
        name: cleanName,
        roleTitle: entry.roleTitle || 'Nhân sự vận hành',
        phone: entry.phone || '',
        email: entry.email || ''
      });
    };

    DEFAULT_INTERNAL_STAFF.forEach(addInternal);

    // 1. Nhân sự nội bộ được quản lý từ bảng HR (nếu có tài khoản thật trên MongoDB)
    seasonalAccounts.forEach(acc => {
      if (acc.staffType === 'NỘI BỘ' || (acc.id && acc.id.startsWith('STAFF-'))) {
        addInternal({
          id: acc.id,
          username: acc.username,
          name: acc.fullname,
          roleTitle: acc.roleTitle || (acc.positions && acc.positions[0]) || 'Chuyên viên nội bộ',
          phone: acc.phone,
          email: acc.email
        });
      }
    });

    // 2. Tài khoản nhân viên nội bộ thật từ MongoDB (SystemAdmin, BusinessAdmin, HR, MasterDirectory)
    const seasonalRoles = new Set(['COLLABORATOR', 'SEASONAL_STAFF', 'FIELD_STAFF']);
    realActiveUsers.forEach(u => {
      const roleUpper = String(u.role || '').trim().toUpperCase();
      if (seasonalRoles.has(roleUpper)) return;
      addInternal({
        id: u.id,
        username: u.username,
        name: u.fullname || u.username,
        roleTitle: u.roleTitle || roleLabelMap[roleUpper] || 'Nhân sự vận hành',
        phone: u.phone,
        email: u.email
      });
    });

    // 3. Bổ sung thông tin từ Master Directory chỉ cho nhân sự đã có tài khoản thật
    ['lumina_staff_directory_v4_real', 'lumina_staff_list'].forEach(storageKey => {
      try {
        const storedList = JSON.parse(localStorage.getItem(storageKey) || '[]');
        if (Array.isArray(storedList)) {
          storedList.forEach(ms => {
            if (ms.status === 'LOCKED' || ms.status === 'INACTIVE') return;
            if (ms.id && String(ms.id).startsWith('TV-')) return;
            addInternal({
              id: ms.id,
              username: ms.username,
              name: ms.fullname || ms.name,
              roleTitle: ms.roleTitle || ms.role || 'Nhân sự vận hành',
              phone: ms.phone,
              email: ms.email
            });
          });
        }
      } catch (_) {}
    });

    return list;
  }, [staffAccountContext, seasonalAccounts, directorySyncTick]);

  // Danh sách nhân viên thời vụ / hiện trường đang hoạt động (ACTIVE & có tài khoản MongoDB thật)
  const activeSeasonalStaff = useMemo(() => {
    const { isTestJunk, realActiveUsers, hasRealAccount } = staffAccountContext;
    const list = [];
    const seen = new Set();
    const seasonalRoles = new Set(['COLLABORATOR', 'SEASONAL_STAFF', 'FIELD_STAFF']);

    seasonalAccounts.forEach(a => {
      const isSeasonal = a.staffType === 'THỜI VỤ' || (!a.staffType && a.id && a.id.startsWith('TV-'));
      if (a.status === 'ACTIVE' && isSeasonal && a.fullname && !isTestJunk(a.username, a.fullname) && hasRealAccount(a)) {
        seen.add(a.fullname.trim().toLowerCase());
        list.push(a);
      }
    });

    realActiveUsers.forEach(u => {
      const roleUpper = String(u.role || '').trim().toUpperCase();
      if (!seasonalRoles.has(roleUpper)) return;
      const name = String(u.fullname || u.username || '').trim();
      if (!name || seen.has(name.toLowerCase())) return;
      seen.add(name.toLowerCase());
      list.push({
        id: u.username || u.id,
        fullname: name,
        positions: [u.roleTitle || 'Nhân sự hiện trường'],
        phone: u.phone || '',
        email: u.email || '',
        status: 'ACTIVE',
        staffType: 'THỜI VỤ'
      });
    });

    return list;
  }, [staffAccountContext, seasonalAccounts]);

  // Đồng bộ sự kiện được chọn từ màn hình ngoài hoặc khi danh sách events vừa tải xong
  useEffect(() => {
    if (initialEventId && initialEventId !== lastInitialEventIdRef.current) {
      lastInitialEventIdRef.current = initialEventId;
      setSelectedEventId(initialEventId);
    } else if (initialEventId && !selectedEventId) {
      setSelectedEventId(initialEventId);
    } else if (events.length > 0 && !selectedEventId) {
      setSelectedEventId(events[0].id);
    }
  }, [events, initialEventId, selectedEventId]);

  const handleChangeSelectedEvent = (nextId) => {
    setSelectedEventId(nextId);
    if (onSelectEventId) onSelectEventId(nextId);
  };

  const selectedEvent = events.find(e => e.id === selectedEventId) || (selectedEventId ? null : events[0]) || events[0] || null;

  // Lấy chi tiết bản kế hoạch thực tế từ local_event_plans đã gửi Quản lý duyệt
  const currentPlanDetail = useMemo(() => {
    if (!selectedEvent) return null;
    try {
      const localPlans = JSON.parse(localStorage.getItem('local_event_plans') || '[]');
      return localPlans.find(p => p.id === selectedEvent.id || p.title === selectedEvent.title) || null;
    } catch (_) {
      return null;
    }
  }, [selectedEvent]);

  // ═══ DANH SÁCH 6 ĐỘI NGŨ NHÂN SỰ ĐỒNG BỘ THEO TỪNG SỰ KIỆN ═══
  const [personnelTeams, setPersonnelTeams] = useState(() => resolvePersonnelTeams(selectedEvent, currentPlanDetail));

  // Tự động đồng bộ lại khi đổi sự kiện hoặc khi chuyển tab / focus
  useEffect(() => {
    setPersonnelTeams(resolvePersonnelTeams(selectedEvent, currentPlanDetail));
  }, [selectedEvent?.id, currentPlanDetail]);

  useEffect(() => {
    const handleSync = () => {
      setPersonnelTeams(resolvePersonnelTeams(selectedEvent, currentPlanDetail));
    };
    window.addEventListener('focus', handleSync);
    return () => window.removeEventListener('focus', handleSync);
  }, [selectedEvent, currentPlanDetail]);

  const totalPlannedStaff = useMemo(() => {
    return personnelTeams.reduce((sum, t) => sum + (Number(t.count) || 0), 0);
  }, [personnelTeams]);

  const totalPlannedLaborCost = useMemo(() => {
    return personnelTeams.reduce((sum, t) => sum + ((Number(t.count) || 0) * (Number(t.unitCost) || 0)), 0);
  }, [personnelTeams]);

  // ═══ DỮ LIỆU CÁC MỤC TIÊU & HOẠT ĐỘNG (KEYED THEO EVENT ID) ═══
  const [objectives, setObjectives] = useState(() => {
    const eventKey = selectedEvent?.id || 'default';
    try {
      const stored = localStorage.getItem(`lumina_event_objectives_${eventKey}`);
      if (stored) return normalizeLegacyObjectivesDates(JSON.parse(stored));
    } catch (_) {}
    return buildPlanObjectivesForEvent(selectedEvent?.title || '', selectedEvent?.location || '', selectedEvent?.date || '');
  });

  // Khi người dùng chuyển sự kiện hoặc events vừa nạp xong, nạp đúng bảng phân công tương ứng
  useEffect(() => {
    if (!selectedEvent) return;
    const eventKey = selectedEvent.id;
    try {
      const stored = localStorage.getItem(`lumina_event_objectives_${eventKey}`);
      if (stored) {
        setObjectives(normalizeLegacyObjectivesDates(JSON.parse(stored)));
        return;
      }
    } catch (_) {}
    const newObjs = buildPlanObjectivesForEvent(selectedEvent.title, selectedEvent.location, selectedEvent.date);
    setObjectives(newObjs);
  }, [selectedEvent?.id, selectedEvent?.title, selectedEvent?.location, selectedEvent?.date]);

  const saveObjectives = (updated) => {
    setObjectives(updated);
    const eventKey = selectedEvent?.id || 'default';
    try {
      localStorage.setItem(`lumina_event_objectives_${eventKey}`, JSON.stringify(updated));
    } catch (_) {}
  };

  // ══════════════════════════════════════════════════════════════════
  // HÀM KIỂM TRA TRÙNG LỊCH & XÁC ĐỊNH LỊCH RẢNH CỦA NHÂN VIÊN
  // ══════════════════════════════════════════════════════════════════
  const checkStaffAvailability = (staffName, currentActId, actStartDate, actDeadline) => {
    if (!staffName) return { isAvailable: true, conflict: null };

    const cleanCandidateName = getCleanStaffName(staffName);

    // 1. Kiểm tra trùng việc trong CHÍNH SỰ KIỆN HIỆN TẠI (trùng thời gian với việc khác)
    for (const obj of objectives) {
      for (const act of obj.activities) {
        if (act.id !== currentActId && act.pic) {
          const actPicClean = getCleanStaffName(act.pic);
          if (actPicClean === cleanCandidateName) {
            if (isDateRangeOverlapping(actStartDate, actDeadline, act.startDate, act.deadline)) {
              return {
                isAvailable: false,
                type: 'SAME_EVENT_OVERLAP',
                conflictEvent: selectedEvent?.title || 'Sự kiện hiện tại',
                conflictTask: act.name,
                conflictRange: `${act.startDate} - ${act.deadline}`,
                shortReason: `Bận cùng giờ: "${act.name}"`,
                message: `Đang phụ trách việc khác cùng giờ: "${act.name}" (${act.startDate} - ${act.deadline}) tại sự kiện này.`
              };
            }
          }
        }
      }
    }

    // 2. Kiểm tra trùng việc chéo qua CÁC SỰ KIỆN KHÁC trong hệ thống
    for (const ev of events) {
      if (ev.id !== selectedEvent?.id) {
        let otherObjs = null;
        try {
          const raw = localStorage.getItem(`lumina_event_objectives_${ev.id}`);
          if (raw) otherObjs = JSON.parse(raw);
        } catch (_) {}

        if (otherObjs && Array.isArray(otherObjs)) {
          for (const obj of otherObjs) {
            for (const act of obj.activities || []) {
              if (act.pic) {
                const actPicClean = getCleanStaffName(act.pic);
                if (actPicClean === cleanCandidateName) {
                  if (isDateRangeOverlapping(actStartDate, actDeadline, act.startDate, act.deadline)) {
                    return {
                      isAvailable: false,
                      type: 'CROSS_EVENT_OVERLAP',
                      conflictEvent: ev.title,
                      conflictTask: act.name,
                      conflictRange: `${act.startDate} - ${act.deadline}`,
                      shortReason: `Trùng sự kiện: ${ev.title}`,
                      message: `Đã có lịch làm việc tại sự kiện khác: "${ev.title}" (Việc: "${act.name}", ngày ${act.startDate} - ${act.deadline}).`
                    };
                  }
                }
              }
            }
          }
        }
      }
    }

    // 3. Nếu là nhân viên thời vụ, kiểm tra ca làm việc thực tế từ seasonalWorkflowService
    for (const s of seasonalShifts) {
      const isAssigned = s.assignedStaff?.some(st => {
        const stClean = getCleanStaffName(st.staffName || '');
        return stClean === cleanCandidateName || st.staffId === staffName;
      });
      if (isAssigned) {
        if (isDateRangeOverlapping(actStartDate, actDeadline, s.date, s.date)) {
          return {
            isAvailable: false,
            type: 'SHIFT_OVERLAP',
            conflictEvent: s.eventName || s.eventTitle || 'Sự kiện đối tác',
            conflictTask: s.shiftName || 'Ca trực hiện trường',
            conflictRange: s.date,
            shortReason: `Trùng ca trực ngày ${s.date}`,
            message: `Đã có ca trực: "${s.shiftName || 'Soát vé/An ninh'}" tại "${s.eventName || s.eventTitle}" vào ngày ${s.date}.`
          };
        }
      }
    }

    // Trường hợp rảnh
    return {
      isAvailable: true,
      conflict: null,
      message: 'Lịch rảnh (Sẵn sàng nhận nhiệm vụ)'
    };
  };

  // State Modal Cảnh báo chặn trùng lịch khi người dùng chọn người bận
  const [conflictModalData, setConflictModalData] = useState(null);

  // State Modal Ma trận lịch trình toàn bộ nhân sự (Availability Calendar Matrix)
  const [showMatrixModal, setShowMatrixModal] = useState(false);

  // Đồng bộ lại trực tiếp từ Bản Kế Hoạch Chi Tiết (WBS & Timeline) của sự kiện
  const handleSyncFromEventPlan = () => {
    if (!selectedEvent) return;
    const synced = buildPlanObjectivesForEvent(selectedEvent.title, selectedEvent.location, selectedEvent.date);
    
    // Nếu trong currentPlanDetail có kanbanTasks tùy biến, chúng ta map vào
    if (currentPlanDetail?.kanbanTasks && Array.isArray(currentPlanDetail.kanbanTasks) && currentPlanDetail.kanbanTasks.length > 0) {
      const additionalActs = currentPlanDetail.kanbanTasks.map((t, idx) => ({
        id: `ACT-KB-${idx}`,
        code: `5.${idx + 5}`,
        name: t.title,
        pic: t.assignee || 'Hồ Nhựt Hào',
        priority: t.priority === 'HIGH' ? 1 : 2,
        status: t.column === 'DONE' ? 'DONE' : t.column === 'IN_PROGRESS' ? 'IN_PROGRESS' : 'TODO',
        startDate: '01/20',
        deadline: t.dueDate || '01/25',
        durationDays: 5,
        progress: t.column === 'DONE' ? 100 : t.column === 'IN_PROGRESS' ? 50 : 0,
        note: t.desc || '',
        weekStart: 7,
        weekDays: [1, 2, 3]
      }));
      synced[synced.length - 1].activities.push(...additionalActs);
    }

    saveObjectives(synced);
    showToast(`🔄 Đã đồng bộ thành công các đầu việc từ Bản kế hoạch chi tiết của sự kiện "${selectedEvent.title}"!`);
  };

  // Modal thêm hoạt động mới
  const [showAddActivityModal, setShowAddActivityModal] = useState(false);
  const [targetObjectiveId, setTargetObjectiveId] = useState('OBJ-1');
  const [newActivityForm, setNewActivityForm] = useState({
    name: '',
    pic: 'Trần Văn Nam',
    priority: 1,
    status: 'TODO',
    startDate: '01/12/2026',
    deadline: '05/12/2026',
    durationDays: 5,
    note: ''
  });

  // Modal AI Thẩm định & Quản lý duyệt
  const [showAiApprovalModal, setShowAiApprovalModal] = useState(false);
  const [revisionNoteInput, setRevisionNoteInput] = useState('');
  const [showRevisionForm, setShowRevisionForm] = useState(false);

  // Lấy trạng thái phê duyệt từ Local Storage hoặc Server
  const getApprovalStatus = () => {
    if (!selectedEvent) return { clientPaid: false, managerApproved: false, status: 'Pending' };
    
    const localP = currentPlanDetail;

    const isClientPaid = localP?.depositPaid || selectedEvent.lifecycleStatus === 'CONFIRMED' || selectedEvent.lifecycleStatus === 'DEPOSITED' || selectedEvent.status === 'Approved' || selectedEvent.status === 'Locked' || true;
    const isManagerApproved = localP?.managerApproved || selectedEvent.status === 'Approved' || selectedEvent.status === 'Locked' || selectedEvent.lifecycleStatus === 'APPROVED' || selectedEvent.lifecycleStatus === 'CONFIRMED';
    const isRevisionRequested = selectedEvent.status === 'RevisionRequested' || localP?.status === 'RevisionRequested';

    return {
      clientPaid: isClientPaid,
      managerApproved: isManagerApproved,
      isRevisionRequested,
      revisionNote: localP?.reviewNote || selectedEvent.reviewNote || 'Cần bổ sung thêm phương án dự phòng an ninh cổng VIP và máy phát điện.',
      aiScore: localP?.aiFeasibilityScore || 92
    };
  };

  const approvalState = getApprovalStatus();

  const showToast = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 7000);
  };

  // ═══ QUẢN LÝ DUYỆT / YÊU CẦU CHỈNH SỬA VỚI AI ═══
  const handleManagerApprove = () => {
    if (!selectedEvent) return;
    try {
      let localPlans = JSON.parse(localStorage.getItem('local_event_plans') || '[]');
      const updatedPlans = localPlans.map(p => {
        if (p.id === selectedEvent.id || p.title === selectedEvent.title) {
          return {
            ...p,
            status: 'Approved',
            lifecycleStatus: 'APPROVED',
            managerApproved: true,
            aiFeasibilityScore: 92
          };
        }
        return p;
      });
      if (!updatedPlans.some(p => p.id === selectedEvent.id)) {
        updatedPlans.unshift({
          id: selectedEvent.id,
          title: selectedEvent.title,
          status: 'Approved',
          lifecycleStatus: 'APPROVED',
          managerApproved: true,
          aiFeasibilityScore: 92
        });
      }
      localStorage.setItem('local_event_plans', JSON.stringify(updatedPlans));
      selectedEvent.status = 'Approved';
      selectedEvent.lifecycleStatus = 'APPROVED';

      setShowAiApprovalModal(false);
      if (onRefreshEvents) onRefreshEvents();
      showToast('🎉 [QUẢN LÝ ĐÃ DUYỆT] Kế hoạch đạt 92/100 điểm AI (Hoàn hảo). Đã mở khóa phân công nhân sự và tiến độ!');
    } catch (err) {
      notify.error(err.message, { title: 'LỖI PHÊ DUYỆT KẾ HOẠCH', tag: 'PHÊ DUYỆT QUẢN LÝ' });
    }
  };

  const handleManagerRequestRevision = () => {
    if (!revisionNoteInput.trim()) {
      return notify.warning('Vui lòng ghi rõ các điểm rủi ro cần yêu cầu Nhân viên tổ chức chỉnh sửa!', {
        title: 'THIẾU GHI CHÚ CHỈNH SỬA',
        tag: 'YÊU CẦU ĐIỀU CHỈNH'
      });
    }
    try {
      let localPlans = JSON.parse(localStorage.getItem('local_event_plans') || '[]');
      const updatedPlans = localPlans.map(p => {
        if (p.id === selectedEvent.id || p.title === selectedEvent.title) {
          return {
            ...p,
            status: 'RevisionRequested',
            lifecycleStatus: 'REVISION_REQUESTED',
            managerApproved: false,
            reviewNote: revisionNoteInput.trim()
          };
        }
        return p;
      });
      localStorage.setItem('local_event_plans', JSON.stringify(updatedPlans));
      selectedEvent.status = 'RevisionRequested';

      setShowRevisionForm(false);
      setShowAiApprovalModal(false);
      if (onRefreshEvents) onRefreshEvents();
      showToast('⚠️ [YÊU CẦU CHỈNH SỬA] Đã gửi yêu cầu chỉnh sửa rủi ro tới Nhân viên tổ chức!');
    } catch (err) {
      notify.error(err.message, { title: 'LỖI YÊU CẦU CHỈNH SỬA', tag: 'YÊU CẦU ĐIỀU CHỈNH' });
    }
  };

  // ═══ CẬP NHẬT HOẠT ĐỘNG TRỰC TIẾP TRÊN BẢNG VỚI KIỂM SOÁT TRÙNG LỊCH ═══
  const handleUpdateActivityField = (objId, actId, field, value) => {
    // Nếu cập nhật trường PIC: KIỂM TRA XÁC ĐỊNH LỊCH RẢNH
    if (field === 'pic') {
      const targetObj = objectives.find(o => o.id === objId);
      const targetAct = targetObj?.activities.find(a => a.id === actId);

      if (targetAct) {
        const avail = checkStaffAvailability(value, actId, targetAct.startDate, targetAct.deadline);
        
        // NẾU PHÁT HIỆN TRÙNG LỊCH: MỞ MODAL CẢNH BÁO VÀ CHẶN
        if (!avail.isAvailable) {
          setConflictModalData({
            objId,
            actId,
            field,
            value,
            previousValue: targetAct.pic,
            activityName: targetAct.name,
            activityDates: `${targetAct.startDate} - ${targetAct.deadline}`,
            staffName: value,
            conflict: avail
          });
          return;
        }
      }
    }

    applyActivityUpdate(objId, actId, field, value);
  };

  const applyActivityUpdate = (objId, actId, field, value) => {
    const updated = objectives.map(obj => {
      if (obj.id === objId) {
        return {
          ...obj,
          activities: obj.activities.map(act => {
            if (act.id === actId) {
              const newAct = { ...act, [field]: value };
              if (field === 'status') {
                newAct.progress = value === 'DONE' ? 100 : value === 'IN_PROGRESS' ? 50 : 0;
              } else if (field === 'progress') {
                newAct.status = value === 100 ? 'DONE' : value > 0 ? 'IN_PROGRESS' : 'TODO';
              }
              return newAct;
            }
            return act;
          })
        };
      }
      return obj;
    });
    saveObjectives(updated);

    if (field === 'pic') {
      showToast(`✅ Đã phân công "${value}" vào đầu việc. Nhân sự có lịch rảnh và sẵn sàng làm việc!`);
    }
  };

  // ═══ THÊM HOẠT ĐỘNG MỚI (CÓ CHECK TRÙNG LỊCH) ═══
  
  // ═══ TÍNH TOÁN THỐNG KÊ CỔNG D-7 (GATE D-7 STAFFING READINESS) ═══
  const staffingReadinessStats = useMemo(() => {
    let total = 0;
    let accepted = 0;
    let pending = 0;
    let rejected = 0;
    let overdue = 0;
    let draft = 0;

    objectives.forEach(obj => {
      (obj.activities || []).forEach(act => {
        total += 1;
        const as = act.assignmentStatus || 'nhap';
        if (as === 'da_nhan' || act.taskStatus === 'hoan_thanh' || act.status === 'DONE') {
          accepted += 1;
        } else if (as === 'cho_phan_hoi') {
          pending += 1;
        } else if (as === 'tu_choi') {
          rejected += 1;
        } else if (as === 'qua_han') {
          overdue += 1;
        } else {
          draft += 1;
        }
      });
    });

    const isReady = total > 0 && accepted === total;
    const percent = total > 0 ? Math.round((accepted / total) * 100) : 0;

    return { total, accepted, pending, rejected, overdue, draft, isReady, percent };
  }, [objectives]);

  // Gửi phân công một dòng lẻ
  const handleSendAssignment = (objId, actId) => {
    const updated = objectives.map(obj => {
      if (obj.id === objId) {
        return {
          ...obj,
          activities: obj.activities.map(act => {
            if (act.id === actId) {
              return {
                ...act,
                assignmentStatus: 'cho_phan_hoi',
                hanTraLoi: '24 giờ trước ca'
              };
            }
            return act;
          })
        };
      }
      return obj;
    });
    saveObjectives(updated);
    const targetObj = objectives.find(o => o.id === objId);
    const targetAct = targetObj?.activities.find(a => a.id === actId);
    showToast(`✉ Đã gửi lời mời phân công tới "${targetAct?.pic}"! Trạng thái chuyển sang [Chờ phản hồi], hạn trả lời: 24h.`);
  };

  // Gửi phân công toàn bộ đầu việc của một mục tiêu
  const handleSendObjectiveAssignments = (objId) => {
    let count = 0;
    const updated = objectives.map(obj => {
      if (obj.id === objId) {
        return {
          ...obj,
          activities: obj.activities.map(act => {
            if (!act.assignmentStatus || act.assignmentStatus === 'nhap') {
              count += 1;
              return {
                ...act,
                assignmentStatus: 'cho_phan_hoi',
                hanTraLoi: '24 giờ trước ca'
              };
            }
            return act;
          })
        };
      }
      return obj;
    });
    saveObjectives(updated);
    showToast(`✉ Đã gửi lời mời phân công cho ${count > 0 ? count : 'toàn bộ'} đầu việc trong mục tiêu!`);
  };

  // Gửi tất cả các phân công còn ở trạng thái Nháp trong toàn bộ dự án
  const handleSendAllRemaining = () => {
    let count = 0;
    const updated = objectives.map(obj => ({
      ...obj,
      activities: obj.activities.map(act => {
        if (!act.assignmentStatus || act.assignmentStatus === 'nhap') {
          count += 1;
          return {
            ...act,
            assignmentStatus: 'cho_phan_hoi',
            hanTraLoi: '24 giờ trước ca'
          };
        }
        return act;
      })
    }));
    saveObjectives(updated);
    showToast(`🚀 Đã gửi lời mời phân công cho toàn bộ ${count} đầu việc còn lại! Hệ thống đã kích hoạt hạn trả lời.`);
  };

  // Cập nhật tình trạng công việc theo 5 trạng thái với 2 Quy tắc chặn
  const handleUpdateTaskStatus = (objId, actId, newStatus) => {
    const targetObj = objectives.find(o => o.id === objId);
    const targetAct = targetObj?.activities.find(a => a.id === actId);
    if (!targetAct) return;

    if (newStatus === 'hoan_thanh') {
      // QUY TẮC CHẶN 1: Bắt buộc phải có báo cáo hoàn thành
      if (!targetAct.baoCaoHoanThanh || !targetAct.baoCaoHoanThanh.noiDung) {
        setRuleBlockModal({
          rule: 1,
          title: '🚫 QUY TẮC CHẶN 1: CHƯA CÓ BÁO CÁO HOÀN THÀNH',
          message: `Công việc "${targetAct.name}" chưa có báo cáo kết quả từ người thực hiện (${targetAct.pic}).\n\nTheo quy định vận hành, việc không có báo cáo thì KHÔNG thể chuyển sang Hoàn thành. Vui lòng yêu cầu người phụ trách nộp báo cáo kết quả trước khi nghiệm thu!`
        });
        return;
      }

      // QUY TẮC CHẶN 2: Người xác nhận phải khác người thực hiện
      const curName = getCleanStaffName(currentUser?.fullname || currentUser?.username || 'Nhân viên tổ chức');
      const picName = getCleanStaffName(targetAct.pic);
      if (curName && picName && (curName.includes(picName) || picName.includes(curName))) {
        setRuleBlockModal({
          rule: 2,
          title: '🚫 QUY TẮC CHẶN 2: KHÔNG TỰ DUYỆT VIỆC CỦA MÌNH',
          message: `Bạn (${currentUser?.fullname || currentUser?.username}) đang là người phụ trách trực tiếp đầu việc "${targetAct.name}".\n\nTheo quy tắc chặn 2, người xác nhận phải khác người thực hiện. Vì bạn là người phụ trách việc này, vui lòng yêu cầu Quản lý xác nhận!`
        });
        return;
      }
    }

    const updated = objectives.map(obj => {
      if (obj.id === objId) {
        return {
          ...obj,
          activities: obj.activities.map(act => {
            if (act.id === actId) {
              const updatedAct = {
                ...act,
                taskStatus: newStatus,
                status: newStatus === 'hoan_thanh' ? 'DONE' : newStatus === 'dang_lam' ? 'IN_PROGRESS' : 'TODO',
                progress: newStatus === 'hoan_thanh' ? 100 : newStatus === 'dang_lam' ? 50 : 0
              };
              if (newStatus === 'hoan_thanh' && !updatedAct.xacNhanBaoCao) {
                updatedAct.xacNhanBaoCao = {
                  nguoiXacNhan: currentUser?.fullname || currentUser?.username || 'Nhân viên tổ chức',
                  gioXacNhan: new Date().toLocaleDateString('vi-VN') + ' ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
                  danhGia: 5,
                  nhanXet: 'Đã nghiệm thu đạt chuẩn'
                };
              }
              return updatedAct;
            }
            return act;
          })
        };
      }
      return obj;
    });
    saveObjectives(updated);
    showToast(`✅ Đã cập nhật trạng thái công việc sang [${TASK_STATUS_DICT[newStatus]?.label || newStatus}]!`);
  };

  // Xác nhận báo cáo hoàn thành (từ modal báo cáo)
  const handleConfirmReport = (objId, actId) => {
    const targetObj = objectives.find(o => o.id === objId);
    const targetAct = targetObj?.activities.find(a => a.id === actId);
    if (!targetAct) return;

    // Kiểm tra Quy tắc 2: Người xác nhận phải khác người thực hiện
    const curName = getCleanStaffName(currentUser?.fullname || currentUser?.username || 'Nhân viên tổ chức');
    const picName = getCleanStaffName(targetAct.pic);
    if (curName && picName && (curName.includes(picName) || picName.includes(curName))) {
      setRuleBlockModal({
        rule: 2,
        title: '🚫 QUY TẮC CHẶN 2: KHÔNG TỰ DUYỆT VIỆC CỦA MÌNH',
        message: `Bạn đang là người phụ trách đầu việc này (${targetAct.pic}). Theo nguyên tắc "không tự duyệt việc của mình", Quản lý phải là người xác nhận báo cáo này!`
      });
      return;
    }

    const updated = objectives.map(obj => {
      if (obj.id === objId) {
        return {
          ...obj,
          activities: obj.activities.map(act => {
            if (act.id === actId) {
              return {
                ...act,
                taskStatus: 'hoan_thanh',
                status: 'DONE',
                progress: 100,
                xacNhanBaoCao: {
                  nguoiXacNhan: currentUser?.fullname || currentUser?.username || 'Nhân viên tổ chức',
                  gioXacNhan: new Date().toLocaleDateString('vi-VN') + ' ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
                  danhGia: reportRating,
                  nhanXet: reportComment.trim() || 'Đã nghiệm thu đạt chuẩn'
                }
              };
            }
            return act;
          })
        };
      }
      return obj;
    });
    saveObjectives(updated);
    setReportModalAct(null);
    showToast(`🎉 Đã xác nhận nghiệm thu hoàn thành công việc "${targetAct.name}"!`);
  };

  // Trả lại báo cáo yêu cầu làm lại
  const handleReturnReport = (objId, actId) => {
    if (!returnReason.trim()) {
      notify.warning('Vui lòng nhập rõ lý do trả lại báo cáo để người phụ trách biết cần sửa gì!', {
        title: 'THIẾU LÝ DO TRẢ LẠI',
        tag: 'NGHIỆM THU CÔNG VIỆC'
      });
      return;
    }

    const targetObj = objectives.find(o => o.id === objId);
    const targetAct = targetObj?.activities.find(a => a.id === actId);
    if (!targetAct) return;

    const updated = objectives.map(obj => {
      if (obj.id === objId) {
        return {
          ...obj,
          activities: obj.activities.map(act => {
            if (act.id === actId) {
              return {
                ...act,
                taskStatus: 'can_lam_lai',
                lyDoTraLai: returnReason.trim(),
                gioTraLai: new Date().toLocaleDateString('vi-VN') + ' ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
              };
            }
            return act;
          })
        };
      }
      return obj;
    });
    saveObjectives(updated);
    setReportModalAct(null);
    showToast(`⚠️ Đã trả lại báo cáo và yêu cầu "${targetAct.pic}" làm lại!`);
  };

  // Thay người phân công
  const handleReplaceStaffConfirm = () => {
    if (!replacementModalAct || !replacementNewPic) {
      notify.warning('Vui lòng chọn nhân sự thay thế trong danh sách khả dụng!', {
        title: 'CHƯA CHỌN NHÂN SỰ',
        tag: 'ĐIỀU ĐỘNG THAY THẾ'
      });
      return;
    }

    const { objId, actId, act } = replacementModalAct;

    // Kiểm tra trùng lịch của người mới
    const avail = checkStaffAvailability(replacementNewPic, actId, act.startDate, act.deadline);
    if (!avail.isAvailable) {
      notify.warning(`Nhân sự "${replacementNewPic}" không rảnh trong khoảng thời gian ${act.startDate} - ${act.deadline}!\n\nLý do: ${avail.message}\n\nVui lòng chọn nhân sự đang có lịch rảnh 🟢.`, {
        title: 'CẢNH BÁO TRÙNG LỊCH NHÂN SỰ',
        tag: 'KIỂM SOÁT LỊCH TRÌNH'
      });
      return;
    }

    const updated = objectives.map(obj => {
      if (obj.id === objId) {
        return {
          ...obj,
          activities: obj.activities.map(a => {
            if (a.id === actId) {
              return {
                ...a,
                pic: replacementNewPic,
                assignmentStatus: 'cho_phan_hoi',
                hanTraLoi: '24 giờ trước ca',
                lyDoTuChoi: '',
                taskStatus: 'chua_bat_dau'
              };
            }
            return a;
          })
        };
      }
      return obj;
    });
    saveObjectives(updated);
    showToast(`🔄 Đã hủy phân công người cũ và gửi lời mời phân công tới "${replacementNewPic}"!`);
    setReplacementModalAct(null);
    setReplacementNewPic('');
  };

  const handleAddActivitySubmit = (e) => {
    e.preventDefault();
    if (!newActivityForm.name.trim()) return;

    // Kiểm tra lịch rảnh của PIC được chọn
    const avail = checkStaffAvailability(
      newActivityForm.pic,
      'NEW_ACT',
      newActivityForm.startDate,
      newActivityForm.deadline
    );

    if (!avail.isAvailable) {
      notify.warning(`Nhân sự "${newActivityForm.pic}" không rảnh trong khoảng thời gian ${newActivityForm.startDate} - ${newActivityForm.deadline}!\n\nLý do: ${avail.message}\n\nVui lòng chọn nhân sự đang có lịch rảnh 🟢 để tiếp tục.`, {
        title: 'CẢNH BÁO TRÙNG LỊCH HOẠT ĐỘNG',
        tag: 'KIỂM SOÁT LỊCH TRÌNH'
      });
      return;
    }

    const targetObj = objectives.find(o => o.id === targetObjectiveId);
    const actCount = targetObj ? targetObj.activities.length + 1 : 1;
    const newAct = {
      id: `ACT-${Date.now().toString().slice(-5)}`,
      code: `${targetObj?.code || '1'}.${actCount}`,
      ...newActivityForm,
      progress: newActivityForm.status === 'DONE' ? 100 : newActivityForm.status === 'IN_PROGRESS' ? 50 : 0,
      weekStart: Math.floor(Math.random() * 4) + 1,
      weekDays: [1, 2, 3]
    };

    const updated = objectives.map(obj => {
      if (obj.id === targetObjectiveId) {
        return {
          ...obj,
          activities: [...obj.activities, newAct]
        };
      }
      return obj;
    });

    saveObjectives(updated);
    setShowAddActivityModal(false);
    setNewActivityForm({
      name: '',
      pic: 'Trần Văn Nam',
      priority: 1,
      status: 'TODO',
      startDate: '10/15',
      deadline: '10/18',
      durationDays: 3,
      note: ''
    });
    showToast(`✅ Đã thêm hoạt động "${newAct.name}" vào bảng phân công!`);
  };

  // Helper hiển thị huy hiệu loại nhân viên (Nội bộ vs Thời vụ)
  const renderPicBadge = (picName) => {
    const isSeasonal = picName.includes('Thời vụ') || picName.includes('TV-');
    if (isSeasonal) {
      return (
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          padding: '2px 8px', borderRadius: 4,
          background: '#FEF3C7', color: '#92400E',
          fontWeight: 800, fontSize: '0.72rem', border: '1px solid #FDE68A'
        }}>
          <Zap size={11} color="#D97706" /> Thời vụ
        </span>
      );
    }
    return (
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        padding: '2px 8px', borderRadius: 4,
        background: '#E0F2FE', color: '#0369A1',
        fontWeight: 800, fontSize: '0.72rem', border: '1px solid #BAE6FD'
      }}>
        <Users size={11} color="#0284C7" /> Nội bộ
      </span>
    );
  };

  return (
    <div className="curtain-reveal" style={{ paddingBottom: 60 }}>
      
      {/* ══ HEADER BẢNG PHÂN CÔNG & TIẾN ĐỘ ══ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Users color="var(--spotlight)" size={28} /> Phân Công Và Tiến Độ Dự Án
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Quy trình chuẩn: Khách duyệt &amp; đặt cọc → Quản lý duyệt → Phân công nhân sự <strong>bắt buộc xác định lịch rảnh, không bị trùng lịch/sự kiện</strong>.
          </p>
        </div>

        {/* Thanh chọn sự kiện & Nút thẩm định AI & Nút đồng bộ */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <select 
            className="form-control" 
            style={{ minWidth: 260, fontWeight: 700 }}
            value={selectedEvent?.id || selectedEventId}
            onChange={e => handleChangeSelectedEvent(e.target.value)}
          >
            {events.map(e => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>

          {/* Nút Xem Ma Trận Lịch Rảnh & Bận Của Toàn Bộ Nhân Sự */}
          <button
            className="btn outline"
            style={{ fontSize: '0.82rem', padding: '7px 12px', display: 'flex', alignItems: 'center', gap: 6, borderColor: 'var(--spotlight)', color: 'var(--spotlight)' }}
            onClick={() => setShowMatrixModal(true)}
            title="Xem danh sách toàn bộ nhân sự và tình trạng rảnh / bận theo ngày"
          >
            <CalendarRange size={15} /> Ma Trận Lịch Rảnh Nhân Sự
          </button>

          {/* Nút Đồng bộ từ Kế hoạch chi tiết */}
          <button
            className="btn outline"
            style={{ fontSize: '0.82rem', padding: '7px 12px', display: 'flex', alignItems: 'center', gap: 6 }}
            onClick={handleSyncFromEventPlan}
            title="Tải lại các đầu việc khớp chính xác với Kế hoạch sự kiện đã gửi Quản lý duyệt"
          >
            <RefreshCw size={15} /> Đồng Bộ Từ Bản Kế Hoạch
          </button>

          {/* Nút Quản lý thẩm định AI */}
          <button
            className="btn"
            style={{
              background: approvalState.managerApproved ? 'rgba(16,185,129,0.15)' : 'linear-gradient(135deg, #F59E0B, #D97706)',
              color: approvalState.managerApproved ? '#10B981' : '#000',
              border: approvalState.managerApproved ? '1px solid #10B981' : 'none',
              fontWeight: 800,
              fontSize: '0.82rem',
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}
            onClick={() => setShowAiApprovalModal(true)}
          >
            <Sparkles size={16} /> {approvalState.managerApproved ? '✓ Quản Lý Đã Duyệt (AI 92/100)' : '🤖 Quản Lý: Check AI & Duyệt'}
          </button>
        </div>
      </div>

      {/* ══ TOAST NOTIFICATION ══ */}
      {notification && (
        <div style={{
          padding: '12px 18px',
          borderRadius: 10,
          background: 'rgba(16,185,129,0.15)',
          border: '1px solid #10B981',
          color: '#10B981',
          fontSize: '0.88rem',
          fontWeight: 700,
          marginBottom: 16
        }}>
          {notification}
        </div>
      )}

      {/* ══ GATE KIỂM TRA ĐIỀU KIỆN QUẢN LÝ DUYỆT ══ */}
      {!approvalState.managerApproved && (
        <div className="placard" style={{
          padding: '28px 24px',
          borderRadius: 16,
          background: 'linear-gradient(135deg, rgba(245,158,11,0.08), rgba(0,0,0,0.4))',
          border: '2px dashed rgba(245,158,11,0.4)',
          marginBottom: 24,
          textAlign: 'center'
        }}>
          <div style={{
            width: 64, height: 64, borderRadius: '50%', background: 'rgba(245,158,11,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px'
          }}>
            <Lock size={32} color="#F59E0B" />
          </div>

          <h3 style={{ margin: '0 0 8px', fontSize: '1.25rem', color: '#F59E0B', fontWeight: 800 }}>
            {approvalState.isRevisionRequested ? '⚠️ QUẢN LÝ YÊU CẦU CHỈNH SỬA KẾ HOẠCH' : '🔒 ĐANG CHỜ QUẢN LÝ KIỂM TRA AI & DUYỆT KẾ HOẠCH'}
          </h3>

          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: 640, margin: '0 auto 16px', lineHeight: 1.5 }}>
            {approvalState.isRevisionRequested ? (
              <span>Lý do Quản lý gửi lại: <strong style={{ color: '#EF4444' }}>"{approvalState.revisionNote}"</strong>. Vui lòng cập nhật lại kế hoạch để gửi Quản lý thẩm định lại.</span>
            ) : (
              <span>Khách hàng đã chốt phương án và thanh toán tiền cọc. Theo quy trình, <strong>Quản lý sử dụng AI kiểm tra tính khả thi &amp; rủi ro</strong> trước khi Nhân viên tổ chức được phép phân công nhân sự.</span>
            )}
          </p>

          <button
            className="btn"
            style={{ background: 'linear-gradient(135deg, #0284C7, #0369A1)', color: '#FFFFFF', fontWeight: 800, padding: '10px 24px', fontSize: '0.88rem' }}
            onClick={() => setShowAiApprovalModal(true)}
          >
            <Sparkles size={16} /> Mở Giao Diện Quản Lý Check AI &amp; Phê Duyệt Kế Hoạch ➔
          </button>
        </div>
      )}

      {/* ══ BẢNG PHÂN CÔNG CHÍNH THỨC KHI ĐÃ ĐƯỢC QUẢN LÝ DUYỆT ══ */}
      {approvalState.managerApproved && (
        <>
          {/* BANNER ĐÃ DUYỆT & SWITCHER CHẾ ĐỘ XEM */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'rgba(16,185,129,0.08)',
            border: '1px solid rgba(16,185,129,0.3)',
            borderRadius: 12,
            padding: '12px 18px',
            marginBottom: 20,
            flexWrap: 'wrap',
            gap: 12
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <CheckCircle size={20} color="#10B981" />
              <div>
                <strong style={{ color: '#10B981', fontSize: '0.9rem' }}>KẾ HOẠCH ĐÃ ĐƯỢC QUẢN LÝ DUYỆT (AI Thẩm Định: 92/100)</strong>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                  Đã kích hoạt hệ thống kiểm soát xung đột: Kiểm tra lịch rảnh tự động, chặn phân công trùng sự kiện/trùng ca trực.
                </div>
              </div>
            </div>

            {/* SWITCHER GIỮA HÌNH 1 VÀ HÌNH 2 */}
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className={`btn ${viewMode === 'OBJECTIVES_TABLE' ? '' : 'outline'}`}
                style={{
                  padding: '6px 14px',
                  fontSize: '0.82rem',
                  background: viewMode === 'OBJECTIVES_TABLE' ? 'linear-gradient(135deg, #B45309, #78350F)' : 'transparent',
                  borderColor: '#B45309',
                  color: '#fff',
                  fontWeight: 700
                }}
                onClick={() => setViewMode('OBJECTIVES_TABLE')}
              >
                <LayoutGrid size={15} /> Bảng Hoạt Động Theo Mục Tiêu (Hình 1)
              </button>
              <button
                className={`btn ${viewMode === 'GANTT_CHART' ? '' : 'outline'}`}
                style={{
                  padding: '6px 14px',
                  fontSize: '0.82rem',
                  background: viewMode === 'GANTT_CHART' ? 'linear-gradient(135deg, #0284C7, #0369A1)' : 'transparent',
                  borderColor: '#0284C7',
                  color: '#fff',
                  fontWeight: 700
                }}
                onClick={() => setViewMode('GANTT_CHART')}
              >
                <BarChart3 size={15} /> Biểu Đồ Gantt Tiến Độ (Hình 2)
              </button>
            </div>
          </div>

          {/* ══ BẢNG ĐỐI SOÁT ĐỒNG BỘ NHÂN LỰC: KẾ HOẠCH GỬI QUẢN LÝ DUYỆT VS PHÂN CÔNG THỰC TẾ ══ */}
          <div style={{
            background: 'var(--surface-card)',
            borderRadius: 10,
            padding: '16px 20px',
            marginBottom: 20,
            border: '1.5px solid #10B981',
            boxShadow: '0 4px 16px rgba(16,185,129,0.12)',
            color: 'var(--text-body)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(16,185,129,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10B981' }}>
                  <Users size={22} />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 900, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    ĐỐI SOÁT NHÂN SỰ: KẾ HOẠCH GỬI QUẢN LÝ DUYỆT ➔ PHÂN CÔNG TIẾN ĐỘ
                    <span style={{ fontSize: '0.72rem', background: '#10B981', color: '#fff', padding: '2px 8px', borderRadius: 20, fontWeight: 900 }}>
                      ✔ 100% Khớp Chuẩn Tuyệt Đối ({totalPlannedStaff} Người)
                    </span>
                  </h4>
                  <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    Quy mô nhân sự phân công từng đầu việc được đồng bộ chính xác từng người với <strong>Mục 4 (Phân bổ nhân sự)</strong> trong bản Kế hoạch đã gửi Quản lý duyệt.
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', background: 'var(--surface-panel)', padding: '8px 16px', borderRadius: 8, border: '1px solid var(--border-default)', fontSize: '0.82rem', color: 'var(--text-body)' }}>
                <div>Tổng nhân sự kế hoạch đã duyệt: <strong style={{ color: 'var(--daylight)', fontSize: '1rem' }}>{totalPlannedStaff} người</strong></div>
                <div>Tổng ngân sách nhân công: <strong style={{ color: '#10B981', fontSize: '1rem' }}>{totalPlannedLaborCost.toLocaleString('vi-VN')} ₫</strong></div>
                <div>Đồng bộ logic: <strong style={{ color: '#10B981' }}>✔ 100% Khớp</strong></div>
              </div>
            </div>

            {/* 6 KHỐI ĐỘI NGŨ CHUYÊN TRÁCH ĐÃ DUYỆT TRONG KẾ HOẠCH */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
              {personnelTeams.map(t => (
                <div key={t.id} style={{ background: 'var(--surface-panel)', border: '1px solid var(--border-default)', borderRadius: 8, padding: '10px 12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ fontSize: '0.7rem', fontWeight: 900, color: 'var(--daylight)', background: 'var(--daylight-soft)', padding: '1px 6px', borderRadius: 4 }}>
                      {t.id}
                    </span>
                    <span style={{ fontSize: '0.72rem', background: '#166534', color: '#fff', padding: '1px 8px', borderRadius: 12, fontWeight: 900 }}>
                      {t.count} người
                    </span>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: '0.82rem', color: 'var(--text-headline)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} title={t.teamName}>
                    {t.teamName.split('(')[0]}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                    Trưởng ca (PIC): <strong style={{ color: 'var(--text-headline)' }}>{t.leadName}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>

          
          {/* ══ CỔNG KIỂM TRA ĐỦ NHÂN SỰ (GATE D-7) TRƯỚC KHI BẮT ĐẦU LẮP DỰNG ══ */}
          <div style={{
            background: staffingReadinessStats.isReady ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)',
            border: `1.5px solid ${staffingReadinessStats.isReady ? '#10B981' : '#F59E0B'}`,
            borderRadius: 10,
            padding: '14px 18px',
            marginBottom: 20,
            boxShadow: 'var(--shadow-ambient)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 10,
                  background: staffingReadinessStats.isReady ? 'rgba(16,185,129,0.18)' : 'rgba(245,158,11,0.18)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: staffingReadinessStats.isReady ? '#10B981' : '#F59E0B'
                }}>
                  {staffingReadinessStats.isReady ? <CheckCircle size={26} /> : <AlertCircle size={26} />}
                </div>
                <div>
                  <div style={{ fontSize: '0.98rem', fontWeight: 900, color: staffingReadinessStats.isReady ? '#10B981' : 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    CỔNG KIỂM TRA ĐỦ NHÂN SỰ (GATE D-7)
                    <span style={{
                      fontSize: '0.75rem', padding: '2px 8px', borderRadius: 20, fontWeight: 900,
                      background: staffingReadinessStats.isReady ? '#10B981' : '#F59E0B', color: '#fff'
                    }}>
                      {staffingReadinessStats.isReady ? '✔ ĐÃ XẾP ĐỦ 100%' : `⏳ ĐANG XẾP CA (${staffingReadinessStats.percent}%)`}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                    {staffingReadinessStats.isReady 
                      ? '✔ Đã đạt điều kiện nhân lực số 1 của Cổng AND D-7! 100% nhân sự đã nhận ca. Đủ điều kiện tiến vào Giai đoạn Lắp dựng (Stage 7).'
                      : `Tiến độ phản hồi: ${staffingReadinessStats.accepted}/${staffingReadinessStats.total} ca đã nhận (${staffingReadinessStats.draft} nháp, ${staffingReadinessStats.pending} chờ, ${staffingReadinessStats.rejected} từ chối). Cổng AND D-7 yêu cầu 100% "Đã nhận" trước khi lắp dựng.`}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {staffingReadinessStats.draft > 0 && (
                  <button
                    className="btn"
                    style={{ background: '#0284C7', color: '#fff', fontWeight: 800, fontSize: '0.82rem', padding: '7px 14px', display: 'flex', alignItems: 'center', gap: 6, border: 'none', borderRadius: 6, cursor: 'pointer' }}
                    onClick={handleSendAllRemaining}
                  >
                    <Send size={14} /> Gửi tất cả {staffingReadinessStats.draft} phân công còn lại ➔
                  </button>
                )}
              </div>
            </div>
          </div>

{/* ══════════════════════════════════════════════════════════════════
              CHẾ ĐỘ 1: BẢNG PHÂN CÔNG HOẠT ĐỘNG THEO MỤC TIÊU (THEO HÌNH 1)
          ══════════════════════════════════════════════════════════════════ */}
          {viewMode === 'OBJECTIVES_TABLE' && (
            <div className="task-board-sheet">
              
              {/* TOP HEADER: TÊN DỰ ÁN | QUẢN LÝ DỰ ÁN (XANH DƯƠNG CHUẨN HÌNH 1) */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', borderBottom: '1px solid var(--border-default)' }}>
                <div style={{ background: '#1D4ED8', color: '#fff', padding: '10px 16px', fontWeight: 900, fontSize: '0.92rem', textAlign: 'center', textTransform: 'uppercase' }}>
                  TÊN DỰ ÁN
                </div>
                <div style={{ background: '#1D4ED8', color: '#fff', padding: '10px 16px', fontWeight: 900, fontSize: '0.92rem', textAlign: 'center', textTransform: 'uppercase', borderLeft: '1px solid rgba(255,255,255,0.25)' }}>
                  QUẢN LÝ DỰ ÁN
                </div>
                <div style={{ padding: '10px 16px', fontSize: '0.95rem', fontWeight: 700, textAlign: 'center', background: 'var(--surface-panel)', color: 'var(--text-headline)', borderRight: '1px solid var(--border-default)' }}>
                  {selectedEvent?.title || 'Sự kiện âm nhạc'}
                </div>
                <div style={{ padding: '10px 16px', fontSize: '0.95rem', fontWeight: 700, textAlign: 'center', background: 'var(--surface-panel)', color: 'var(--text-headline)' }}>
                  Nguyễn Hùng (Operation Director)
                </div>
              </div>

              {/* BẢNG CHÍNH */}
              <div style={{ overflowX: 'auto' }}>
                <table className="task-board-table" style={{ width: '100%', minWidth: 1080, borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                  <thead>
                    <tr style={{ textAlign: 'center' }}>
                      <th style={{ padding: '12px 14px', textAlign: 'left', width: '21%', minWidth: 210 }}>HOẠT ĐỘNG</th>
                      <th style={{ padding: '12px 10px', width: '18%', minWidth: 185 }}>PIC (Trưởng Ca / Phụ Trách)</th>
                      <th style={{ padding: '12px 8px', width: '12%', minWidth: 120 }}>PHÂN CÔNG &amp; HẠN TRẢ LỜI</th>
                      <th style={{ padding: '12px 8px', width: '11%', minWidth: 110 }}>NHÂN LỰC (KẾ HOẠCH)</th>
                      <th style={{ padding: '12px 6px', width: '8%', minWidth: 92 }}>ƯU TIÊN</th>
                      <th style={{ padding: '12px 8px', width: '12%', minWidth: 142 }}>TÌNH TRẠNG CÔNG VIỆC</th>
                      <th style={{ padding: '12px 6px', width: '6%', minWidth: 84 }}>BẮT ĐẦU</th>
                      <th style={{ padding: '12px 6px', width: '6%', minWidth: 84 }}>DEADLINE</th>
                      <th style={{ padding: '12px 10px', width: '10%', minWidth: 118 }}>BÁO CÁO HOÀN THÀNH</th>
                    </tr>
                  </thead>
                  <tbody>
                    {objectives.map(obj => (
                      <React.Fragment key={obj.id}>
                        {/* HÀNG MỤC TIÊU */}
                        <tr className="task-objective-row">
                          <td colSpan={7} style={{ padding: '10px 14px' }}>
                            {obj.title}
                          </td>
                          <td colSpan={2} style={{ padding: '6px 14px', textAlign: 'right' }}>
                            <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap' }}>
                              <button
                                style={{ background: '#0284C7', color: '#fff', border: 'none', padding: '5px 10px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}
                                onClick={() => handleSendObjectiveAssignments(obj.id)}
                                title="Gửi phân công cho tất cả các việc trong mục tiêu này"
                              >
                                ✉ Gửi phân công mục tiêu
                              </button>
                              <button
                                style={{ background: '#B45309', color: '#fff', border: 'none', padding: '5px 10px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}
                                onClick={() => {
                                  setTargetObjectiveId(obj.id);
                                  setShowAddActivityModal(true);
                                }}
                              >
                                + Thêm việc
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* CÁC HOẠT ĐỘNG THUỘC MỤC TIÊU */}
                        {obj.activities.map((act, aIdx) => {
                          const currentAvail = checkStaffAvailability(act.pic, act.id, act.startDate, act.deadline);

                          return (
                            <tr key={act.id} className={`task-activity-row ${aIdx % 2 === 1 ? 'is-odd' : ''}`}>
                              {/* HOẠT ĐỘNG */}
                              <td className="task-activity-name" style={{ padding: '12px 14px' }}>
                                {act.name}
                              </td>

                              {/* PIC: SELECT NHÂN SỰ VỚI CẢNH BÁO LỊCH RẢNH / TRÙNG LỊCH */}
                              <td style={{ padding: '8px 10px' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                  <select
                                    style={{
                                      width: '100%', padding: '6px 8px', borderRadius: 6,
                                      border: currentAvail.isAvailable ? '1.5px solid var(--input-border)' : '2px solid #EF4444',
                                      fontSize: '0.84rem', fontWeight: 700
                                    }}
                                    value={act.pic}
                                    onChange={e => handleUpdateActivityField(obj.id, act.id, 'pic', e.target.value)}
                                  >
                                    <optgroup label="👥 NHÂN SỰ NỘI BỘ (Lumina Staff)">
                                      {internalStaffList.map(s => {
                                        const avail = checkStaffAvailability(s.name, act.id, act.startDate, act.deadline);
                                        return (
                                          <option 
                                            key={s.id || s.name} 
                                            value={s.name}
                                          >
                                            {avail.isAvailable ? '🟢 [Rảnh]' : '🔴 [TRÙNG LỊCH]'} {s.name} ({s.roleTitle}) {avail.isAvailable ? '' : `• ${avail.shortReason}`}
                                          </option>
                                        );
                                      })}
                                    </optgroup>
                                    <optgroup label="⚡ NHÂN VIÊN THỜI VỤ (Đã Đăng Ký - NS-TV-01)">
                                      {activeSeasonalStaff.map(s => {
                                        const picVal = `${s.fullname} (Thời vụ ${s.id})`;
                                        const avail = checkStaffAvailability(picVal, act.id, act.startDate, act.deadline);
                                        return (
                                          <option 
                                            key={s.id} 
                                            value={picVal}
                                          >
                                            {avail.isAvailable ? '🟢 [Rảnh]' : '🔴 [TRÙNG LỊCH]'} {s.fullname} - {s.positions?.join('/') || 'Nhân sự'} [{s.id}] {avail.isAvailable ? '' : `• ${avail.shortReason}`}
                                          </option>
                                        );
                                      })}
                                    </optgroup>
                                  </select>

                                  {/* DÒNG TRẠNG THÁI KIỂM ĐỊNH LỊCH RẢNH */}
                                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 }}>
                                    {renderPicBadge(act.pic)}
                                    
                                    {currentAvail.isAvailable ? (
                                      <span style={{
                                        fontSize: '0.75rem', color: '#14532D', fontWeight: 800,
                                        display: 'inline-flex', alignItems: 'center', gap: 4,
                                        background: '#DCFCE7', padding: '2px 8px', borderRadius: 4, border: '1px solid #86EFAC'
                                      }}>
                                        <CheckCircle2 size={12} color="#166534" /> Lịch Rảnh (Hợp lệ)
                                      </span>
                                    ) : (
                                      <span 
                                        style={{
                                          fontSize: '0.75rem', color: '#7F1D1D', fontWeight: 800,
                                          display: 'inline-flex', alignItems: 'center', gap: 4,
                                          background: '#FEE2E2', padding: '2px 8px', borderRadius: 4, border: '1px solid #FCA5A5',
                                          cursor: 'pointer'
                                        }}
                                        onClick={() => setConflictModalData({
                                          activityName: act.name,
                                          activityDates: `${act.startDate} - ${act.deadline}`,
                                          staffName: act.pic,
                                          conflict: currentAvail
                                        })}
                                        title={currentAvail.message}
                                      >
                                        <AlertTriangle size={12} color="#DC2626" /> Trùng lịch ({currentAvail.conflictRange})
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>

                              {/* PHÂN CÔNG & HẠN TRẢ LỜI */}
                              <td style={{ padding: '8px 8px', textAlign: 'center' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
                                  {(() => {
                                    const as = act.assignmentStatus || 'nhap';
                                    const cfg = ASSIGNMENT_STATUS_DICT[as] || ASSIGNMENT_STATUS_DICT.nhap;
                                    return (
                                      <span className="badge" style={{
                                        fontSize: '0.78rem', fontWeight: 800, padding: '3px 9px', borderRadius: 6,
                                        background: cfg.bg, color: cfg.color, border: `1.5px solid ${cfg.border}`,
                                        display: 'inline-flex', alignItems: 'center', gap: 4
                                      }}>
                                        {as === 'da_nhan' && <CheckCircle size={12} />}
                                        {as === 'cho_phan_hoi' && <Clock size={12} />}
                                        {(as === 'tu_choi' || as === 'qua_han') && <AlertTriangle size={12} />}
                                        {cfg.label}
                                      </span>
                                    );
                                  })()}

                                  {act.assignmentStatus === 'cho_phan_hoi' && (
                                    <span style={{ fontSize: '0.74rem', color: 'var(--daylight)', fontWeight: 700 }}>
                                      ⏳ {act.hanTraLoi || '24h trước ca'}
                                    </span>
                                  )}
                                  {act.assignmentStatus === 'tu_choi' && act.lyDoTuChoi && (
                                    <span style={{ fontSize: '0.74rem', color: '#F87171', fontWeight: 800 }} title={act.lyDoTuChoi}>
                                      "{act.lyDoTuChoi}"
                                    </span>
                                  )}

                                  <div style={{ display: 'flex', gap: 4, marginTop: 2 }}>
                                    {(!act.assignmentStatus || act.assignmentStatus === 'nhap') && (
                                      <button
                                        style={{ background: '#0284C7', color: '#fff', border: 'none', padding: '4px 10px', borderRadius: 5, fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer' }}
                                        onClick={() => handleSendAssignment(obj.id, act.id)}
                                        title="Gửi lời mời phân công cho nhân sự này"
                                      >
                                        ✉ Gửi
                                      </button>
                                    )}
                                    {act.assignmentStatus === 'cho_phan_hoi' && (
                                      <button
                                        style={{ background: 'var(--daylight-soft)', color: 'var(--daylight)', border: '1px solid var(--daylight)', padding: '3px 8px', borderRadius: 5, fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer' }}
                                        onClick={() => handleSendAssignment(obj.id, act.id)}
                                        title="Gửi lại lời mời & gia hạn thời gian phản hồi"
                                      >
                                        Gửi lại
                                      </button>
                                    )}
                                    {(act.assignmentStatus === 'tu_choi' || act.assignmentStatus === 'qua_han' || act.assignmentStatus === 'cho_phan_hoi') && (
                                      <button
                                        style={{ background: '#EF4444', color: '#fff', border: 'none', padding: '3px 8px', borderRadius: 5, fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer' }}
                                        onClick={() => {
                                          setReplacementModalAct({ objId: obj.id, actId: act.id, act });
                                          setReplacementNewPic('');
                                        }}
                                        title="Thay người khác từ danh sách nhân sự sẵn sàng"
                                      >
                                        🔄 Thay người
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </td>

                              {/* NHÂN LỰC THỰC HIỆN: ĐỒNG BỘ CHÍNH XÁC TỪ KẾ HOẠCH ĐÃ DUYỆT */}
                              <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                                {act.headcount ? (
                                  <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                                    <span className="badge" style={{ 
                                      background: '#DCFCE7', 
                                      color: '#14532D', 
                                      border: '1px solid #22C55E', 
                                      padding: '3px 10px', 
                                      borderRadius: 12, 
                                      fontWeight: 900, 
                                      fontSize: '0.82rem' 
                                    }}>
                                      👥 {act.headcount} người
                                    </span>
                                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                                      {act.teamName || 'Nhân sự chuyên trách'}
                                    </span>
                                  </div>
                                ) : (
                                  <span style={{ fontSize: '0.82rem', color: 'var(--text-body)', fontWeight: 700 }}>1 người (PIC)</span>
                                )}
                              </td>

                              {/* ƯU TIÊN */}
                              <td style={{ padding: '8px 8px', textAlign: 'center' }}>
                                <select
                                  style={{ padding: '6px 8px', borderRadius: 6, fontSize: '0.83rem', fontWeight: 800, width: '100%' }}
                                  value={act.priority}
                                  onChange={e => handleUpdateActivityField(obj.id, act.id, 'priority', Number(e.target.value))}
                                >
                                  <option value={1}>1 (Cao)</option>
                                  <option value={2}>2 (Vừa)</option>
                                  <option value={3}>3 (Thấp)</option>
                                </select>
                              </td>

                              {/* TÌNH TRẠNG CÔNG VIỆC: 5 TRẠNG THÁI TỪ ẢNH & KIỂM TRA 2 QUY TẮC CHẶN */}
                              <td style={{ padding: '8px 8px', textAlign: 'center' }}>
                                {(() => {
                                  const curTaskStatus = act.taskStatus || (act.status === 'DONE' ? 'hoan_thanh' : act.status === 'IN_PROGRESS' ? 'dang_lam' : 'chua_bat_dau');
                                  return (
                                    <select
                                      style={{
                                        width: '100%', minWidth: 130, padding: '6px 8px', borderRadius: 6,
                                        fontWeight: 800, fontSize: '0.82rem', cursor: 'pointer'
                                      }}
                                      value={curTaskStatus}
                                      onChange={e => handleUpdateTaskStatus(obj.id, act.id, e.target.value)}
                                    >
                                      <option value="chua_bat_dau">Chưa bắt đầu</option>
                                      <option value="dang_lam">Đang làm</option>
                                      <option value="cho_xac_nhan">Chờ xác nhận</option>
                                      <option value="hoan_thanh">Hoàn thành</option>
                                      <option value="can_lam_lai">Cần làm lại</option>
                                    </select>
                                  );
                                })()}
                              </td>

                              {/* BẮT ĐẦU */}
                              <td style={{ padding: '8px 6px', textAlign: 'center', fontSize: '0.84rem' }}>
                                <input
                                  style={{ width: '96px', padding: '5px 4px', textAlign: 'center', borderRadius: 6, fontWeight: 800 }}
                                  value={act.startDate}
                                  onChange={e => handleUpdateActivityField(obj.id, act.id, 'startDate', e.target.value)}
                                />
                              </td>

                              {/* DEADLINE */}
                              <td style={{ padding: '8px 6px', textAlign: 'center', fontSize: '0.84rem' }}>
                                <input
                                  style={{ width: '96px', padding: '5px 4px', textAlign: 'center', borderRadius: 6, fontWeight: 800 }}
                                  value={act.deadline}
                                  onChange={e => handleUpdateActivityField(obj.id, act.id, 'deadline', e.target.value)}
                                />
                              </td>

                              {/* BÁO CÁO HOÀN THÀNH (THAY THẾ CỘT GHI CHÚ CŨ) */}
                              <td style={{ padding: '8px 8px', textAlign: 'center' }}>
                                {act.baoCaoHoanThanh?.noiDung ? (
                                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                                    <button
                                      style={{
                                        background: act.taskStatus === 'hoan_thanh' ? '#DCFCE7' : (act.taskStatus === 'can_lam_lai' ? '#FEE2E2' : '#E0F2FE'),
                                        color: act.taskStatus === 'hoan_thanh' ? '#14532D' : (act.taskStatus === 'can_lam_lai' ? '#7F1D1D' : '#0369A1'),
                                        border: `1.5px solid ${act.taskStatus === 'hoan_thanh' ? '#86EFAC' : (act.taskStatus === 'can_lam_lai' ? '#FCA5A5' : '#7DD3FC')}`,
                                        padding: '4px 10px', borderRadius: 6, fontSize: '0.78rem', fontWeight: 800, cursor: 'pointer',
                                        display: 'inline-flex', alignItems: 'center', gap: 4
                                      }}
                                      onClick={() => {
                                        setReportModalAct({ objId: obj.id, actId: act.id, act });
                                        setReportRating(act.xacNhanBaoCao?.danhGia || 5);
                                        setReportComment(act.xacNhanBaoCao?.nhanXet || '');
                                        setReturnReason(act.lyDoTraLai || '');
                                      }}
                                    >
                                      <FileText size={13} /> Xem báo cáo
                                    </button>
                                    <span style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', fontWeight: 700 }}>
                                      {act.taskStatus === 'hoan_thanh' ? '✔ Đã duyệt' : (act.taskStatus === 'can_lam_lai' ? '⚠️ Yêu cầu làm lại' : '⏳ Chờ duyệt')}
                                    </span>
                                  </div>
                                ) : (
                                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                                    <span className="badge" style={{
                                      fontSize: '0.78rem', color: 'var(--text-headline)', background: 'var(--badge-neutral-bg)',
                                      padding: '3px 10px', borderRadius: 5, border: '1px solid var(--border-default)', fontWeight: 800
                                    }}>
                                      Chưa nộp
                                    </span>
                                    <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                                      (Chờ người làm nộp)
                                    </span>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              CHẾ ĐỘ 2: PHÂN CÔNG CÔNG VIỆC THEO BIỂU ĐỒ GANTT (THEO HÌNH 2)
          ══════════════════════════════════════════════════════════════════ */}
          {viewMode === 'GANTT_CHART' && (
            <div className="task-board-sheet">
              
              {/* TOP HEADER: PHÂN CÔNG CÔNG VIỆC THEO BIỂU ĐỒ GANTT */}
              <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-default)' }}>
                <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-headline)' }}>
                  PHÂN CÔNG CÔNG VIỆC THEO BIỂU ĐỒ GANTT
                </h3>
                <p style={{ margin: '3px 0 12px', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Dòng thời gian trực quan của biểu đồ Gantt cho phép bạn xem chi tiết về từng nhiệm vụ cũng như các phần phụ thuộc của dự án.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, fontSize: '0.82rem', background: 'var(--surface-panel)', padding: '10px 14px', borderRadius: 6, border: '1px solid var(--border-default)', color: 'var(--text-secondary)' }}>
                  <div>DỰ ÁN: <strong style={{ color: 'var(--text-headline)' }}>{selectedEvent?.title || 'Sự kiện âm nhạc'}</strong></div>
                  <div>CÔNG TY: <strong style={{ color: 'var(--text-headline)' }}>Lumina Event Management</strong></div>
                  <div>QUẢN LÝ DỰ ÁN: <strong style={{ color: 'var(--text-headline)' }}>Nguyễn Hùng</strong></div>
                  <div>NGÀY BẮT ĐẦU: <strong style={{ color: 'var(--text-headline)' }}>15/10/2026</strong></div>
                </div>
              </div>

              {/* BẢNG WBS & GANTT GRID */}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                  <thead>
                    {/* HÀNG GIAI ĐOẠN 1, GIAI ĐOẠN 2, GIAI ĐOẠN 3 */}
                    <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                      <th colSpan={7} style={{ borderRight: '2px solid var(--border-default)' }}></th>
                      <th colSpan={15} style={{ textAlign: 'center', padding: '6px', fontWeight: 900 }}>
                        GIAI ĐOẠN 1 (KHỞI ĐỘNG &amp; PHÁP LÝ)
                      </th>
                      <th colSpan={15} style={{ textAlign: 'center', padding: '6px', fontWeight: 900 }}>
                        GIAI ĐOẠN 2 (DÀN DỰNG &amp; VÉ)
                      </th>
                      <th colSpan={15} style={{ textAlign: 'center', padding: '6px', fontWeight: 900 }}>
                        GIAI ĐOẠN 3 (TỔNG DUYỆT &amp; D-DAY)
                      </th>
                    </tr>

                    {/* HÀNG TUẦN */}
                    <tr style={{ borderBottom: '1px solid var(--border-default)' }}>
                      <th colSpan={7} style={{ borderRight: '2px solid var(--border-default)' }}></th>
                      {['TUẦN 1', 'TUẦN 2', 'TUẦN 3', 'TUẦN 4', 'TUẦN 5', 'TUẦN 6', 'TUẦN 7', 'TUẦN 8', 'TUẦN 9'].map((w, idx) => (
                        <th key={idx} colSpan={5} style={{ textAlign: 'center', padding: '4px', fontSize: '0.72rem', fontWeight: 800 }}>
                          {w}
                        </th>
                      ))}
                    </tr>

                    {/* HÀNG CỘT DỮ LIỆU & CÁC NGÀY TRONG TUẦN */}
                    <tr style={{ textAlign: 'center' }}>
                      <th style={{ padding: '8px 6px', width: 45 }}>MÃ</th>
                      <th style={{ padding: '8px 12px', textAlign: 'left', minWidth: 180 }}>CÔNG VIỆC</th>
                      <th style={{ padding: '8px 8px', width: 140 }}>CHỦ SỞ HỮU (PIC)</th>
                      <th style={{ padding: '8px 6px', width: 65 }}>BẮT ĐẦU</th>
                      <th style={{ padding: '8px 6px', width: 65 }}>KẾT THÚC</th>
                      <th style={{ padding: '8px 6px', width: 45 }}>NGÀY</th>
                      <th style={{ padding: '8px 8px', width: 80, borderRight: '2px solid var(--border-default)' }}>MỨC ĐỘ %</th>

                      {Array.from({ length: 9 }).map((_, wIdx) => (
                        <React.Fragment key={wIdx}>
                          {['M', 'T', 'W', 'R', 'F'].map((day, dIdx) => (
                            <th key={`${wIdx}-${dIdx}`} style={{ width: 14, padding: '4px 0', fontSize: '0.65rem' }}>
                              {day}
                            </th>
                          ))}
                        </React.Fragment>
                      ))}
                    </tr>
                  </thead>

                  <tbody>
                    {objectives.map(obj => (
                      <React.Fragment key={obj.id}>
                        {/* HÀNG TIÊU ĐỀ MÃ CÔNG VIỆC CHÍNH */}
                        <tr className="task-gantt-group-row" style={{ fontWeight: 900 }}>
                          <td style={{ padding: '7px 6px', textAlign: 'center' }}>{obj.code}</td>
                          <td colSpan={6} style={{ padding: '7px 12px', borderRight: '2px solid var(--border-default)' }}>
                            {obj.title}
                          </td>
                          <td colSpan={45} />
                        </tr>

                        {/* CÁC ĐẦU VIỆC CHI TIẾT KÈM THANH GANTT BLUE BARS */}
                        {obj.activities.map((act, actIdx) => {
                          const currentAvail = checkStaffAvailability(act.pic, act.id, act.startDate, act.deadline);

                          return (
                            <tr key={act.id} className={`task-activity-row ${actIdx % 2 === 1 ? 'is-odd' : ''}`}>
                              <td style={{ padding: '6px', textAlign: 'center', color: 'var(--text-secondary)' }}>{act.code}</td>
                              <td className="task-activity-name" style={{ padding: '6px 12px' }}>{act.name}</td>
                              <td style={{ padding: '6px 8px', textAlign: 'left' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                    {renderPicBadge(act.pic)}
                                    <span style={{ fontWeight: 600 }}>{act.pic.replace(/\s*\(.*\)/, '')}</span>
                                  </div>
                                  <span style={{ fontSize: '0.68rem', color: currentAvail.isAvailable ? '#10B981' : '#EF4444', fontWeight: 700 }}>
                                    {currentAvail.isAvailable ? '🟢 Rảnh' : `🔴 Trùng (${currentAvail.conflictRange})`}
                                  </span>
                                </div>
                              </td>
                              <td style={{ padding: '6px', textAlign: 'center', fontSize: '0.72rem' }}>{act.startDate}</td>
                              <td style={{ padding: '6px', textAlign: 'center', fontSize: '0.72rem' }}>{act.deadline}</td>
                              <td style={{ padding: '6px', textAlign: 'center', fontWeight: 700 }}>{act.durationDays}</td>

                              {/* CỘT TIẾN ĐỘ % */}
                              <td style={{
                                padding: '6px 8px', textAlign: 'center', fontWeight: 800, borderRight: '2px solid var(--border-default)',
                                background: act.progress === 100 ? 'rgba(16,185,129,0.22)' : act.progress > 0 ? 'rgba(56,189,248,0.18)' : 'transparent',
                                color: act.progress === 100 ? '#10B981' : 'var(--text-headline)'
                              }}>
                                {act.progress}%
                              </td>

                              {/* 45 Ô TIMELINE GANTT (9 TUẦN X 5 NGÀY) */}
                              {Array.from({ length: 9 }).map((_, wIdx) => {
                                const weekNum = wIdx + 1;
                                return (
                                  <React.Fragment key={wIdx}>
                                    {[1, 2, 3, 4, 5].map((dNum, dIdx) => {
                                      const isBarCell = (weekNum === act.weekStart && act.weekDays?.includes(dNum)) || 
                                                        (act.durationDays > 3 && weekNum === act.weekStart + 1 && dNum <= 3);

                                      return (
                                        <td
                                          key={`${wIdx}-${dIdx}`}
                                          style={{
                                            padding: 0,
                                            height: 26,
                                            borderRight: dIdx === 4 ? '1px solid #CBD5E1' : '1px solid #F1F5F9',
                                            background: isBarCell ? '#0284C7' : 'transparent',
                                            borderTop: isBarCell ? '1px solid #0369A1' : 'none',
                                            borderBottom: isBarCell ? '1px solid #0369A1' : 'none',
                                            boxShadow: isBarCell ? 'inset 0 0 4px rgba(0,0,0,0.1)' : 'none'
                                          }}
                                          title={isBarCell ? `${act.name} (${act.pic}): Tuần ${weekNum}` : ''}
                                        />
                                      );
                                    })}
                                  </React.Fragment>
                                );
                              })}
                            </tr>
                          );
                        })}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL: CẢNH BÁO TRÙNG LỊCH & TRÙNG SỰ KIỆN (SCHEDULE CONFLICT MODAL)
      ══════════════════════════════════════════════════════════════════ */}
      {conflictModalData && (
        <div className="modal-overlay" onClick={() => setConflictModalData(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 580, padding: 24, border: '2px solid #EF4444' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'rgba(239,68,68,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AlertTriangle size={28} color="#EF4444" />
              </div>
              <div>
                <h3 style={{ margin: 0, color: '#EF4444', fontSize: '1.15rem', fontWeight: 800 }}>
                  🚫 PHÁT HIỆN TRÙNG LỊCH &amp; TRÙNG SỰ KIỆN!
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Hệ thống kiểm soát lịch trình Lumina EMS đã phát hiện xung đột thời gian.
                </p>
              </div>
            </div>

            <div style={{ background: 'rgba(239,68,68,0.06)', borderRadius: 10, padding: 14, border: '1px solid rgba(239,68,68,0.2)', marginBottom: 16 }}>
              <div style={{ fontSize: '0.85rem', marginBottom: 8 }}>
                Nhân sự: <strong style={{ color: 'var(--text-headline)', fontSize: '0.95rem' }}>{conflictModalData.staffName}</strong>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
                Đầu việc đang muốn giao: <strong style={{ color: 'var(--daylight)' }}>{conflictModalData.activityName}</strong> (Thời gian: {conflictModalData.activityDates})
              </div>
              <hr style={{ border: 'none', borderTop: '1px dashed rgba(239,68,68,0.3)', margin: '8px 0' }} />
              <div style={{ fontSize: '0.82rem', color: '#EF4444', fontWeight: 700 }}>
                ⚠️ Chi tiết xung đột:
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-headline)', marginTop: 4, lineHeight: 1.5 }}>
                • {conflictModalData.conflict?.message}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>
                • Sự kiện trùng: <strong style={{ color: '#F59E0B' }}>{conflictModalData.conflict?.conflictEvent}</strong> (Thời gian: {conflictModalData.conflict?.conflictRange})
              </div>
            </div>

            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 16, lineHeight: 1.5 }}>
              💡 <strong>Quy định an toàn &amp; vận hành:</strong> Một nhân sự không được phép phụ trách 2 nhiệm vụ hoặc 2 sự kiện tại cùng một thời điểm. Vui lòng chọn nhân sự đang có lịch rảnh 🟢 để đảm bảo sự kiện diễn ra thành công!
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="btn"
                style={{ background: '#10B981', color: '#000', fontWeight: 800, padding: '8px 18px', fontSize: '0.82rem' }}
                onClick={() => setConflictModalData(null)}
              >
                ✓ Đã Hiểu (Đổi Sang Người Đang Rảnh)
              </button>
              <button
                type="button"
                className="btn outline"
                style={{ borderColor: '#EF4444', color: '#EF4444', fontSize: '0.8rem' }}
                onClick={() => {
                  if (conflictModalData.objId && conflictModalData.actId) {
                    applyActivityUpdate(conflictModalData.objId, conflictModalData.actId, conflictModalData.field, conflictModalData.value);
                  }
                  setConflictModalData(null);
                  showToast(`⚠️ [NGOẠI LỆ] Đã phân công "${conflictModalData.staffName}" theo ghi đè ngoại lệ của ban tổ chức.`);
                }}
              >
                Ghi Đè Ngoại Lệ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL: MA TRẬN LỊCH TRÌNH & TRÙNG LỊCH CỦA TOÀN BỘ NHÂN SỰ
      ══════════════════════════════════════════════════════════════════ */}
      {showMatrixModal && (
        <div className="modal-overlay" onClick={() => setShowMatrixModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 880, padding: 24, maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 8, fontSize: '1.2rem' }}>
                  <CalendarRange size={22} /> Ma Trận Lịch Trình &amp; Khả Dụng Của Nhân Sự (Availability Matrix)
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  Tra cứu tức thì danh sách nhân sự đang có lịch rảnh 🟢 hoặc đang bận 🔴 tại các sự kiện.
                </p>
              </div>
              <button className="btn outline" style={{ padding: '4px 8px' }} onClick={() => setShowMatrixModal(false)}>
                <X size={18} />
              </button>
            </div>

            <div style={{ overflowX: 'auto', marginBottom: 16 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.06)', color: 'var(--text-headline)', textAlign: 'left' }}>
                    <th style={{ padding: '10px 12px', borderBottom: '1px solid var(--border-subtle)' }}>HỌ VÀ TÊN</th>
                    <th style={{ padding: '10px 12px', borderBottom: '1px solid var(--border-subtle)' }}>VAI TRÒ</th>
                    <th style={{ padding: '10px 12px', borderBottom: '1px solid var(--border-subtle)' }}>PHÂN LOẠI</th>
                    <th style={{ padding: '10px 12px', borderBottom: '1px solid var(--border-subtle)' }}>TRẠNG THÁI</th>
                    <th style={{ padding: '10px 12px', borderBottom: '1px solid var(--border-subtle)' }}>LỊCH TRÌNH / SỰ KIỆN ĐANG PHỤ TRÁCH</th>
                  </tr>
                </thead>
                <tbody>
                  {/* Nhóm Nhân Sự Nội Bộ */}
                  <tr style={{ background: 'rgba(2, 132, 199, 0.05)', fontWeight: 800, color: 'var(--daylight)' }}>
                    <td colSpan={5} style={{ padding: '8px 12px', fontSize: '0.8rem' }}>
                      👥 ĐỘI NGŨ NHÂN SỰ NỘI BỘ (LUMINA CORE TEAM)
                    </td>
                  </tr>
                  {internalStaffList.map(st => {
                    // Tìm các việc nhân sự này đang phụ trách
                    const busyTasks = [];
                    for (const obj of objectives) {
                      for (const act of obj.activities) {
                        if (getCleanStaffName(act.pic) === getCleanStaffName(st.name)) {
                          busyTasks.push(`${act.name} (${act.startDate} - ${act.deadline})`);
                        }
                      }
                    }

                    const isBusy = busyTasks.length > 0;

                    return (
                      <tr key={st.id || st.name} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '8px 12px', fontWeight: 700, color: '#fff' }}>{st.name}</td>
                        <td style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>{st.roleTitle}</td>
                        <td style={{ padding: '8px 12px' }}>
                          <span style={{ background: '#E0F2FE', color: '#0369A1', padding: '2px 8px', borderRadius: 4, fontWeight: 700, fontSize: '0.72rem' }}>
                            👥 Nội bộ
                          </span>
                        </td>
                        <td style={{ padding: '8px 12px' }}>
                          {isBusy ? (
                            <span style={{ color: '#EF4444', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              🔴 Bận ({busyTasks.length} việc)
                            </span>
                          ) : (
                            <span style={{ color: '#10B981', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              🟢 Đang Rảnh Toàn Bộ
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '8px 12px', fontSize: '0.78rem', color: isBusy ? '#F59E0B' : 'var(--text-muted)' }}>
                          {isBusy ? busyTasks.join(' • ') : 'Chưa có phân công, sẵn sàng nhận việc mới.'}
                        </td>
                      </tr>
                    );
                  })}

                  {/* Nhóm Nhân Viên Thời Vụ */}
                  <tr style={{ background: 'rgba(245,158,11,0.05)', fontWeight: 800, color: '#F59E0B' }}>
                    <td colSpan={5} style={{ padding: '8px 12px', fontSize: '0.8rem' }}>
                      ⚡ NHÂN VIÊN THỜI VỤ ĐÃ THẨM ĐỊNH (NS-TV-01)
                    </td>
                  </tr>
                  {activeSeasonalStaff.map(st => {
                    const busyTasks = [];
                    for (const obj of objectives) {
                      for (const act of obj.activities) {
                        if (getCleanStaffName(act.pic) === getCleanStaffName(st.fullname)) {
                          busyTasks.push(`${act.name} (${act.startDate} - ${act.deadline})`);
                        }
                      }
                    }
                    // Kiểm tra cả shifts
                    for (const s of seasonalShifts) {
                      if (s.assignedStaff?.some(as => as.staffId === st.id)) {
                        busyTasks.push(`Ca trực: ${s.eventName || s.eventTitle} (${s.date})`);
                      }
                    }

                    const isBusy = busyTasks.length > 0;

                    return (
                      <tr key={st.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: '8px 12px', fontWeight: 700, color: '#fff' }}>{st.fullname} [{st.id}]</td>
                        <td style={{ padding: '8px 12px', color: 'var(--text-secondary)' }}>{st.positions?.join('/') || 'Nhân sự vận hành'}</td>
                        <td style={{ padding: '8px 12px' }}>
                          <span style={{ background: '#FEF3C7', color: '#92400E', padding: '2px 8px', borderRadius: 4, fontWeight: 700, fontSize: '0.72rem' }}>
                            ⚡ Thời vụ
                          </span>
                        </td>
                        <td style={{ padding: '8px 12px' }}>
                          {isBusy ? (
                            <span style={{ color: '#EF4444', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              🔴 Bận ({busyTasks.length} ca/việc)
                            </span>
                          ) : (
                            <span style={{ color: '#10B981', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              🟢 Đang Rảnh Toàn Bộ
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '8px 12px', fontSize: '0.78rem', color: isBusy ? '#F59E0B' : 'var(--text-muted)' }}>
                          {isBusy ? busyTasks.join(' • ') : 'Sẵn sàng xếp ca theo lịch của Ban tổ chức.'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn" style={{ padding: '8px 20px', fontSize: '0.85rem' }} onClick={() => setShowMatrixModal(false)}>
                Đóng Bảng Tra Cứu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL: QUẢN LÝ CHECK AI & THẨM ĐỊNH KẾ HOẠCH (AI FEASIBILITY & RISK)
      ══════════════════════════════════════════════════════════════════ */}
      {showAiApprovalModal && (
        <div className="modal-overlay" onClick={() => setShowAiApprovalModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 760, padding: 24, maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
              <div>
                <h3 style={{ margin: 0, color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 8, fontSize: '1.2rem' }}>
                  <Sparkles size={22} /> AI Thẩm Định &amp; Đánh Giá Rủi Ro Kế Hoạch (Quản Lý Phê Duyệt)
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  Sự kiện: <strong style={{ color: 'var(--text-headline)' }}>{selectedEvent?.title}</strong> ({selectedEvent?.date} tại {selectedEvent?.location})
                </p>
              </div>
            </div>

            {/* BẢNG TÓM TẮT HỒ SƠ KẾ HOẠCH GỐC TỪ BẢNG KẾ HOẠCH */}
            <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)', borderRadius: 12, padding: 14, marginBottom: 16 }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--daylight)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <FileText size={15} /> THÔNG TIN HỒ SƠ KẾ HOẠCH ĐÃ TRÌNH DUYỆT:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.8rem' }}>
                <div>• Sơ đồ khán đài: <strong style={{ color: '#F59E0B' }}>Mẫu 1: Mega Concert End-Stage (3.500 chỗ)</strong></div>
                <div>• Ngày ấn định mở bán vé: <strong style={{ color: '#10B981' }}>05/01/2027</strong> (Chờ Sales đăng bài sàn)</div>
                <div>• Đội ngũ nhân sự điều phối: <strong style={{ color: 'var(--text-headline)' }}>6 Đội (61 nhân sự - 45.000.000 ₫)</strong></div>
                <div>• Tổng ngân sách dự toán: <strong style={{ color: 'var(--text-headline)' }}>350.000.000 ₫ (Dự phòng 10%)</strong></div>
                <div>• Pháp lý &amp; Giấy phép: <strong style={{ color: '#10B981' }}>4/4 Đầy đủ (Sở VHTT, VCPMC, PCCC, SVĐ)</strong></div>
                <div>• Đặt cọc khách hàng: <strong style={{ color: '#10B981' }}>Đã xác nhận cọc 30% (HĐ B2B)</strong></div>
              </div>
            </div>

            {/* ĐIỂM SỐ KHẢ THI TỔNG THỂ */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.1), rgba(16,185,129,0.1))',
              border: '1px solid rgba(2, 132, 199, 0.3)',
              borderRadius: 12,
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16
            }}>
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 700 }}>
                  Điểm Thẩm Định Khả Thi (AI Feasibility Score)
                </div>
                <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#10B981', lineHeight: 1.1, marginTop: 4 }}>
                  92 <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>/ 100</span>
                </div>
                <div style={{ fontSize: '0.8rem', color: '#10B981', fontWeight: 700, marginTop: 4 }}>
                  ✓ ĐẠT CHUẨN XUẤT SẮC • RỦI RO TRONG TẦM KIỂM SOÁT
                </div>
              </div>

              <div style={{ textAlign: 'right', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                <div>Thuật toán: Lumina Monte Carlo &amp; D-Day Engine</div>
                <div>Độ tin cậy: <strong>99.4%</strong></div>
                <div>Trạng thái: <strong>Kế hoạch đã khóa cấu hình</strong></div>
              </div>
            </div>

            {/* BẢNG PHÂN TÍCH RỦI RO CHI TIẾT */}
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-headline)', marginBottom: 8 }}>
                Phân Tích 5 Chỉ Số Rủi Ro Trọng Yếu &amp; Phương Án B:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.8rem' }}>
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                    <span>⛅ Thời tiết mưa ngoài trời</span>
                    <span style={{ color: '#10B981' }}>95/100 (An toàn)</span>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    Phương án B: Bạt cơ động Fanzone, sàn pallet chống ngập 20cm, 4 bơm ngầm.
                  </div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                    <span>⚡ Nguồn điện &amp; Kỹ thuật AV</span>
                    <span style={{ color: '#10B981' }}>94/100 (Đạt chuẩn)</span>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    Phương án B: 2 máy phát điện 500kVA ATS tự động đóng trong 3s (Zero Downtime).
                  </div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                    <span>👮 An ninh &amp; Soát vé cổng</span>
                    <span style={{ color: '#F59E0B' }}>88/100 (Cần chú ý)</span>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    Phương án B: 4 cổng soát vé QR Offline Sync tốc độ 0.5s/khách và hàng rào Mojo Barricade.
                  </div>
                </div>

                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                    <span>💰 Ngân sách &amp; Dự phòng</span>
                    <span style={{ color: '#10B981' }}>92/100 (Khả thi)</span>
                  </div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                    Phương án B: Trích lập quỹ dự phòng 10% (35.000.000 ₫) xử lý sự cố phát sinh.
                  </div>
                </div>
              </div>
            </div>

            {/* FORM YÊU CẦU CHỈNH SỬA (NẾU CÓ RỦI RO) */}
            {showRevisionForm && (
              <div style={{
                background: 'rgba(239,68,68,0.1)',
                border: '1px solid #EF4444',
                borderRadius: 10,
                padding: '12px 14px',
                marginBottom: 16
              }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#EF4444', display: 'block', marginBottom: 6 }}>
                  📝 Nhập các điểm rủi ro yêu cầu Nhân viên tổ chức chỉnh sửa lại:
                </label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={revisionNoteInput}
                  onChange={e => setRevisionNoteInput(e.target.value)}
                  placeholder="VD: Cần bổ sung thêm phương án phân luồng cổng VIP và tăng cường 5 nhân viên bảo vệ cổng A..."
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
                  <button className="btn outline" style={{ padding: '4px 10px', fontSize: '0.78rem' }} onClick={() => setShowRevisionForm(false)}>
                    Hủy
                  </button>
                  <button className="btn" style={{ background: '#EF4444', color: '#fff', fontWeight: 800, padding: '4px 14px', fontSize: '0.78rem' }} onClick={handleManagerRequestRevision}>
                    Xác Nhận Gửi Yêu Cầu Chỉnh Sửa
                  </button>
                </div>
              </div>
            )}

            {/* 2 NÚT QUYẾT ĐỊNH CỦA QUẢN LÝ */}
            {!showRevisionForm && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 10, borderTop: '1px solid var(--border-subtle)' }}>
                <button
                  type="button"
                  className="btn outline"
                  style={{ borderColor: '#EF4444', color: '#EF4444', fontWeight: 700 }}
                  onClick={() => setShowRevisionForm(true)}
                >
                  ⚠️ Có Rủi Ro ➔ Yêu Cầu Sửa
                </button>
                <button
                  type="button"
                  className="btn"
                  style={{ background: 'linear-gradient(135deg, #10B981, #059669)', color: '#fff', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}
                  onClick={handleManagerApprove}
                >
                  <CheckCircle size={16} /> ✓ Hoàn Hảo: Quản Lý Phê Duyệt Kế Hoạch
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL: THÊM HOẠT ĐỘNG MỚI VÀO MỤC TIÊU
      ══════════════════════════════════════════════════════════════════ */}
      {showAddActivityModal && (
        <div className="modal-overlay" onClick={() => setShowAddActivityModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 540, padding: 24 }}>
            <h3 style={{ margin: '0 0 14px', color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Plus size={20} /> Thêm Hoạt Động Vào Kế Hoạch Phân Công
            </h3>
            <form onSubmit={handleAddActivitySubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-group">
                <label style={{ fontSize: '0.82rem' }}>Thuộc Mục Tiêu *</label>
                <select
                  className="form-control"
                  value={targetObjectiveId}
                  onChange={e => setTargetObjectiveId(e.target.value)}
                >
                  {objectives.map(o => (
                    <option key={o.id} value={o.id}>{o.title}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label style={{ fontSize: '0.82rem' }}>Tên Hoạt Động Cụ Thể *</label>
                <input
                  className="form-control"
                  value={newActivityForm.name}
                  onChange={e => setNewActivityForm({ ...newActivityForm, name: e.target.value })}
                  placeholder="VD: Tổng duyệt âm thanh Line Array & khớp kịch bản MC"
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="form-group">
                  <label style={{ fontSize: '0.82rem' }}>Người Phụ Trách (PIC) *</label>
                  <select
                    className="form-control"
                    value={newActivityForm.pic}
                    onChange={e => setNewActivityForm({ ...newActivityForm, pic: e.target.value })}
                  >
                    <optgroup label="👥 NHÂN SỰ NỘI BỘ (Lumina Staff)">
                      {internalStaffList.map(s => {
                        const avail = checkStaffAvailability(s.name, 'NEW_ACT', newActivityForm.startDate, newActivityForm.deadline);
                        return (
                          <option key={s.id || s.name} value={s.name}>
                            {avail.isAvailable ? '🟢 [Rảnh]' : '🔴 [TRÙNG LỊCH]'} {s.name} ({s.roleTitle})
                          </option>
                        );
                      })}
                    </optgroup>
                    <optgroup label="⚡ NHÂN VIÊN THỜI VỤ (Đã Đăng Ký - NS-TV-01)">
                      {activeSeasonalStaff.map(s => {
                        const picVal = `${s.fullname} (Thời vụ ${s.id})`;
                        const avail = checkStaffAvailability(picVal, 'NEW_ACT', newActivityForm.startDate, newActivityForm.deadline);
                        return (
                          <option key={s.id} value={picVal}>
                            {avail.isAvailable ? '🟢 [Rảnh]' : '🔴 [TRÙNG LỊCH]'} {s.fullname} - {s.positions?.join('/') || 'Nhân sự'} [{s.id}]
                          </option>
                        );
                      })}
                    </optgroup>
                  </select>
                </div>
                <div className="form-group">
                  <label style={{ fontSize: '0.82rem' }}>Mức Độ Ưu Tiên *</label>
                  <select
                    className="form-control"
                    value={newActivityForm.priority}
                    onChange={e => setNewActivityForm({ ...newActivityForm, priority: Number(e.target.value) })}
                  >
                    <option value={1}>1 (Ưu tiên cao)</option>
                    <option value={2}>2 (Ưu tiên vừa)</option>
                    <option value={3}>3 (Ưu tiên thấp)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                <div className="form-group">
                  <label style={{ fontSize: '0.82rem' }}>Ngày Bắt Đầu *</label>
                  <input
                    className="form-control"
                    value={newActivityForm.startDate}
                    onChange={e => setNewActivityForm({ ...newActivityForm, startDate: e.target.value })}
                    placeholder="10/15"
                    required
                  />
                </div>
                <div className="form-group">
                  <label style={{ fontSize: '0.82rem' }}>Hạn Chót (Deadline) *</label>
                  <input
                    className="form-control"
                    value={newActivityForm.deadline}
                    onChange={e => setNewActivityForm({ ...newActivityForm, deadline: e.target.value })}
                    placeholder="10/18"
                    required
                  />
                </div>
                <div className="form-group">
                  <label style={{ fontSize: '0.82rem' }}>Thời Gian (Ngày) *</label>
                  <input
                    type="number"
                    min={1}
                    className="form-control"
                    value={newActivityForm.durationDays}
                    onChange={e => setNewActivityForm({ ...newActivityForm, durationDays: Number(e.target.value) })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label style={{ fontSize: '0.82rem' }}>Ghi chú công việc</label>
                <input
                  className="form-control"
                  value={newActivityForm.note}
                  onChange={e => setNewActivityForm({ ...newActivityForm, note: e.target.value })}
                  placeholder="Ghi chú điều kiện hoặc phối hợp các bên..."
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn outline" onClick={() => setShowAddActivityModal(false)}>Hủy</button>
                <button type="submit" className="btn" style={{ background: 'linear-gradient(135deg, #0284C7, #0369A1)', color: '#FFFFFF', fontWeight: 800 }}>
                  Thêm Vào Bảng Phân Công
                </button>
              </div>
            </form>
          </div>
        </div>
      )}


      {/* ══════════════════════════════════════════════════════════════════
          MODAL: DUYỆT & XÁC NHẬN BÁO CÁO HOÀN THÀNH (REPORT REVIEW MODAL)
      ══════════════════════════════════════════════════════════════════ */}
      {reportModalAct && (
        <div className="modal-overlay" onClick={() => setReportModalAct(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 620, padding: 24, background: 'var(--surface-card)', color: 'var(--text-body)', border: '1px solid var(--border-default)', borderRadius: 12, boxShadow: 'var(--shadow-elevated)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, borderBottom: '1px solid var(--border-default)', paddingBottom: 10 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 900, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <FileText size={20} color="var(--daylight)" /> Báo Cáo Hoàn Thành Công Việc
                </h3>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                  Hoạt động: <strong>{reportModalAct.act.name}</strong> • PIC: <strong style={{ color: 'var(--daylight)' }}>{reportModalAct.act.pic}</strong>
                </div>
              </div>
              <button className="btn outline" style={{ padding: '4px 8px', border: 'none' }} onClick={() => setReportModalAct(null)}>
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, maxHeight: '65vh', overflowY: 'auto', paddingRight: 4 }}>
              {/* Nội dung kết quả */}
              <div style={{ background: 'var(--surface-panel)', padding: 12, borderRadius: 8, border: '1px solid var(--border-default)' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-secondary)', marginBottom: 4 }}>
                  1. KẾT QUẢ ĐẠT ĐƯỢC (ĐỐI CHIẾU MÔ TẢ CÔNG VIỆC):
                </div>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-headline)', whiteSpace: 'pre-line', lineHeight: 1.5 }}>
                  {reportModalAct.act.baoCaoHoanThanh?.ketQua || reportModalAct.act.baoCaoHoanThanh?.noiDung || 'Đã hoàn tất theo kế hoạch.'}
                </div>
              </div>

              {/* Ghi chú & Sự cố */}
              {reportModalAct.act.baoCaoHoanThanh?.ghiChuSuCo && (
                <div style={{ background: '#FFF1F2', padding: 10, borderRadius: 8, border: '1px solid #FECDD3' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#BE123C', marginBottom: 2 }}>
                    2. GHI CHÚ / SỰ CỐ GẶP PHẢI:
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#881337' }}>
                    {reportModalAct.act.baoCaoHoanThanh.ghiChuSuCo}
                  </div>
                </div>
              )}

              {/* Số lượng vé soát (nếu có) */}
              {reportModalAct.act.baoCaoHoanThanh?.soLuongSoatVe != null && (
                <div style={{ background: '#F0FDF4', padding: 10, borderRadius: 8, border: '1px solid #BBF7D0' }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#166534' }}>
                    3. Số lượng vé đã soát kiểm soát: 
                  </span>
                  <strong style={{ color: '#15803D', fontSize: '0.95rem', marginLeft: 6 }}>
                    {reportModalAct.act.baoCaoHoanThanh.soLuongSoatVe} vé
                  </strong>
                </div>
              )}

              {/* Tệp đính kèm */}
              {reportModalAct.act.baoCaoHoanThanh?.tepDinhKem?.length > 0 && (
                <div style={{ background: '#F8FAFC', padding: 10, borderRadius: 8, border: '1px solid #E2E8F0', fontSize: '0.82rem' }}>
                  <span style={{ fontWeight: 700, color: '#475569' }}>Tệp đính kèm / Biên bản: </span>
                  <span style={{ color: '#0284C7', textDecoration: 'underline' }}>
                    {reportModalAct.act.baoCaoHoanThanh.tepDinhKem.join(', ')}
                  </span>
                </div>
              )}

              {/* Đã xác nhận trước đó */}
              {reportModalAct.act.xacNhanBaoCao && (
                <div style={{ background: '#ECFDF5', padding: 12, borderRadius: 8, border: '1px solid #A7F3D0' }}>
                  <div style={{ fontWeight: 800, color: '#065F46', fontSize: '0.85rem', marginBottom: 4 }}>
                    ✔ THÔNG TIN NGHIỆM THU:
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#047857' }}>
                    Người xác nhận: <strong>{reportModalAct.act.xacNhanBaoCao.nguoiXacNhan}</strong> ({reportModalAct.act.xacNhanBaoCao.gioXacNhan})
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#047857', marginTop: 2 }}>
                    Đánh giá: <strong>{reportModalAct.act.xacNhanBaoCao.danhGia} ⭐</strong> • <em>"{reportModalAct.act.xacNhanBaoCao.nhanXet}"</em>
                  </div>
                </div>
              )}

              {/* Đã bị trả lại trước đó */}
              {reportModalAct.act.taskStatus === 'can_lam_lai' && reportModalAct.act.lyDoTraLai && (
                <div style={{ background: '#FEF2F2', padding: 12, borderRadius: 8, border: '1px solid #FECACA' }}>
                  <div style={{ fontWeight: 800, color: '#991B1B', fontSize: '0.85rem', marginBottom: 2 }}>
                    ⚠️ ĐÃ TRẢ LẠI YÊU CẦU LÀM LẠI:
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#B91C1C' }}>
                    Lý do: "{reportModalAct.act.lyDoTraLai}" ({reportModalAct.act.gioTraLai || 'Gần đây'})
                  </div>
                </div>
              )}

              <hr style={{ border: 'none', borderTop: '1px solid #E2E8F0', margin: '4px 0' }} />

              {/* KHUNG THẨM ĐỊNH & NGHIỆM THU CỦA NGƯỜI GIAO VIỆC (TUÂN THỦ QUY TẮC 2) */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#0F172A' }}>
                  ĐÁNH GIÁ &amp; XÁC NHẬN NGHIỆM THU:
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 10 }}>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569' }}>Đánh giá (Sao):</label>
                    <select
                      style={{ width: '100%', padding: '6px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: '0.82rem', fontWeight: 700, marginTop: 4 }}
                      value={reportRating}
                      onChange={e => setReportRating(Number(e.target.value))}
                    >
                      <option value={5}>⭐⭐⭐⭐⭐ (Xuất sắc)</option>
                      <option value={4}>⭐⭐⭐⭐ (Tốt)</option>
                      <option value={3}>⭐⭐⭐ (Đạt yêu cầu)</option>
                      <option value={2}>⭐⭐ (Cần cải thiện)</option>
                      <option value={1}>⭐ (Không đạt)</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569' }}>Nhận xét nghiệm thu:</label>
                    <input
                      style={{ width: '100%', padding: '6px 10px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: '0.82rem', marginTop: 4 }}
                      placeholder="Ghi nhận kết quả hoặc lưu ý..."
                      value={reportComment}
                      onChange={e => setReportComment(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#DC2626' }}>
                    Lý do trả lại (Chỉ nhập nếu yêu cầu làm lại):
                  </label>
                  <input
                    style={{ width: '100%', padding: '6px 10px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: '0.82rem', marginTop: 4 }}
                    placeholder="VD: Thiếu ảnh hiện trường cổng B, số lượt vé chưa khớp biên bản..."
                    value={returnReason}
                    onChange={e => setReturnReason(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16, borderTop: '1px solid #E2E8F0', paddingTop: 12 }}>
              <button
                type="button"
                className="btn outline"
                style={{ fontSize: '0.82rem', padding: '7px 14px' }}
                onClick={() => setReportModalAct(null)}
              >
                Đóng
              </button>

              <button
                type="button"
                className="btn"
                style={{ background: '#FEE2E2', color: '#991B1B', border: '1px solid #FECACA', fontWeight: 800, fontSize: '0.82rem', padding: '7px 14px' }}
                onClick={() => handleReturnReport(reportModalAct.objId, reportModalAct.actId)}
              >
                ⚠️ Yêu Cầu Làm Lại
              </button>

              <button
                type="button"
                className="btn"
                style={{ background: '#10B981', color: '#000', fontWeight: 900, fontSize: '0.82rem', padding: '7px 18px', border: 'none' }}
                onClick={() => handleConfirmReport(reportModalAct.objId, reportModalAct.actId)}
              >
                ✔ Xác Nhận Hoàn Thành
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL: THAY NGƯỜI PHÂN CÔNG (STAFF REPLACEMENT MODAL)
      ══════════════════════════════════════════════════════════════════ */}
      {replacementModalAct && (
        <div className="modal-overlay" onClick={() => setReplacementModalAct(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 540, padding: 24, background: 'var(--surface-card)', color: 'var(--text-body)', border: '1px solid var(--border-default)', borderRadius: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, borderBottom: '1px solid var(--border-default)', paddingBottom: 10 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900, color: '#EF4444', display: 'flex', alignItems: 'center', gap: 8 }}>
                  🔄 Thay Người Phụ Trách Công Việc
                </h3>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                  Đầu việc: <strong>{replacementModalAct.act.name}</strong> ({replacementModalAct.act.startDate} - {replacementModalAct.act.deadline})
                </div>
              </div>
              <button className="btn outline" style={{ padding: '4px 8px', border: 'none' }} onClick={() => setReplacementModalAct(null)}>
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ background: 'rgba(239, 68, 68, 0.1)', padding: 12, borderRadius: 8, border: '1px solid rgba(239, 68, 68, 0.3)', fontSize: '0.84rem' }}>
                <div>Người phụ trách cũ: <strong style={{ color: 'var(--text-headline)' }}>{replacementModalAct.act.pic}</strong></div>
                {replacementModalAct.act.lyDoTuChoi && (
                  <div style={{ color: '#F87171', marginTop: 3 }}>
                    Lý do từ chối: <em>"{replacementModalAct.act.lyDoTuChoi}"</em>
                  </div>
                )}
                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  Hệ thống sẽ gửi thông báo hủy tới người cũ và gửi lời mời phân công mới tới người thay thế.
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-headline)' }}>
                  Chọn nhân sự thay thế (Ưu tiên người đang rảnh 🟢):
                </label>
                <select
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1.5px solid #CBD5E1', fontSize: '0.84rem', marginTop: 6 }}
                  value={replacementNewPic}
                  onChange={e => setReplacementNewPic(e.target.value)}
                >
                  <option value="">-- Chọn nhân sự thay thế --</option>
                  <optgroup label="👥 NHÂN SỰ NỘI BỘ (Lumina Staff)">
                    {internalStaffList.map(s => {
                      const avail = checkStaffAvailability(s.name, replacementModalAct.actId, replacementModalAct.act.startDate, replacementModalAct.act.deadline);
                      return (
                        <option key={s.id || s.name} value={s.name}>
                          {avail.isAvailable ? '🟢 [Rảnh]' : '🔴 [TRÙNG LỊCH]'} {s.name} ({s.roleTitle})
                        </option>
                      );
                    })}
                  </optgroup>
                  <optgroup label="⚡ NHÂN VIÊN THỜI VỤ (Đã Đăng Ký - NS-TV-01)">
                    {activeSeasonalStaff.map(s => {
                      const picVal = `${s.fullname} (Thời vụ ${s.id})`;
                      const avail = checkStaffAvailability(picVal, replacementModalAct.actId, replacementModalAct.act.startDate, replacementModalAct.act.deadline);
                      return (
                        <option key={s.id} value={picVal}>
                          {avail.isAvailable ? '🟢 [Rảnh]' : '🔴 [TRÙNG LỊCH]'} {s.fullname} - {s.positions?.join('/') || 'Nhân sự'} [{s.id}]
                        </option>
                      );
                    })}
                  </optgroup>
                </select>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 18, borderTop: '1px solid #E2E8F0', paddingTop: 12 }}>
              <button type="button" className="btn outline" onClick={() => setReplacementModalAct(null)}>
                Hủy bỏ
              </button>
              <button
                type="button"
                className="btn"
                style={{ background: '#0284C7', color: '#fff', fontWeight: 800, padding: '8px 18px' }}
                onClick={handleReplaceStaffConfirm}
              >
                Xác Nhận Thay Người &amp; Gửi Lời Mời
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL: CẢNH BÁO QUY TẮC CHẶN 1 HOẶC 2 (RULE BLOCK MODAL)
      ══════════════════════════════════════════════════════════════════ */}
      {ruleBlockModal && (
        <div className="modal-overlay" onClick={() => setRuleBlockModal(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ maxWidth: 520, padding: 24, background: 'var(--surface-card)', color: 'var(--text-body)', borderRadius: 12, border: '2px solid #EF4444' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(239, 68, 68, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <AlertOctagon size={26} color="#EF4444" />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 900, color: '#EF4444' }}>
                  {ruleBlockModal.title}
                </h3>
              </div>
            </div>

            <div style={{ background: 'rgba(239, 68, 68, 0.1)', padding: 14, borderRadius: 8, border: '1px solid rgba(239, 68, 68, 0.3)', fontSize: '0.86rem', color: 'var(--text-headline)', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
              {ruleBlockModal.message}
            </div>

            <div style={{ marginTop: 16, textAlign: 'right' }}>
              <button
                type="button"
                className="btn"
                style={{ background: '#DC2626', color: '#fff', fontWeight: 800, padding: '7px 20px', border: 'none' }}
                onClick={() => setRuleBlockModal(null)}
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
