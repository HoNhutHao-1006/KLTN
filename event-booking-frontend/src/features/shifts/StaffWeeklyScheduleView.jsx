import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Calendar, ChevronLeft, ChevronRight, Clock, MapPin, User,
  Edit3, DollarSign, AlertCircle, CheckCircle2, Shield, Eye,
  Search, Filter, Plus, ArrowRight, X, Check, Phone, Mail,
  Sparkles, Award, Camera, Upload
} from 'lucide-react';
import { seasonalWorkflowService } from '../personnel/seasonalWorkflowService';
import { UPLOAD_AVATAR_URL, resolveFileUrl } from '../../api/config';
import { parseTaskDateToDateObj } from '../organizer/TaskAssignmentBoard';

function getMondayOfDate(inputDate) {
  const base = inputDate instanceof Date && !isNaN(inputDate.getTime()) ? new Date(inputDate) : new Date();
  base.setHours(0, 0, 0, 0);
  const day = base.getDay(); // 0 = CN, 1 = Thứ 2
  const diff = day === 0 ? -6 : 1 - day;
  base.setDate(base.getDate() + diff);
  return base;
}

// Format tiền VND
const formatVND = (num) => {
  if (num === null || num === undefined) return '0 ₫';
  return Number(num).toLocaleString('vi-VN') + ' ₫';
};

// ═══════════════════════════════════════════════════════════════════════
// ROSTER NHÂN SỰ CHUẨN LUMINA EMS (Đồng bộ với Master Directory & HR)
// ═══════════════════════════════════════════════════════════════════════
const ROSTER_STAFF = [
  {
    id: 'NV-001',
    code: 'NV-001',
    fullname: 'Nguyễn Thị Tuyết',
    role: 'Chuyên viên Nhân sự & Tuyển dụng (HR)',
    gender: 'Nữ',
    phone: '0796.123.824',
    email: 'tuyet.nguyen@lumina.vn',
    address: 'Tòa nhà The Sun Avenue, P. An Phú, TP. Thủ Đức, TP.HCM',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=260&q=80',
    hourlyRate: 110000
  },
  {
    id: 'NV-007',
    code: 'NV-007',
    fullname: 'Lê Hoàng Gia Hỉ',
    role: 'Quản lý Vận hành Sự kiện & Quan hệ Nghệ sĩ',
    gender: 'Nữ',
    phone: '0796.123.824',
    email: 'giahi.le@lumina.vn',
    address: 'Landmark 81, P.22, Q. Bình Thạnh, TP.HCM',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=260&q=80',
    hourlyRate: 160000
  },
  {
    id: 'NV-002',
    code: 'NV-002',
    fullname: 'Nguyễn Văn Phúc',
    role: 'Đạo diễn Sân khấu & Tổng điều phối',
    gender: 'Nam',
    phone: '0912.345.678',
    email: 'phuc.nguyen@lumina.vn',
    address: '123 Lê Lợi, P. Bến Nghé, Q.1, TP.HCM',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=260&q=80',
    hourlyRate: 180000
  },
  {
    id: 'NV-003',
    code: 'NV-003',
    fullname: 'Nguyễn Trung Kiên',
    role: 'Trưởng ban Kỹ thuật Âm thanh & Ánh sáng (AV)',
    gender: 'Nam',
    phone: '0987.654.321',
    email: 'kien.nguyen@lumina.vn',
    address: '45 Hai Bà Trưng, P. Bến Nghé, Q.1, TP.HCM',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=260&q=80',
    hourlyRate: 150000
  },
  {
    id: 'NV-004',
    code: 'NV-004',
    fullname: 'Lê Văn Khánh',
    role: 'Giám sát Phòng vé & Vận hành Box Office',
    gender: 'Nam',
    phone: '0909.123.456',
    email: 'khanh.le@lumina.vn',
    address: '87 Nguyễn Trãi, P. Bến Thành, Q.1, TP.HCM',
    avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=260&q=80',
    hourlyRate: 115000
  },
  {
    id: 'NV-005',
    code: 'NV-005',
    fullname: 'Phạm Thị Mai',
    role: 'Trưởng ban Điều phối Khán đài & Soát vé',
    gender: 'Nữ',
    phone: '0977.123.456',
    email: 'mai.pham@lumina.vn',
    address: '16 Trần Hưng Đạo, P. Phan Chu Trinh, Hoàn Kiếm, Hà Nội',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=260&q=80',
    hourlyRate: 110000
  },
  {
    id: 'NV-006',
    code: 'NV-006',
    fullname: 'Huỳnh Hồ Hoài Nam',
    role: 'Kỹ thuật viên Màn hình LED & Visual Effects',
    gender: 'Nam',
    phone: '0935.478.365',
    email: 'nam.huynh@lumina.vn',
    address: '215 Điện Biên Phủ, P.15, Q. Bình Thạnh, TP.HCM',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=260&q=80',
    hourlyRate: 105000
  },
  {
    id: 'NV-008',
    code: 'NV-008',
    fullname: 'Nguyễn Tiến Chung',
    role: 'Kỹ sư Hệ thống Điện & Chiếu sáng Sân khấu',
    gender: 'Nam',
    phone: '0944.123.456',
    email: 'chung.nguyen@lumina.vn',
    address: '56 Lê Duẩn, P. Bến Nghé, Q.1, TP.HCM',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=260&q=80',
    hourlyRate: 140000
  },
  {
    id: 'NV-009',
    code: 'NV-009',
    fullname: 'Trần Văn Sơn',
    role: 'Đội trưởng An ninh & Giám sát An toàn Khán giả',
    gender: 'Nam',
    phone: '0955.123.456',
    email: 'son.tran@lumina.vn',
    address: '34 Đồng Khởi, P. Bến Nghé, Q.1, TP.HCM',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=260&q=80',
    hourlyRate: 125000
  },
  {
    id: 'TV-001',
    code: 'TV-001',
    fullname: 'Nguyễn Văn An',
    role: 'Nhân viên Thời vụ (Soát vé & Hướng dẫn khán đài)',
    gender: 'Nam',
    phone: '0912.345.678',
    email: 'an.nguyen.seasonal@lumina.vn',
    address: '45 Lê Văn Sỹ, P.13, Q.3, TP.HCM',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=260&q=80',
    hourlyRate: 60000
  },
  {
    id: 'TV-002',
    code: 'TV-002',
    fullname: 'Trần Thị Bình',
    role: 'Nhân viên Thời vụ (An ninh & Kiểm soát vòng ngoài)',
    gender: 'Nữ',
    phone: '0987.654.321',
    email: 'binh.tran.seasonal@lumina.vn',
    address: '88 Cách Mạng Tháng 8, P.7, Q.3, TP.HCM',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=260&q=80',
    hourlyRate: 65000
  },
  {
    id: 'NV-VMQ',
    code: 'CTV-001',
    fullname: 'Vũ Minh Quân',
    role: 'Nhân viên vận hành (Cộng tác viên / Thời vụ)',
    gender: 'Nam',
    phone: '0912.888.999',
    email: 'quan.vu@lumina.vn',
    address: '280 An Dương Vương, P.4, Q.5, TP.HCM',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=260&q=80',
    hourlyRate: 85000
  }
];

// ═══════════════════════════════════════════════════════════════════════
// MA TRẬN CA LÀM VIỆC ĐỘC LẬP THEO TỪNG NHÂN SỰ (KHÔNG BỊ TRÙNG LẶP)
// ═══════════════════════════════════════════════════════════════════════
const STAFF_SCHEDULE_REGISTRY = {
  // 1. Nguyễn Thị Tuyết (HR)
  'NV-001': [
    {
      id: 'CA-HR-01',
      eventName: 'Tập huấn & Tiếp nhận Nhân sự Thời vụ',
      date: '2025-12-01', // Thứ 2
      shiftType: 'SANG',
      startTime: '08:00',
      endTime: '12:30',
      hours: 4.5,
      location: 'Phòng Hội Thảo - VP Điều Hành',
      role: 'Chủ trì Khóa đào tạo & Cấp thẻ nhân sự'
    },
    {
      id: 'CA-HR-02',
      eventName: 'Giám sát Điểm danh FaceID Cổng B',
      date: '2025-12-03', // Thứ 4
      shiftType: 'CHIEU',
      startTime: '13:30',
      endTime: '17:30',
      hours: 4.0,
      location: 'Cổng Check-in Nhân sự Số 2',
      role: 'Kiểm soát Điểm danh & Nhận diện khuôn mặt'
    },
    {
      id: 'CA-HR-03',
      eventName: 'Chốt Bảng công & Quyết toán Ca Đêm',
      date: '2025-12-05', // Thứ 6
      shiftType: 'TOI',
      startTime: '18:00',
      endTime: '22:00',
      hours: 4.0,
      location: 'Phòng Điều Hành Nhân Sự',
      role: 'Đối soát Giờ làm & Thù lao cộng tác viên'
    }
  ],

  // 2. Lê Hoàng Gia Hỉ (Quản lý Vận hành Sự kiện)
  'NV-007': [
    {
      id: 'CA-OPS-01',
      eventName: 'Họp Tổng Duyệt Kỹ Thuật Âm Thanh',
      date: '2025-12-02', // Thứ 3
      shiftType: 'SANG',
      startTime: '08:30',
      endTime: '13:30',
      hours: 5.0,
      location: 'Sân Vận Động Quân Khu 7',
      role: 'Điều Phối Trực Ca Kỹ Thuật'
    },
    {
      id: 'CA-OPS-02',
      eventName: 'Giám Sát Soát Vé Cổng VIP A',
      date: '2025-12-04', // Thứ 5
      shiftType: 'CHIEU',
      startTime: '14:00',
      endTime: '18:00',
      hours: 4.0,
      location: 'Cổng A - Khu Khán Đài VIP',
      role: 'Trưởng Ca Soát Vé'
    },
    {
      id: 'CA-OPS-03',
      eventName: 'Liveshow Âm Nhạc KOSMIK',
      date: '2025-12-06', // Thứ 7
      shiftType: 'TOI',
      startTime: '18:00',
      endTime: '22:30',
      hours: 4.5,
      location: 'Sân Khấu Chính',
      role: 'Chỉ Huy Điều Phối Hiện Trường'
    }
  ],

  // 3. Nguyễn Văn Phúc (Đạo diễn Sân khấu)
  'NV-002': [
    {
      id: 'CA-DIR-01',
      eventName: 'Chạy Kịch Bản Visual LED & Cue Ánh Sáng',
      date: '2025-12-02', // Thứ 3
      shiftType: 'TOI',
      startTime: '18:30',
      endTime: '22:30',
      hours: 4.0,
      location: 'Bàn Điều Khiển FOH Sân Khấu',
      role: 'Đạo Diễn Visual & Ánh Sáng'
    },
    {
      id: 'CA-DIR-02',
      eventName: 'Nghiệm Thu Sân Khấu & Giàn Nâng Nghệ Sĩ',
      date: '2025-12-04', // Thứ 5
      shiftType: 'SANG',
      startTime: '08:30',
      endTime: '13:00',
      hours: 4.5,
      location: 'Khu Vực Sân Khấu Trung Tâm',
      role: 'Giám Sát Kỹ Thuật Kết Cấu Sân Khấu'
    },
    {
      id: 'CA-DIR-03',
      eventName: 'Tổng Đạo Diễn Sân Khấu Đêm Diễn KOSMIK',
      date: '2025-12-06', // Thứ 7
      shiftType: 'TOI',
      startTime: '17:00',
      endTime: '23:30',
      hours: 6.5,
      location: 'FOH Control Room',
      role: 'Tổng Chỉ Huy Sân Khấu Trực Tiếp'
    }
  ],

  // 4. Nguyễn Trung Kiên (AV Audio Lead)
  'NV-003': [
    {
      id: 'CA-AV-01',
      eventName: 'Cân Chỉnh Hệ Thống Loa Line Array L-Acoustics',
      date: '2025-12-01', // Thứ 2
      shiftType: 'CHIEU',
      startTime: '14:00',
      endTime: '18:00',
      hours: 4.0,
      location: 'Khán Đài Khu A & B',
      role: 'Kỹ Sư Cân Chỉnh Âm Học (System Tuning)'
    },
    {
      id: 'CA-AV-02',
      eventName: 'Kiểm Tra Tần Số Sóng Không Dây & In-ear',
      date: '2025-12-03', // Thứ 4
      shiftType: 'SANG',
      startTime: '08:30',
      endTime: '13:00',
      hours: 4.5,
      location: 'Khu Kỹ Thuật Backstage',
      role: 'Quản Lý Dải Tần Sóng Micro Ca Sĩ'
    },
    {
      id: 'CA-AV-03',
      eventName: 'Vận Hành Bàn Mixer FOH Liveshow',
      date: '2025-12-06', // Thứ 7
      shiftType: 'TOI',
      startTime: '16:30',
      endTime: '23:00',
      hours: 6.5,
      location: 'FOH Audio Desk',
      role: 'Kỹ Sư Trộn Âm Thanh FOH Trực Tiếp'
    }
  ],

  // 5. Lê Văn Khánh (Box Office Supervisor)
  'NV-004': [
    {
      id: 'CA-BOX-01',
      eventName: 'Cài Đặt Máy In Vé & Bàn Giao Phôi Thẻ',
      date: '2025-12-02', // Thứ 3
      shiftType: 'CHIEU',
      startTime: '14:00',
      endTime: '18:00',
      hours: 4.0,
      location: 'Quầy Vé Trung Tâm',
      role: 'Giám Sát Phần Mềm Box Office'
    },
    {
      id: 'CA-BOX-02',
      eventName: 'Mở Cổng Đổi Vòng Tay & Check-in VIP',
      date: '2025-12-04', // Thứ 5
      shiftType: 'SANG',
      startTime: '08:00',
      endTime: '13:30',
      hours: 5.5,
      location: 'Phòng Vé Box Office Cổng 1',
      role: 'Phụ Trách Quầy Đổi Thẻ VIP'
    },
    {
      id: 'CA-BOX-03',
      eventName: 'Trực Ca Xử Lý Vé Lỗi & Quản Lý Doanh Thu',
      date: '2025-12-06', // Thứ 7
      shiftType: 'CHIEU',
      startTime: '14:00',
      endTime: '20:30',
      hours: 6.5,
      location: 'Phòng Vé Trung Tâm',
      role: 'Quản Lý Phòng Vé Giờ Cao Điểm'
    }
  ],

  // 6. Phạm Thị Mai (Khán đài & Soát vé)
  'NV-005': [
    {
      id: 'CA-FOH-01',
      eventName: 'Tập Huấn Đội Ngũ Tình Nguyện Viên Soát Vé',
      date: '2025-12-03', // Thứ 4
      shiftType: 'CHIEU',
      startTime: '14:00',
      endTime: '17:30',
      hours: 3.5,
      location: 'Khu Vực Khán Đài C-D',
      role: 'Đào Tạo Quy Trình Quét QR & Phân Làn'
    },
    {
      id: 'CA-FOH-02',
      eventName: 'Thử Nghiệm Cổng Quét Mã QR Tự Động',
      date: '2025-12-05', // Thứ 6
      shiftType: 'CHIEU',
      startTime: '14:30',
      endTime: '18:00',
      hours: 3.5,
      location: 'Cổng Soát Vé Phía Tây',
      role: 'Kiểm Tra Tốc Độ Quét & Đường Truyền'
    },
    {
      id: 'CA-FOH-03',
      eventName: 'Trưởng Ca Soát Vé Khán Đài GA Đêm Diễn',
      date: '2025-12-06', // Thứ 7
      shiftType: 'TOI',
      startTime: '16:30',
      endTime: '22:30',
      hours: 6.0,
      location: 'Cổng Vào Chính Khán Đài GA',
      role: 'Tổng Chỉ Huy Cửa Vào Khán Giả'
    }
  ],

  // 7. Nguyễn Văn An (Thời vụ - Soát vé)
  'TV-001': [
    {
      id: 'CA-TV1-01',
      eventName: 'Hỗ Trợ Dán Biển Chỉ Dẫn & Rào Phân Làn',
      date: '2025-12-04', // Thứ 5
      shiftType: 'CHIEU',
      startTime: '14:00',
      endTime: '18:00',
      hours: 4.0,
      location: 'Sảnh Đón Khách Khu A',
      role: 'Nhân viên Hỗ trợ Chuẩn bị Hiện trường'
    },
    {
      id: 'CA-TV1-02',
      eventName: 'Trực Ca Soát Vé & Quét Mã QR Cổng Đông',
      date: '2025-12-06', // Thứ 7
      shiftType: 'TOI',
      startTime: '17:30',
      endTime: '22:00',
      hours: 4.5,
      location: 'Cổng Soát Vé Số 3',
      role: 'Nhân viên Soát vé & Đeo vòng tay'
    }
  ],

  // 8. Trần Thị Bình (Thời vụ - An ninh)
  'TV-002': [
    {
      id: 'CA-TV2-01',
      eventName: 'Trực Chốt An Ninh Kiểm Soát Lối Đi VIP',
      date: '2025-12-02', // Thứ 3
      shiftType: 'SANG',
      startTime: '08:00',
      endTime: '13:00',
      hours: 5.0,
      location: 'Cổng An Ninh Số 1',
      role: 'Kiểm tra Thẻ ra vào Khu vực VIP'
    },
    {
      id: 'CA-TV2-02',
      eventName: 'Bảo Vệ Hàng Rào Cách Ly Khán Đài Sân Khấu',
      date: '2025-12-06', // Thứ 7
      shiftType: 'TOI',
      startTime: '17:00',
      endTime: '23:00',
      hours: 6.0,
      location: 'Rào Chắn FOH & Sân Khấu',
      role: 'An Ninh Giám Sát Trật Tự Khán Giả'
    }
  ],

  // 9. Vũ Minh Quân (Cộng tác viên / Thời vụ - Vận hành hiện trường)
  'NV-VMQ': [
    {
      id: 'CA-VMQ-01',
      eventName: 'Trực Ca Vận Hành & Soát Vé Cổng Khán Đài B',
      date: '2025-12-02', // Thứ 3
      shiftType: 'SANG',
      startTime: '08:00',
      endTime: '13:00',
      hours: 5.0,
      location: 'Cổng Khán Đài B - Sân Vận Động',
      role: 'Nhân viên Soát vé & Đeo vòng tay'
    },
    {
      id: 'CA-VMQ-02',
      eventName: 'Hỗ Trợ Điều Phối Luồng Khán Giả Khu Vực Fanzone',
      date: '2025-12-04', // Thứ 5
      shiftType: 'CHIEU',
      startTime: '13:30',
      endTime: '17:30',
      hours: 4.0,
      location: 'Khu Vực Check-in Fanzone',
      role: 'Kiểm soát vòng tay & Điều hướng khán giả'
    },
    {
      id: 'CA-VMQ-03',
      eventName: 'Kiểm Soát An Ninh & Hướng Dẫn Ra Về Sau Sự Kiện',
      date: '2025-12-06', // Thứ 7
      shiftType: 'TOI',
      startTime: '18:00',
      endTime: '22:30',
      hours: 4.5,
      location: 'Cửa Ra Cổng Chính',
      role: 'Hướng dẫn di chuyển & Đảm bảo an toàn'
    }
  ]
};

// Kiểm tra quyền hạn nhân sự (Chỉ HR, Quản lý, Admin mới được xem lịch người khác)
export const isPrivilegedRole = (user) => {
  if (!user || !user.role) return false;
  const r = String(user.role).toUpperCase().trim();
  return ['HR', 'HR_MANAGER', 'HR_STAFF', 'CHUYEN_VIEN_HR', 'MANAGER', 'BUSINESS_ADMINISTRATOR', 'ADMIN', 'QUAN_LY', 'QUAN_TRI'].includes(r);
};

// Hàm dựng hồ sơ nhân sự chuẩn từ currentUser
export const buildStaffFromCurrentUser = (user) => {
  if (!user) return ROSTER_STAFF[0];
  
  // 1. TÌM KIẾM TRONG KHO DỮ LIỆU NHÂN SỰ CỦA HR ĐỂ LẤY THÔNG TIN THỰC TẾ ĐÃ NHẬP
  let hrMatch = null;
  try {
    const d1 = JSON.parse(localStorage.getItem('lumina_staff_directory_v4_real') || '[]');
    const d2 = JSON.parse(localStorage.getItem('lumina_staff_list') || '[]');
    const combined = [...(Array.isArray(d1) ? d1 : []), ...(Array.isArray(d2) ? d2 : [])];
    
    const cleanUserPhone = (user.phone || '').replace(/\D/g, '');
    const cleanUserEmail = (user.email || '').toLowerCase().trim();
    const cleanUserFullname = (user.fullname || user.name || '').toLowerCase().trim();
    
    hrMatch = combined.find(s => {
      const sPhone = (s.phone || '').replace(/\D/g, '');
      const sEmail = (s.email || '').toLowerCase().trim();
      const sName = (s.fullname || s.name || '').toLowerCase().trim();
      
      if (cleanUserPhone && sPhone && cleanUserPhone === sPhone) return true;
      if (cleanUserEmail && sEmail && cleanUserEmail === sEmail) return true;
      if (cleanUserFullname && sName && cleanUserFullname === sName) return true;
      if (user.username && (s.id === user.username || s.username === user.username)) return true;
      return false;
    });
  } catch (_) {}

  // 2. Tìm kiếm trong ROSTER_STAFF mặc định
  const match = ROSTER_STAFF.find(s => 
    (user.id && s.id === user.id) ||
    (user.code && s.code === user.code) ||
    (user.fullname && s.fullname?.toLowerCase().trim() === user.fullname?.toLowerCase().trim()) ||
    (user.name && s.fullname?.toLowerCase().trim() === user.name?.toLowerCase().trim()) ||
    (user.email && s.email?.toLowerCase().trim() === user.email?.toLowerCase().trim()) ||
    (user.fullname && user.fullname.includes('Quân') && s.id === 'NV-VMQ')
  );

  const roleDisplay = user.viTri || user.roleTitle || hrMatch?.role || (
    user.role === 'COLLABORATOR' ? 'Nhân viên vận hành (Cộng tác viên / Thời vụ)' :
    user.role === 'FIELD_STAFF' ? 'Nhân viên hiện trường' :
    user.role === 'EMPLOYEE' ? 'Nhân viên chính thức' :
    user.role === 'TICKET_STAFF' ? 'Nhân viên soát vé & Điều phối' :
    match?.role || 'Nhân sự vận hành sự kiện'
  );

  // Xác định giới tính chính xác: hrMatch.gender -> user.gender -> match.gender
  const resolvedGender = hrMatch?.gender || (user.gender && user.gender !== 'Nam' ? user.gender : null) || user.gender || match?.gender || 'Nữ';
  const isFemale = resolvedGender === 'Nữ' || resolvedGender === 'FEMALE';
  const defaultAvatar = isFemale
    ? 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=260&q=80'
    : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=260&q=80';

  // Xác định địa chỉ chính xác: hrMatch.address -> user.address
  const resolvedAddress = hrMatch?.address || (user.address && user.address !== 'Chưa cập nhật địa chỉ' ? user.address : '') || match?.address || 'Chưa cập nhật địa chỉ';
  const resolvedPhone = hrMatch?.phone || user.phone || match?.phone || 'Chưa cập nhật SĐT';
  const resolvedSalary = user.salary || hrMatch?.salary || 0;
  const resolvedAvatar = user.avatar || hrMatch?.avatar || match?.avatar || defaultAvatar;

  return {
    id: user.id || user._id || hrMatch?.id || match?.id || 'NV-001',
    username: user.username || match?.username || '',
    code: user.employeeCode || user.code || hrMatch?.id || user.username || match?.code || (user.role === 'COLLABORATOR' ? 'CTV-001' : 'NV-001'),
    fullname: user.fullname || user.name || hrMatch?.fullname || match?.fullname || 'Nhân viên Lumina',
    role: roleDisplay,
    gender: resolvedGender,
    phone: resolvedPhone,
    email: user.email || hrMatch?.email || match?.email || `${user.username || 'nhanvien'}@lumina.vn`,
    address: resolvedAddress,
    avatar: resolvedAvatar,
    hourlyRate: user.hourlyRate || match?.hourlyRate || (resolvedSalary ? Math.round(resolvedSalary / 176) : (user.role === 'COLLABORATOR' ? 85000 : 110000))
  };
};

export default function StaffWeeklyScheduleView({ currentUser, shifts = [], events = [], onEditProfile, onUserUpdate }) {
  // Xác định quyền hạn: chỉ HR và Quản lý mới được đổi xem nhân sự khác
  const isPrivileged = useMemo(() => isPrivilegedRole(currentUser), [currentUser]);

  // Khởi tạo nhân sự đang chọn xem lịch
  const [selectedStaff, setSelectedStaff] = useState(() => {
    if (currentUser) {
      return buildStaffFromCurrentUser(currentUser);
    }
    return ROSTER_STAFF[0]; // Mặc định nếu không có user
  });

  // Tự động đồng bộ hồ sơ khi currentUser thay đổi (khi nạp xong từ API me)
  useEffect(() => {
    if (currentUser) {
      if (!isPrivileged) {
        // Nhân viên thông thường: BẮT BUỘC chỉ hiển thị thông tin chính mình
        setSelectedStaff(buildStaffFromCurrentUser(currentUser));
      } else {
        // HR hoặc Quản lý: nếu chưa chọn ai hoặc đang ở mặc định thì ưu tiên profile của chính mình
        setSelectedStaff(prev => {
          if (!prev || prev.id === 'NV-001' || prev.id === 'NV-VMQ') {
            return buildStaffFromCurrentUser(currentUser);
          }
          return prev;
        });
      }
    }
  }, [currentUser, isPrivileged]);

  // Modal chỉnh sửa thông tin nhân sự
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({});

  // Tham chiếu và xử lý chọn tệp ảnh từ máy tính
  const scheduleFileInputRef = useRef(null);

  const handleImageFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Đọc ngay thành DataURL để hiển thị lập tức không cần chờ máy chủ
    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      if (uploadEvent.target?.result) {
        setEditFormData(p => ({ ...p, avatar: uploadEvent.target.result }));
      }
    };
    reader.readAsDataURL(file);

    // Đồng thời thử gọi upload API nếu có
    try {
      const fd = new FormData();
      fd.append('avatar', file);
      fetch(UPLOAD_AVATAR_URL, { method: 'POST', body: fd })
        .then(res => res.json())
        .then(data => {
          if (data?.fileUrl) {
            setEditFormData(p => ({ ...p, avatar: resolveFileUrl(data.fileUrl) }));
          }
        })
        .catch(() => {});
    } catch (_) {}
  };

  // Tuần làm việc (tự động nhảy tới tuần có ca làm/nhiệm vụ hoặc tuần hiện tại)
  const [currentWeekStart, setCurrentWeekStart] = useState(() => getMondayOfDate(new Date()));
  const userNavigatedWeekRef = useRef(false);
  const [scheduleSyncTick, setScheduleSyncTick] = useState(0);

  useEffect(() => {
    const handleSync = () => setScheduleSyncTick(t => t + 1);
    window.addEventListener('focus', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('focus', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  // Chọn kỳ lương
  const [payrollPeriod, setPayrollPeriod] = useState('2026-12');
  const [showPayrollDetail, setShowPayrollDetail] = useState(false);

  // Tính 7 ngày trong tuần được chọn
  const weekDays = useMemo(() => {
    const days = [];
    const base = new Date(currentWeekStart);
    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const dayIdx = d.getDay(); // 0 là Chủ nhật, 1 là Thứ 2
      const dayLabel = dayIdx === 1 ? 'Thứ 2' :
                       dayIdx === 2 ? 'Thứ 3' :
                       dayIdx === 3 ? 'Thứ 4' :
                       dayIdx === 4 ? 'Thứ 5' :
                       dayIdx === 5 ? 'Thứ 6' :
                       dayIdx === 6 ? 'Thứ 7' : 'Chủ nhật';

      const dateStr = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
      const isoDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

      days.push({
        dateObj: d,
        dayLabel,
        dateFormatted: dateStr,
        isoDate
      });
    }
    return days;
  }, [currentWeekStart]);

  const weekRangeText = `${weekDays[0]?.dateFormatted} - ${weekDays[6]?.dateFormatted}`;

  // Điều hướng tuần
  const handlePrevWeek = () => {
    userNavigatedWeekRef.current = true;
    const next = new Date(currentWeekStart);
    next.setDate(next.getDate() - 7);
    setCurrentWeekStart(next);
  };

  const handleNextWeek = () => {
    userNavigatedWeekRef.current = true;
    const next = new Date(currentWeekStart);
    next.setDate(next.getDate() + 7);
    setCurrentWeekStart(next);
  };

  // Lấy danh sách ca làm việc & công việc WBS được giao cho nhân sự
  const staffShifts = useMemo(() => {
    const combinedShifts = [];
    const seenKeys = new Set();
    const pushUnique = (item) => {
      const k = `${item.date}|${item.shiftType}|${item.eventName}`;
      if (seenKeys.has(k)) return;
      seenKeys.add(k);
      combinedShifts.push(item);
    };

    // 1. Mảng shifts truyền trực tiếp từ props (ví dụ từ FieldStaffPage / getMyCaLam)
    if (Array.isArray(shifts) && shifts.length > 0) {
      shifts.forEach((s, idx) => {
        const rawDate = s.ngay || s.date || '2026-12-12';
        const isoDate = rawDate.includes('T') ? rawDate.split('T')[0] : rawDate;
        const startTime = s.gioVao ? (s.gioVao.includes('T') ? s.gioVao.substring(11, 16) : s.gioVao) : '08:00';
        const endTime = s.gioRa ? (s.gioRa.includes('T') ? s.gioRa.substring(11, 16) : s.gioRa) : '13:00';
        const startH = parseInt(startTime.split(':')[0] || '8', 10);
        const shiftType = startH < 14 ? 'SANG' : startH < 18 ? 'CHIEU' : 'TOI';
        pushUnique({
          id: s.id || `CA-PROP-${idx}`,
          eventName: s.tenSuKien || s.viTriLabel || s.viTri || s.khuVuc || 'Ca trực vận hành sự kiện',
          date: isoDate,
          shiftType,
          startTime,
          endTime,
          hours: s.soGio || 4.5,
          location: s.khuVuc || s.cong || 'Địa điểm sự kiện',
          role: s.viTriLabel || selectedStaff.role
        });
      });
    }

    // 2. Tra cứu trong STAFF_SCHEDULE_REGISTRY (nếu có)
    const registryMatch =
      STAFF_SCHEDULE_REGISTRY[selectedStaff.id] ||
      STAFF_SCHEDULE_REGISTRY[selectedStaff.code] ||
      (() => {
        const staffKey = Object.keys(STAFF_SCHEDULE_REGISTRY).find(k => {
          const match = ROSTER_STAFF.find(r => r.id === k);
          return match && selectedStaff.fullname && match.fullname.toLowerCase() === selectedStaff.fullname.toLowerCase();
        });
        return staffKey ? STAFF_SCHEDULE_REGISTRY[staffKey] : null;
      })();
    if (Array.isArray(registryMatch)) {
      registryMatch.forEach(pushUnique);
    }

    // 3. Kiểm tra trong seasonalWorkflowService
    try {
      const swShifts = seasonalWorkflowService.getShifts();
      if (Array.isArray(swShifts)) {
        const cleanSelectedName = (selectedStaff.fullname || '').replace(/\s*\(.*\)/, '').trim().toLowerCase();
        swShifts
          .filter(s =>
            s.assignedStaff?.some(st => {
              const stClean = (st.staffName || '').replace(/\s*\(.*\)/, '').trim().toLowerCase();
              return (
                st.staffId === selectedStaff.id ||
                st.staffId === selectedStaff.code ||
                st.staffId === selectedStaff.username ||
                (cleanSelectedName && stClean === cleanSelectedName)
              );
            })
          )
          .forEach((s, idx) => {
            const rawDate = s.date || '2026-12-12';
            const startTime = s.startTime || '08:00';
            const endTime = s.endTime || '13:00';
            const startH = parseInt(startTime.split(':')[0] || '8', 10);
            const shiftType = startH < 14 ? 'SANG' : startH < 18 ? 'CHIEU' : 'TOI';
            pushUnique({
              id: s.id || `CA-SW-${idx}`,
              eventName: s.eventName || 'Ca trực vận hành sự kiện',
              date: rawDate,
              shiftType,
              startTime,
              endTime,
              hours: s.hours || 4.5,
              location: s.location || 'Địa điểm sự kiện',
              role: selectedStaff.role
            });
          });
      }
    } catch (_) {}

    // 4. ĐỒNG BỘ TRỰC TIẾP CÁC CÔNG VIỆC PHÂN CÔNG TỪ BẢNG WBS (lumina_event_objectives_*)
    try {
      const cleanName = (selectedStaff.fullname || '').replace(/\s*\(.*\)/, '').trim().toLowerCase();
      const cleanUser = (selectedStaff.username || selectedStaff.code || '').trim().toLowerCase();

      const eventMetaMap = new Map();
      if (Array.isArray(events)) {
        events.forEach(ev => {
          if (ev?.id) eventMetaMap.set(String(ev.id), ev);
        });
      }
      try {
        const localPlans = JSON.parse(localStorage.getItem('local_event_plans') || '[]');
        if (Array.isArray(localPlans)) {
          localPlans.forEach(lp => {
            if (lp?.id && !eventMetaMap.has(String(lp.id))) {
              eventMetaMap.set(String(lp.id), lp);
            }
          });
        }
      } catch (_) {}

      const objectiveKeys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('lumina_event_objectives_') && k !== 'lumina_event_objectives_default') {
          objectiveKeys.push(k);
        }
      }

      objectiveKeys.forEach(storageKey => {
        const evtId = storageKey.replace('lumina_event_objectives_', '');
        const evtMeta = eventMetaMap.get(evtId);
        const evtTitle = evtMeta?.title || 'Dự án sự kiện';
        const evtLocation = evtMeta?.location || 'Địa điểm sự kiện';

        let objs = [];
        try {
          objs = JSON.parse(localStorage.getItem(storageKey) || '[]');
        } catch (_) {}
        if (!Array.isArray(objs)) return;

        objs.forEach(obj => {
          (obj.activities || []).forEach(act => {
            if (act.assignmentStatus === 'tu_choi') return;
            const picRaw = String(act.pic || '').trim().toLowerCase();
            const picClean = picRaw.replace(/\s*\(.*\)/, '').trim();
            if (!picClean) return;

            const isMine =
              (cleanName && (picClean === cleanName || picRaw.includes(cleanName))) ||
              (cleanUser && cleanUser.length > 2 && picRaw.includes(cleanUser));
            if (!isMine) return;

            const startD = parseTaskDateToDateObj(act.startDate, act.deadline);
            const endD = parseTaskDateToDateObj(act.deadline, act.startDate) || startD;
            if (!startD || isNaN(startD.getTime())) return;

            const safeEnd = endD && endD >= startD ? endD : startD;
            const nameLower = String(act.name || '').toLowerCase();
            const isEvening = nameLower.includes('d-day') || nameLower.includes('đêm') || nameLower.includes('soát vé') || nameLower.includes('chốt chặn');
            const shiftType = isEvening ? 'TOI' : act.priority === 2 ? 'CHIEU' : 'SANG';
            const startTime = shiftType === 'TOI' ? '18:00' : shiftType === 'CHIEU' ? '14:00' : '08:30';
            const endTime = shiftType === 'TOI' ? '22:00' : shiftType === 'CHIEU' ? '18:00' : '12:30';

            const cur = new Date(startD);
            cur.setHours(0, 0, 0, 0);
            const limitDate = new Date(safeEnd);
            limitDate.setHours(0, 0, 0, 0);
            let safetyCount = 0;

            while (cur <= limitDate && safetyCount < 31) {
              const isoDate = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
              pushUnique({
                id: `${evtId}-${act.id}-${isoDate}`,
                eventName: `${evtTitle} — ${act.name}`,
                date: isoDate,
                shiftType,
                startTime,
                endTime,
                hours: 4,
                location: evtLocation,
                role: selectedStaff.role
              });
              cur.setDate(cur.getDate() + 1);
              safetyCount++;
            }
          });
        });
      });
    } catch (_) {}

    return combinedShifts;
  }, [selectedStaff, shifts, events, scheduleSyncTick]);

  // Xác định tuần trọng tâm có lịch làm việc gần nhất (hoặc tuần hiện tại nếu trống)
  const primaryWeekStart = useMemo(() => {
    if (staffShifts.length > 0) {
      const sortedDates = staffShifts
        .map(s => s.date)
        .filter(Boolean)
        .sort();
      if (sortedDates.length > 0) {
        const todayIso = new Date().toISOString().slice(0, 10);
        const upcoming = sortedDates.find(d => d >= todayIso) || sortedDates[sortedDates.length - 1];
        const [y, m, day] = upcoming.split('-').map(Number);
        if (y && m && day) {
          return getMondayOfDate(new Date(y, m - 1, day));
        }
      }
    }
    return getMondayOfDate(new Date());
  }, [staffShifts]);

  useEffect(() => {
    userNavigatedWeekRef.current = false;
  }, [selectedStaff?.id, selectedStaff?.fullname]);

  useEffect(() => {
    if (!userNavigatedWeekRef.current) {
      setCurrentWeekStart(primaryWeekStart);
    }
  }, [primaryWeekStart]);

  const handleResetToCurrent = () => {
    userNavigatedWeekRef.current = false;
    setCurrentWeekStart(primaryWeekStart);
  };

  // Phân bổ ca vào ô ma trận [ngày][ca: SÁNG, CHIỀU, TỐI]
  const getShiftsForCell = (isoDate, shiftCategory) => {
    return staffShifts.filter(s => {
      if (s.date !== isoDate) return false;
      if (s.shiftType === shiftCategory) return true;

      const startH = parseInt(s.startTime?.split(':')[0] || '9', 10);
      if (shiftCategory === 'SANG' && startH < 14) return true;
      if (shiftCategory === 'CHIEU' && startH >= 14 && startH < 18) return true;
      if (shiftCategory === 'TOI' && startH >= 18) return true;
      return false;
    });
  };

  // Tính toán số liệu bảng lương theo nhân sự đang chọn
  const payrollStats = useMemo(() => {
    const totalHours = staffShifts.reduce((acc, s) => acc + (s.hours || 4), 0);
    const completedShifts = staffShifts.length;
    const rate = selectedStaff.hourlyRate || 80000;
    const totalAmount = totalHours * rate;
    return {
      totalHours,
      completedShifts,
      rate,
      totalAmount
    };
  }, [staffShifts, selectedStaff]);

  // Xử lý đổi nhân viên khi chọn từ dropdown
  const handleSelectStaffChange = (e) => {
    const staffId = e.target.value;
    const found = ROSTER_STAFF.find(s => s.id === staffId);
    if (found) {
      setSelectedStaff(found);
      setShowPayrollDetail(false); // Reset bảng lương khi đổi nhân viên
    }
  };

  // Mở modal sửa thông tin
  const handleOpenEdit = () => {
    setEditFormData({ ...selectedStaff });
    setIsEditModalOpen(true);
  };

  // Lưu thông tin sau khi sửa
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const updated = { ...selectedStaff, ...editFormData };
    setSelectedStaff(updated);
    setIsEditModalOpen(false);

    // 1. Cập nhật localStorage currentUser
    try {
      const saved = JSON.parse(localStorage.getItem('currentUser') || '{}');
      saved.fullname = updated.fullname;
      saved.gender = updated.gender;
      saved.address = updated.address;
      saved.phone = updated.phone;
      saved.roleTitle = updated.role;
      if (updated.avatar) saved.avatar = updated.avatar;
      localStorage.setItem('currentUser', JSON.stringify(saved));
      if (onUserUpdate) onUserUpdate(saved);
      if (onEditProfile) onEditProfile(saved);
    } catch (_) {}

    // 2. Cập nhật danh mục nhân sự HR (kho thực tế)
    try {
      const staffKey = 'lumina_staff_directory_v4_real';
      const staffList = JSON.parse(localStorage.getItem(staffKey) || '[]');
      const idx = staffList.findIndex(s => 
        (s.id && (s.id === updated.id || s.id === updated.code)) ||
        (s.phone && updated.phone && s.phone.replace(/\D/g, '') === updated.phone.replace(/\D/g, '')) ||
        (s.fullname && updated.fullname && s.fullname.toLowerCase().trim() === updated.fullname.toLowerCase().trim())
      );
      if (idx !== -1) {
        staffList[idx] = {
          ...staffList[idx],
          fullname: updated.fullname,
          gender: updated.gender,
          address: updated.address,
          phone: updated.phone,
          role: updated.role,
          avatar: updated.avatar || staffList[idx].avatar
        };
        localStorage.setItem(staffKey, JSON.stringify(staffList));
      }
    } catch (_) {}

    // 3. Đồng bộ lên Backend GraphQL
    try {
      const uid = currentUser?.id || currentUser?._id;
      if (uid) {
        await fetchGraphQL(`
          mutation UpdateUser($id: ID!, $fullname: String, $phone: String, $address: String, $gender: String, $roleTitle: String, $avatar: String) {
            updateUserProfile(id: $id, fullname: $fullname, phone: $phone, address: $address, gender: $gender, roleTitle: $roleTitle, avatar: $avatar) {
              id fullname address gender phone roleTitle avatar
            }
          }
        `, {
          id: uid,
          fullname: updated.fullname,
          phone: updated.phone,
          address: updated.address,
          gender: updated.gender,
          roleTitle: updated.role,
          avatar: updated.avatar || ''
        });
      }
    } catch (err) {
      console.warn('Lỗi đồng bộ hồ sơ nhân viên lên server:', err);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* ══ BỐ CỤC CHÍNH 2 CỘT: HỒ SƠ NHÂN SỰ + LỊCH LÀM VIỆC TUẦN ══ */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 340px) 1fr', gap: 24, alignItems: 'start' }}>
        
        {/* ── CỘT TRÁI: THÔNG TIN HỒ SƠ NHÂN SỰ ── */}
        <div style={{
          background: '#FFFFFF',
          borderRadius: 16,
          border: '1px solid #E2E8F0',
          padding: '28px 22px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center'
        }}>
          {/* AVATAR TRÒN LỚN - CÓ THỂ BẤM ĐỂ CHỈNH SỬA / CHỌN ẢNH */}
          <div
            onClick={handleOpenEdit}
            title="Bấm vào để đổi ảnh đại diện / thông tin nhân sự"
            style={{
              width: 110,
              height: 110,
              borderRadius: '50%',
              overflow: 'hidden',
              border: '3px solid #1877F2',
              boxShadow: '0 4px 14px rgba(24, 119, 242, 0.2)',
              marginBottom: 16,
              background: '#F1F5F9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              cursor: 'pointer'
            }}
          >
            <img
              src={selectedStaff.avatar}
              alt={selectedStaff.fullname}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              onError={(e) => {
                e.target.onerror = null;
                e.target.src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=260&q=80';
              }}
            />
            <div style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              background: 'rgba(0,0,0,0.5)',
              color: '#FFFFFF',
              fontSize: '0.65rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              padding: '2px 0',
              fontWeight: 600
            }}>
              <Camera size={11} /> Đổi ảnh
            </div>
          </div>

          {/* HỌ VÀ TÊN & CHỨC VỤ CHUẨN SỰ KIỆN */}
          <h2 style={{ margin: '0 0 6px', fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>
            {selectedStaff.fullname}
          </h2>
          <div style={{
            fontSize: '0.8rem',
            color: '#1D4ED8',
            fontWeight: 700,
            background: '#EFF6FF',
            padding: '4px 12px',
            borderRadius: 20,
            marginBottom: 14,
            display: 'inline-block'
          }}>
            {selectedStaff.role}
          </div>

          {/* MÃ NHÂN VIÊN & GIỚI TÍNH */}
          <div style={{ fontSize: '0.82rem', color: '#475569', display: 'flex', gap: 14, marginBottom: 18, fontWeight: 500 }}>
            <span>Mã nhân viên: <strong style={{ color: '#0F172A' }}>{selectedStaff.code || selectedStaff.id}</strong></span>
            <span>•</span>
            <span>Giới tính: <strong style={{ color: '#0F172A' }}>{selectedStaff.gender || 'Nữ'}</strong></span>
          </div>

          {/* KHỐI THÔNG TIN LIÊN HỆ */}
          <div style={{ width: '100%', textAlign: 'left', borderTop: '1px solid #F1F5F9', paddingTop: 16, marginBottom: 18 }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 10 }}>
              Thông Tin Liên Hệ
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.82rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#64748B', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Phone size={14} color="#94A3B8" /> SĐT:
                </span>
                <strong style={{ color: '#0F172A' }}>{selectedStaff.phone}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: '#64748B', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Mail size={14} color="#94A3B8" /> Email:
                </span>
                <strong style={{ color: '#0F172A', maxWidth: 170, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {selectedStaff.email}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <span style={{ color: '#64748B', display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                  <MapPin size={14} color="#94A3B8" /> Địa chỉ:
                </span>
                <span style={{ color: '#0F172A', fontWeight: 600, textAlign: 'right', fontSize: '0.78rem', maxWidth: 180 }}>
                  {selectedStaff.address}
                </span>
              </div>
            </div>
          </div>

          {/* NÚT CHỈNH SỬA THÔNG TIN */}
          <button
            onClick={handleOpenEdit}
            style={{
              width: '100%',
              padding: '10px 16px',
              borderRadius: 8,
              background: '#F59E0B',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '0.86rem',
              border: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(245, 158, 11, 0.3)',
              transition: 'background 0.15s ease'
            }}
          >
            <Edit3 size={16} /> Chỉnh sửa thông tin
          </button>

          {/* DROPDOWN CHỌN NHÂN SỰ KHÁC HOẶC HUY HIỆU BẢO MẬT */}
          {isPrivileged ? (
            <div style={{ width: '100%', marginTop: 16, borderTop: '1px dashed #CBD5E1', paddingTop: 14 }}>
              <label style={{ fontSize: '0.76rem', color: '#475569', fontWeight: 700, display: 'block', textAlign: 'left', marginBottom: 6 }}>
                👤 Xem lịch nhân sự khác (Phân quyền Quản lý & HR):
              </label>
              <select
                style={{
                  width: '100%',
                  fontSize: '0.82rem',
                  padding: '8px 10px',
                  borderRadius: 8,
                  border: '1px solid #1877F2',
                  background: '#F0F9FF',
                  color: '#0369A1',
                  fontWeight: 700,
                  cursor: 'pointer',
                  outline: 'none'
                }}
                value={selectedStaff.id}
                onChange={handleSelectStaffChange}
              >
                {ROSTER_STAFF.map(st => (
                  <option key={st.id} value={st.id}>
                    {st.fullname} ({st.code}) - {st.role.split('(')[0].trim()}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div style={{
              width: '100%',
              marginTop: 16,
              borderTop: '1px dashed #CBD5E1',
              paddingTop: 12,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              color: '#047857',
              fontSize: '0.76rem',
              fontWeight: 700,
              background: '#ECFDF5',
              padding: '10px 12px',
              borderRadius: 8,
              border: '1px solid #A7F3D0',
              textAlign: 'left'
            }}>
              <Shield size={16} color="#059669" style={{ flexShrink: 0 }} />
              <span>Chế độ bảo mật cá nhân: Bạn chỉ xem được lịch phân ca và thù lao của chính mình.</span>
            </div>
          )}
        </div>

        {/* ── CỘT PHẢI: BẢNG MA TRẬN LỊCH LÀM VIỆC TUẦN ── */}
        <div style={{
          background: '#FFFFFF',
          borderRadius: 16,
          border: '1px solid #E2E8F0',
          padding: '24px 28px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
        }}>
          {/* HEADER CỘT PHẢI & BỘ ĐIỀU HƯỚNG TUẦN */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>
                {isPrivileged ? `Lịch làm việc của ${selectedStaff.fullname}` : `Lịch làm việc cá nhân của bạn (${selectedStaff.fullname})`}
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#64748B' }}>
                {isPrivileged
                  ? 'Phân bổ ca trực theo ngày trong tuần: Sáng (08:00 - 14:00) • Chiều (14:00 - 18:00) • Tối (18:00 - 22:00)'
                  : 'Lịch phân ca sự kiện dành riêng cho bạn. Vui lòng có mặt trước giờ bắt đầu 15 phút để điểm danh FaceID.'}
              </p>
            </div>

            {/* BỘ CHUYỂN TUẦN */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                onClick={handlePrevWeek}
                style={{
                  padding: '7px 12px',
                  borderRadius: 6,
                  border: '1px solid #CBD5E1',
                  background: '#FFFFFF',
                  color: '#475569',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Tuần trước
              </button>

              <div style={{
                padding: '7px 14px',
                borderRadius: 6,
                border: '1px solid #1877F2',
                background: '#EFF6FF',
                color: '#1D4ED8',
                fontWeight: 800,
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                gap: 6
              }}>
                <Calendar size={15} />
                <span>{weekRangeText}</span>
              </div>

              <button
                onClick={handleNextWeek}
                style={{
                  padding: '7px 12px',
                  borderRadius: 6,
                  border: '1px solid #CBD5E1',
                  background: '#FFFFFF',
                  color: '#475569',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Tuần sau
              </button>

              <button
                onClick={handleResetToCurrent}
                title="Quay lại tuần diễn ra sự kiện chính"
                style={{
                  padding: '7px 10px',
                  borderRadius: 6,
                  border: '1px solid #CBD5E1',
                  background: '#F8FAFC',
                  color: '#64748B',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Tuần chính
              </button>
            </div>
          </div>

          {/* BẢNG LỊCH MA TRẬN 7 NGÀY x 3 CA */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center', fontSize: '0.84rem' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0' }}>
                  <th style={{ padding: '14px 16px', fontWeight: 800, color: '#334155', width: '22%', textAlign: 'left' }}>
                    NGÀY
                  </th>
                  <th style={{ padding: '14px 16px', fontWeight: 800, color: '#334155', width: '26%' }}>
                    SÁNG<br/>
                    <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 500 }}>08:00:00 - 14:00:00</span>
                  </th>
                  <th style={{ padding: '14px 16px', fontWeight: 800, color: '#334155', width: '26%' }}>
                    CHIỀU<br/>
                    <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 500 }}>14:00:00 - 18:00:00</span>
                  </th>
                  <th style={{ padding: '14px 16px', fontWeight: 800, color: '#334155', width: '26%' }}>
                    TỐI<br/>
                    <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 500 }}>18:00:00 - 22:00:00</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {weekDays.map((day, idx) => {
                  const morningShifts = getShiftsForCell(day.isoDate, 'SANG');
                  const afternoonShifts = getShiftsForCell(day.isoDate, 'CHIEU');
                  const eveningShifts = getShiftsForCell(day.isoDate, 'TOI');

                  return (
                    <tr key={idx} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      {/* CỘT NGÀY */}
                      <td style={{ padding: '16px', textAlign: 'left', background: idx % 2 === 0 ? '#FFFFFF' : '#FAFAFA' }}>
                        <div style={{ fontWeight: 800, color: '#0F172A', fontSize: '0.88rem' }}>
                          {day.dayLabel}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: '#64748B', marginTop: 2 }}>
                          {day.dateFormatted}
                        </div>
                      </td>

                      {/* CA SÁNG */}
                      <td style={{ padding: '12px', verticalAlign: 'middle', borderLeft: '1px solid #F1F5F9' }}>
                        {morningShifts.length > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {morningShifts.map((s, i) => (
                              <div key={i} style={{
                                background: '#EFF6FF',
                                border: '1px solid #BFDBFE',
                                borderRadius: 8,
                                padding: '8px 10px',
                                textAlign: 'left'
                              }}>
                                <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#1D4ED8' }}>
                                  {s.eventName}
                                </div>
                                <div style={{ fontSize: '0.72rem', color: '#3B82F6', marginTop: 2 }}>
                                  ⏰ {s.startTime} - {s.endTime}
                                </div>
                                <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: 2 }}>
                                  📍 {s.location || 'Sân vận động QK7'}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-secondary)', fontSize: '1rem', fontWeight: 600 }}>--</span>
                        )}
                      </td>

                      {/* CA CHIỀU */}
                      <td style={{ padding: '12px', verticalAlign: 'middle', borderLeft: '1px solid #F1F5F9' }}>
                        {afternoonShifts.length > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {afternoonShifts.map((s, i) => (
                              <div key={i} style={{
                                background: '#FEF3C7',
                                border: '1px solid #FDE68A',
                                borderRadius: 8,
                                padding: '8px 10px',
                                textAlign: 'left'
                              }}>
                                <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#B45309' }}>
                                  {s.eventName}
                                </div>
                                <div style={{ fontSize: '0.72rem', color: '#D97706', marginTop: 2 }}>
                                  ⏰ {s.startTime} - {s.endTime}
                                </div>
                                <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: 2 }}>
                                  👤 {s.role || 'Trực ca'}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-secondary)', fontSize: '1rem', fontWeight: 600 }}>--</span>
                        )}
                      </td>

                      {/* CA TỐI */}
                      <td style={{ padding: '12px', verticalAlign: 'middle', borderLeft: '1px solid #F1F5F9' }}>
                        {eveningShifts.length > 0 ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {eveningShifts.map((s, i) => (
                              <div key={i} style={{
                                background: '#F0FDF4',
                                border: '1px solid #BBF7D0',
                                borderRadius: 8,
                                padding: '8px 10px',
                                textAlign: 'left'
                              }}>
                                <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#15803D' }}>
                                  {s.eventName}
                                </div>
                                <div style={{ fontSize: '0.72rem', color: '#16A34A', marginTop: 2 }}>
                                  ⏰ {s.startTime} - {s.endTime}
                                </div>
                                <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: 2 }}>
                                  📍 {s.location}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span style={{ color: 'var(--text-secondary)', fontSize: '1rem', fontWeight: 600 }}>--</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {staffShifts.length === 0 && (
            <div style={{
              marginTop: 18,
              padding: '16px 20px',
              borderRadius: 12,
              background: 'rgba(2, 132, 199, 0.06)',
              border: '1px dashed #0284C7',
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              color: 'var(--text-primary, #0F172A)'
            }}>
              <Calendar size={24} color="#0284C7" style={{ flexShrink: 0 }} />
              <div>
                <strong style={{ display: 'block', fontSize: '0.92rem', marginBottom: 3, color: '#0284C7' }}>
                  Chưa có lịch phân ca làm việc trong tuần này
                </strong>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary, #64748B)' }}>
                  Tài khoản của bạn vừa được cấp mới và chưa được xếp vào ca trực sự kiện nào. Khi Trưởng ban tổ chức hoặc Bộ phận Nhân sự (HR) xếp ca, thông tin thời gian, khu vực và nhiệm vụ sẽ tự động hiển thị tại đây.
                </span>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* ══ KHỐI PHÍA DƯỚI: BẢNG LƯƠNG CỦA NHÂN SỰ ĐANG XEM ══ */}
      <div style={{
        background: '#FFFFFF',
        borderRadius: 16,
        border: '1px solid #E2E8F0',
        padding: '24px 28px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: '#0F172A' }}>
              {isPrivileged ? `Bảng lương & Thù lao ca (${selectedStaff.fullname})` : `Phiếu lương & Quyết toán thù lao của bạn (${selectedStaff.fullname})`}
            </h3>
            <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 2 }}>
              {isPrivileged ? 'Tra cứu quyết toán tiền công theo kỳ (YYYY-MM)' : 'Tra cứu phiếu chi thù lao ca cá nhân đã được Kế toán xác nhận và chi trả'}
            </div>
          </div>

          {/* BỘ CHỌN KỲ LƯƠNG VÀ NÚT XEM */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: '0.82rem', color: '#64748B', fontWeight: 600 }}>Kỳ lương:</span>
            
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '7px 14px',
              borderRadius: 6,
              border: '1px solid #CBD5E1',
              background: '#FFFFFF',
              fontSize: '0.84rem'
            }}>
              <select
                value={payrollPeriod}
                onChange={e => setPayrollPeriod(e.target.value)}
                style={{ border: 'none', outline: 'none', background: 'transparent', fontWeight: 700, color: '#0F172A', cursor: 'pointer' }}
              >
                <option value="2025-12">Tháng Mười Hai 2025</option>
                <option value="2026-01">Tháng Một 2026</option>
                <option value="2026-02">Tháng Hai 2026</option>
                <option value="2026-11">Tháng Mười Một 2026</option>
              </select>
              <Calendar size={15} color="#64748B" />
            </div>

            <button
              onClick={() => setShowPayrollDetail(prev => !prev)}
              style={{
                padding: '8px 18px',
                borderRadius: 6,
                background: showPayrollDetail ? '#475569' : '#1877F2',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.84rem',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(24, 119, 242, 0.3)'
              }}
            >
              <Eye size={15} /> {showPayrollDetail ? 'Đóng' : 'Xem'}
            </button>
          </div>
        </div>

        {/* THÔNG BÁO HOẶC CHI TIẾT LƯƠNG */}
        {!showPayrollDetail ? (
          <div style={{
            background: '#FFFBEB',
            border: '1px solid #FDE68A',
            borderLeft: '4px solid #F59E0B',
            borderRadius: 8,
            padding: '14px 18px',
            fontSize: '0.85rem',
            color: '#92400E',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: 10
          }}>
            <AlertCircle size={18} color="#D97706" style={{ flexShrink: 0 }} />
            <span>
              {isPrivileged
                ? <>Bấm nút <strong>"Xem"</strong> phía trên để tải chi tiết số ca làm việc và tổng thù lao tạm tính của <strong>{selectedStaff.fullname}</strong>.</>
                : <>Bấm nút <strong>"Xem"</strong> phía trên để tra cứu chi tiết số ca làm việc và tổng thù lao ca nhận được của <strong>bạn ({selectedStaff.fullname})</strong>.</>
              }
            </span>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 12,
              background: '#F8FAFC',
              padding: 16,
              borderRadius: 10,
              border: '1px solid #E2E8F0'
            }}>
              <div>
                <span style={{ fontSize: '0.74rem', color: '#64748B' }}>Số ca làm hoàn thành:</span>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
                  {payrollStats.completedShifts} ca
                </div>
              </div>
              <div>
                <span style={{ fontSize: '0.74rem', color: '#64748B' }}>Tổng số giờ công:</span>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#2563EB' }}>
                  {payrollStats.totalHours.toFixed(1)} giờ
                </div>
              </div>
              <div>
                <span style={{ fontSize: '0.74rem', color: '#64748B' }}>Định mức thù lao:</span>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#059669' }}>
                  {formatVND(payrollStats.rate)}/h
                </div>
              </div>
              <div>
                <span style={{ fontSize: '0.74rem', color: '#64748B' }}>Tổng thù lao tạm tính:</span>
                <div style={{ fontSize: '1.3rem', fontWeight: 900, color: '#16A34A' }}>
                  {formatVND(payrollStats.totalAmount)}
                </div>
              </div>
            </div>

            <div style={{ fontSize: '0.78rem', color: '#059669', background: '#F0FDF4', padding: '10px 14px', borderRadius: 6, border: '1px solid #BBF7D0' }}>
              ✓ Đã đối soát ca trực thực tế qua Hệ thống điểm danh FaceID. Dữ liệu thù lao của <strong>{selectedStaff.fullname}</strong> đã được đồng bộ sang Phòng Kế toán để thực hiện chi trả.
            </div>
          </div>
        )}
      </div>

      {/* ══ MODAL CHỈNH SỬA THÔNG TIN NHÂN SỰ ══ */}
      {isEditModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(15, 23, 42, 0.65)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: 20
        }}>
          <div style={{
            background: '#FFFFFF',
            borderRadius: 14,
            width: '100%',
            maxWidth: 480,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            overflow: 'hidden',
            border: '1px solid #E2E8F0'
          }}>
            <div style={{
              padding: '16px 20px',
              background: '#F59E0B',
              color: '#FFFFFF',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Edit3 size={18} /> Chỉnh Sửa Thông Tin Nhân Sự
              </h4>
              <button
                onClick={() => setIsEditModalOpen(false)}
                style={{ background: 'transparent', border: 'none', color: '#FFF', cursor: 'pointer', display: 'flex' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Họ và tên:
                </label>
                <input
                  type="text"
                  required
                  value={editFormData.fullname || ''}
                  onChange={e => setEditFormData(p => ({ ...p, fullname: e.target.value }))}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Chức vụ / Vị trí đảm nhiệm:
                </label>
                <input
                  type="text"
                  required
                  value={editFormData.role || ''}
                  onChange={e => setEditFormData(p => ({ ...p, role: e.target.value }))}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Giới tính:
                  </label>
                  <select
                    value={editFormData.gender || 'Nữ'}
                    onChange={e => setEditFormData(p => ({ ...p, gender: e.target.value }))}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
                  >
                    <option value="Nữ">Nữ</option>
                    <option value="Nam">Nam</option>
                    <option value="Khác">Khác</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                    Số điện thoại:
                  </label>
                  <input
                    type="text"
                    required
                    value={editFormData.phone || ''}
                    onChange={e => setEditFormData(p => ({ ...p, phone: e.target.value }))}
                    style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Email:
                </label>
                <input
                  type="email"
                  required
                  value={editFormData.email || ''}
                  onChange={e => setEditFormData(p => ({ ...p, email: e.target.value }))}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                  Địa chỉ liên hệ:
                </label>
                <input
                  type="text"
                  value={editFormData.address || ''}
                  onChange={e => setEditFormData(p => ({ ...p, address: e.target.value }))}
                  style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: '0.84rem' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: 6 }}>
                  Ảnh chân dung nhân sự (Avatar) — Bấm vào để mở file lấy ảnh:
                </label>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: '1px dashed #94A3B8',
                  background: '#F8FAFC'
                }}>
                  {/* File input ẩn mở tệp từ máy tính */}
                  <input
                    ref={scheduleFileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleImageFileSelect}
                  />

                  {/* Ảnh thu nhỏ bấm vào để mở file */}
                  <div
                    onClick={() => scheduleFileInputRef.current?.click()}
                    title="Bấm vào để chọn tệp ảnh từ máy tính"
                    style={{
                      width: 58,
                      height: 58,
                      borderRadius: '50%',
                      overflow: 'hidden',
                      border: '2px solid #1877F2',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: '#FFFFFF',
                      flexShrink: 0,
                      boxShadow: '0 2px 6px rgba(24, 119, 242, 0.25)',
                      position: 'relative'
                    }}
                  >
                    {editFormData.avatar ? (
                      <img
                        src={editFormData.avatar}
                        alt="Avatar preview"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=260&q=80';
                        }}
                      />
                    ) : (
                      <Camera size={22} color="#64748B" />
                    )}
                    <div style={{
                      position: 'absolute',
                      bottom: 0,
                      left: 0,
                      right: 0,
                      background: 'rgba(0,0,0,0.55)',
                      color: '#FFFFFF',
                      fontSize: '0.6rem',
                      textAlign: 'center',
                      padding: '1px 0',
                      fontWeight: 600
                    }}>
                      Đổi file
                    </div>
                  </div>

                  {/* Nút bấm & Ô nhập link */}
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                      <button
                        type="button"
                        onClick={() => scheduleFileInputRef.current?.click()}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '6px 12px',
                          borderRadius: 6,
                          background: '#1877F2',
                          color: '#FFFFFF',
                          border: 'none',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        <Upload size={13} /> Mở file lấy ảnh từ máy
                      </button>
                      {editFormData.avatar && (
                        <button
                          type="button"
                          onClick={() => setEditFormData(p => ({ ...p, avatar: '' }))}
                          style={{
                            padding: '6px 10px',
                            borderRadius: 6,
                            background: '#FEE2E2',
                            color: '#DC2626',
                            border: '1px solid #FCA5A5',
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          Xóa ảnh
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      placeholder="Hoặc dán link ảnh: https://..."
                      value={editFormData.avatar || ''}
                      onChange={e => setEditFormData(p => ({ ...p, avatar: e.target.value }))}
                      style={{
                        width: '100%',
                        padding: '6px 10px',
                        borderRadius: 6,
                        border: '1px solid #CBD5E1',
                        fontSize: '0.78rem',
                        background: '#FFFFFF'
                      }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10, paddingTop: 14, borderTop: '1px solid #E2E8F0' }}>
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 6,
                    border: '1px solid #CBD5E1',
                    background: '#F8FAFC',
                    color: '#475569',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '8px 20px',
                    borderRadius: 6,
                    border: 'none',
                    background: '#F59E0B',
                    color: '#FFFFFF',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(245, 158, 11, 0.3)'
                  }}
                >
                  Lưu Thay Đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
