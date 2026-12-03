import React, { useState, useEffect, useMemo, useRef } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import {
  Users, UserCheck, Briefcase, Plus, Search, Edit3, Trash2,
  Check, X, Phone, Mail, MapPin, DollarSign, Calendar, Eye,
  Building2, ShieldCheck, Download, RefreshCw, FileText, Award,
  Sparkles, Layers, Upload, Camera, Image as ImageIcon
} from 'lucide-react';
import { UPLOAD_AVATAR_URL } from '../../api/config';

// ═══════════════════════════════════════════════════════════════════════
// SEED DATA THỰC TẾ: HỆ THỐNG QUẢN LÝ NHÂN SỰ SỰ KIỆN (LUMINA EMS)
// ═══════════════════════════════════════════════════════════════════════
const INITIAL_STAFF_LIST = [
  {
    id: 'NV-01',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=80',
    fullname: 'Lê Hoàng Gia Hỉ',
    gender: 'Nữ',
    role: 'Quản lý Vận hành Sự kiện & Quan hệ Nghệ sĩ',
    phone: '0796.123.824',
    email: 'giahi.le@lumina.vn',
    address: 'Landmark 81, P.22, Q. Bình Thạnh, TP.HCM',
    salary: 26000000
  },
  {
    id: 'NV-02',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80',
    fullname: 'Nguyễn Văn Phúc',
    gender: 'Nam',
    role: 'Đạo diễn Sân khấu & Tổng điều phối',
    phone: '0912.345.678',
    email: 'phuc.nguyen@lumina.vn',
    address: '123 Lê Lợi, P. Bến Nghé, Q.1, TP.HCM',
    salary: 28500000
  },
  {
    id: 'NV-03',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80',
    fullname: 'Nguyễn Trung Kiên',
    gender: 'Nam',
    role: 'Trưởng ban Kỹ thuật Âm thanh & Ánh sáng (AV)',
    phone: '0987.654.321',
    email: 'kien.nguyen@lumina.vn',
    address: '45 Hai Bà Trưng, P. Bến Nghé, Q.1, TP.HCM',
    salary: 24000000
  },
  {
    id: 'NV-04',
    avatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=160&q=80',
    fullname: 'Lê Văn Khánh',
    gender: 'Nam',
    role: 'Giám sát Phòng vé & Vận hành Box Office',
    phone: '0909.123.456',
    email: 'khanh.le@lumina.vn',
    address: '87 Nguyễn Trãi, P. Bến Thành, Q.1, TP.HCM',
    salary: 18500000
  },
  {
    id: 'NV-05',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=160&q=80',
    fullname: 'Phạm Thị Mai',
    gender: 'Nữ',
    role: 'Trưởng ban Điều phối Khán đài & Soát vé',
    phone: '0977.123.456',
    email: 'mai.pham@lumina.vn',
    address: '16 Trần Hưng Đạo, P. Phan Chu Trinh, Hoàn Kiếm, Hà Nội',
    salary: 17000000
  },
  {
    id: 'NV-06',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=160&q=80',
    fullname: 'Huỳnh Hồ Hoài Nam',
    gender: 'Nam',
    role: 'Kỹ thuật viên Màn hình LED & Visual Effects',
    phone: '0935.478.365',
    email: 'nam.huynh@lumina.vn',
    address: '215 Điện Biên Phủ, P.15, Q. Bình Thạnh, TP.HCM',
    salary: 16500000
  },
  {
    id: 'NV-07',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=160&q=80',
    fullname: 'Nguyễn Thị Hoàng Nga',
    gender: 'Nữ',
    role: 'Chuyên viên Bán vé & Chăm sóc Khách VIP',
    phone: '0935.713.677',
    email: 'hoangnga.nguyen@lumina.vn',
    address: 'Golden Mansion, 119 Phổ Quang, Q. Phú Nhuận, TP.HCM',
    salary: 16000000
  },
  {
    id: 'NV-08',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=160&q=80',
    fullname: 'Nguyễn Tiến Chung',
    gender: 'Nam',
    role: 'Kỹ sư Hệ thống Điện & Chiếu sáng Sân khấu',
    phone: '0944.123.456',
    email: 'chung.nguyen@lumina.vn',
    address: '56 Lê Duẩn, P. Bến Nghé, Q.1, TP.HCM',
    salary: 22000000
  },
  {
    id: 'NV-09',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=160&q=80',
    fullname: 'Trần Văn Sơn',
    gender: 'Nam',
    role: 'Đội trưởng An ninh & Giám sát An toàn Khán giả',
    phone: '0955.123.456',
    email: 'son.tran@lumina.vn',
    address: '34 Đồng Khởi, P. Bến Nghé, Q.1, TP.HCM',
    salary: 19500000
  },
  {
    id: 'NV-10',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=160&q=80',
    fullname: 'Vũ Minh Đức',
    gender: 'Nam',
    role: 'Giám đốc Sản xuất Sự kiện (Executive Producer)',
    phone: '0928.449.664',
    email: 'duc.vu@lumina.vn',
    address: 'Khu biệt thự Thảo Điền, TP. Thủ Đức, TP.HCM',
    salary: 35000000
  },
  {
    id: 'NV-11',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=160&q=80',
    fullname: 'Đỗ Thu Thảo',
    gender: 'Nữ',
    role: 'Trưởng ban Hậu cần & Catering Nghệ sĩ Quốc tế',
    phone: '0901.888.222',
    email: 'thao.do@lumina.vn',
    address: '72 Lê Thánh Tôn, P. Bến Nghé, Q.1, TP.HCM',
    salary: 17500000
  },
  {
    id: 'NV-12',
    avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=160&q=80',
    fullname: 'Hoàng Trọng Nghĩa',
    gender: 'Nam',
    role: 'Kỹ thuật viên Phát sóng Trực tiếp (Live Broadcast)',
    phone: '0903.777.999',
    email: 'nghia.hoang@lumina.vn',
    address: 'Khu đô thị Phú Mỹ Hưng, Q.7, TP.HCM',
    salary: 18500000
  }
];

// ═══════════════════════════════════════════════════════════════════════
// SEED DATA THỰC TẾ: DANH SÁCH KHÁCH HÀNG MUA VÉ CONCERT (LUMINA EMS)
// ═══════════════════════════════════════════════════════════════════════
const INITIAL_CUSTOMERS_LIST = [
  {
    id: 'KH-01',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&q=80',
    fullname: 'Lê Văn Cường',
    phone: '0984.975.432',
    email: 'cuong.le@gmail.com',
    birthday: '1992-04-15',
    gender: 'Nam',
    tier: 'VIP Diamond',
    ticketCount: 12
  },
  {
    id: 'KH-02',
    avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=160&q=80',
    fullname: 'Nguyễn Minh Đức',
    phone: '0928.449.664',
    email: 'minhduc.event@gmail.com',
    birthday: '1995-06-28',
    gender: 'Nam',
    tier: 'VVIP Backstage',
    ticketCount: 8
  },
  {
    id: 'KH-03',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=160&q=80',
    fullname: 'Lê Hoàng Gia Hân',
    phone: '0796.123.823',
    email: 'giahan.le@gmail.com',
    birthday: '1998-01-05',
    gender: 'Nữ',
    tier: 'VIP Gold',
    ticketCount: 15
  },
  {
    id: 'KH-04',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80',
    fullname: 'Trần Nhật Hào',
    phone: '0908.654.321',
    email: 'nhathao.concert@gmail.com',
    birthday: '1996-11-14',
    gender: 'Nam',
    tier: 'SVIP SMTOWN',
    ticketCount: 20
  },
  {
    id: 'KH-05',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=160&q=80',
    fullname: 'Nguyễn Thị Bảo Trâm',
    phone: '0968.055.243',
    email: 'baotram.music@gmail.com',
    birthday: '2000-11-10',
    gender: 'Nữ',
    tier: 'Fan Zone Early Bird',
    ticketCount: 6
  },
  {
    id: 'KH-06',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80',
    fullname: 'Trần Anh Khoa',
    phone: '0901.239.999',
    email: 'khoatran.boxoffice@lumina.vn',
    birthday: '1994-08-22',
    gender: 'Nam',
    tier: 'Box Office VIP',
    ticketCount: 5
  },
  {
    id: 'KH-07',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=160&q=80',
    fullname: 'Nguyễn Tiến Mạnh',
    phone: '0912.345.686',
    email: 'tienmanh.event@gmail.com',
    birthday: '1997-07-18',
    gender: 'Nam',
    tier: 'Platinum Ticket',
    ticketCount: 9
  },
  {
    id: 'KH-08',
    avatar: 'https://images.unsplash.com/photo-1527980965255-d3b416303d12?auto=format&fit=crop&w=160&q=80',
    fullname: 'Phan Thành Đạt',
    phone: '0912.345.123',
    email: 'thanhdat.fan@gmail.com',
    birthday: '2001-05-20',
    gender: 'Nam',
    tier: 'VIP Soundcheck',
    ticketCount: 7
  },
  {
    id: 'KH-09',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=160&q=80',
    fullname: 'Đặng Tiến Đạt',
    phone: '0912.346.564',
    email: 'tiendat.music@gmail.com',
    birthday: '1999-09-12',
    gender: 'Nam',
    tier: 'Standard GA',
    ticketCount: 4
  },
  {
    id: 'KH-10',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=160&q=80',
    fullname: 'Vũ Hoàng Yến',
    phone: '0938.112.233',
    email: 'hoangyen.vu@gmail.com',
    birthday: '1997-03-03',
    gender: 'Nữ',
    tier: 'VVIP Fan Benefit',
    ticketCount: 11
  }
];

// ═══════════════════════════════════════════════════════════════════════
// SEED DATA THỰC TẾ: ĐỐI TÁC DOANH NGHIỆP & TÀI TRỢ B2B
// ═══════════════════════════════════════════════════════════════════════
const INITIAL_PARTNERS_LIST = [
  {
    id: 'DT-01',
    logo: 'https://images.unsplash.com/photo-1560179707-f14e90ef3623?auto=format&fit=crop&w=160&q=80',
    companyName: 'Tập Đoàn Công Nghiệp - Viễn Thông Quân Đội (Viettel)',
    taxCode: '0100109106',
    representative: 'Nguyễn Mạnh Hùng',
    phone: '024.6255.6789',
    email: 'solutions@viettel.com.vn',
    field: 'Hạ tầng viễn thông 5G & Truyền dẫn Live Concert',
    contractValue: 4500000000,
    tier: 'Đối tác Kim Cương',
    status: 'ACTIVE'
  },
  {
    id: 'DT-02',
    logo: 'https://images.unsplash.com/photo-1549923746-c502d488b3ea?auto=format&fit=crop&w=160&q=80',
    companyName: 'Công Ty Cổ Phần Di Động Xanh VinFast',
    taxCode: '0108926276',
    representative: 'Lê Thị Thu Thủy',
    phone: '1900.232.389',
    email: 'partner@vinfastauto.com',
    field: 'Xe điện & Nhà tài trợ vận chuyển nghệ sĩ chính',
    contractValue: 2800000000,
    tier: 'Đối tác Vàng',
    status: 'ACTIVE'
  },
  {
    id: 'DT-03',
    logo: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=160&q=80',
    companyName: 'Ngân Hàng TMCP Việt Nam Thịnh Vượng (VPBank)',
    taxCode: '0100233583',
    representative: 'Nguyễn Đức Vinh',
    phone: '1900.545.415',
    email: 'partners@vpbank.com.vn',
    field: 'Cổng thanh toán & Tài trợ vé Concert VIP',
    contractValue: 3600000000,
    tier: 'Đối tác Kim Cương',
    status: 'ACTIVE'
  },
  {
    id: 'DT-04',
    logo: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&w=160&q=80',
    companyName: 'Công Ty TNHH Shopee Việt Nam',
    taxCode: '0313506466',
    representative: 'Trần Tuấn Anh',
    phone: '1900.1221',
    email: 'partner@shopee.vn',
    field: 'Kênh phân phối vé trực tuyến & Flash Sale',
    contractValue: 2200000000,
    tier: 'Đối tác Chiến Lược',
    status: 'ACTIVE'
  },
  {
    id: 'DT-05',
    logo: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=160&q=80',
    companyName: 'Công Ty TNHH Nhà Máy Bia Heineken Việt Nam',
    taxCode: '0300830651',
    representative: 'Alexander Koch',
    phone: '028.3822.2755',
    email: 'corporate@heineken.com.vn',
    field: 'Nhà tài trợ F&B & Trải nghiệm Lễ hội Âm nhạc',
    contractValue: 3100000000,
    tier: 'Đối tác Vàng',
    status: 'ACTIVE'
  },
  {
    id: 'DT-06',
    logo: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=160&q=80',
    companyName: 'SpaceSpeakers Music Group JSC',
    taxCode: '0316499823',
    representative: 'Hoàng Touliver (Nguyễn Hoàng)',
    phone: '0909.888.777',
    email: 'booking@spacespeakers.com',
    field: 'Bảo trợ âm nhạc, Sản xuất sân khấu & Lineup nghệ sĩ',
    contractValue: 5000000000,
    tier: 'Đối tác Chiến Lược',
    status: 'ACTIVE'
  }
];

// Helper hiển thị Avatar sắc nét, fallback chữ cái đầu trên gradient
const UserAvatar = ({ avatar, name, size = 44, isCompany = false }) => {
  const [imgError, setImgError] = useState(false);
  const initials = (name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map(w => w[0])
    .join('')
    .toUpperCase();

  if (avatar && !imgError) {
    return (
      <img
        src={avatar}
        alt={name}
        onError={() => setImgError(true)}
        style={{
          width: size,
          height: size,
          borderRadius: isCompany ? 10 : '50%',
          objectFit: 'cover',
          border: "1px solid var(--border-default)",
          boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
          display: 'block',
          margin: '0 auto'
        }}
      />
    );
  }

  const bgGradient = isCompany
    ? 'linear-gradient(135deg, #0EA5E9, #0284C7)'
    : 'linear-gradient(135deg, #3B82F6, #1D4ED8)';

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: isCompany ? 10 : '50%',
        background: bgGradient,
        color: '#FFFFFF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 800,
        fontSize: size * 0.36,
        letterSpacing: '0.5px',
        border: "1px solid var(--border-subtle)",
        boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        margin: '0 auto'
      }}
    >
      {initials}
    </div>
  );
};

// Định dạng tiền tệ VND chuyên nghiệp
const formatVND = (val) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);
};

const formatShortVND = (val) => {
  if (val >= 1000000000) return `${(val / 1000000000).toFixed(1)} tỷ`;
  if (val >= 1000000) return `${(val / 1000000).toFixed(1)} triệu`;
  return `${Number(val || 0).toLocaleString('vi-VN')} đ`;
};

const STORAGE_KEY_STAFF = 'lumina_staff_directory_v4_real';
const STORAGE_KEY_CUSTOMERS = 'lumina_customers_directory_v4_real';
const STORAGE_KEY_PARTNERS = 'lumina_partners_directory_v4_real';

export default function MasterDirectoryHub({ defaultTab = 'STAFF' }) {
  const [currentTab, setCurrentTab] = useState(defaultTab); // 'STAFF' | 'CUSTOMERS' | 'PARTNERS'
  const [searchQuery, setSearchQuery] = useState('');

  // Tự động đồng bộ khi prop defaultTab thay đổi từ Sidebar/Navigation
  useEffect(() => {
    if (defaultTab) {
      setCurrentTab(defaultTab);
    }
  }, [defaultTab]);

  // ── 1. DỮ LIỆU NHÂN VIÊN SỰ KIỆN ──
  const [staffList, setStaffList] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_STAFF);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Kiểm tra nếu dữ liệu cũ còn dính bếp / phục vụ nhà hàng thì tự động nạp lại dữ liệu sự kiện chuẩn
        const hasOutdatedData = parsed.some(s =>
          (s.role || '').includes('dau bep') ||
          (s.role || '').includes('phuc vu') ||
          (s.email || '').includes('hkjfsjdj') ||
          (s.email || '').includes('a@example.com')
        );
        if (!hasOutdatedData && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return INITIAL_STAFF_LIST;
  });

  // ── 2. DỮ LIỆU KHÁCH HÀNG ──
  const [customersList, setCustomersList] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_CUSTOMERS);
      if (saved) {
        const parsed = JSON.parse(saved);
        const hasOutdatedData = parsed.some(c =>
          (c.fullname || '').includes('Khách tại bàn') ||
          (c.email || '').includes('restaurant.local')
        );
        if (!hasOutdatedData && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return INITIAL_CUSTOMERS_LIST;
  });

  // ── 3. DỮ LIỆU ĐỐI TÁC B2B ──
  const [partnersList, setPartnersList] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PARTNERS);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return INITIAL_PARTNERS_LIST;
  });

  // Lưu tự động vào localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_STAFF, JSON.stringify(staffList));
  }, [staffList]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_CUSTOMERS, JSON.stringify(customersList));
  }, [customersList]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_PARTNERS, JSON.stringify(partnersList));
  }, [partnersList]);

  // ── MODAL STATES ──
  const [modalType, setModalType] = useState(null); // 'ADD_STAFF' | 'EDIT_STAFF' | 'ADD_CUSTOMER' | 'EDIT_CUSTOMER' | 'ADD_PARTNER' | 'EDIT_PARTNER' | null
  const [editingItem, setEditingItem] = useState(null);
  const [deleteConfirmTarget, setDeleteConfirmTarget] = useState(null); // { type, item }

  // Form inputs
  const [formData, setFormData] = useState({});

  // File input refs for uploading avatars/logos from disk
  const staffFileInputRef = useRef(null);
  const customerFileInputRef = useRef(null);
  const partnerFileInputRef = useRef(null);

  const handleImageFileSelect = (e, callback) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Đọc ngay thành base64 DataURL để xem trước và lưu trữ tức thì
    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      if (uploadEvent.target?.result) {
        callback(uploadEvent.target.result);
      }
    };
    reader.readAsDataURL(file);

    // Đồng thời thử upload lên backend API nếu máy chủ có endpoint
    try {
      const fd = new FormData();
      fd.append('avatar', file);
      fetch(UPLOAD_AVATAR_URL, { method: 'POST', body: fd })
        .then(res => res.json())
        .then(data => {
          if (data?.fileUrl) callback(data.fileUrl);
        })
        .catch(() => { });
    } catch (_) { }
  };

  const [successNotice, setSuccessNotice] = useState(null);
  const [savingStaff, setSavingStaff] = useState(false);

  // Mở modal Thêm mới
  const handleOpenAdd = () => {
    if (currentTab === 'STAFF') {
      const nextNum = staffList.length + 1;
      const nextId = `NV-${String(nextNum).padStart(2, '0')}`;
      setFormData({
        id: nextId,
        avatar: '',
        fullname: '',
        gender: 'Nam',
        role: 'Kỹ thuật viên Âm thanh & Ánh sáng (AV)',
        phone: '',
        email: '',
        address: '',
        salary: 18000000
      });
      setModalType('ADD_STAFF');
    } else if (currentTab === 'CUSTOMERS') {
      const nextNum = customersList.length + 1;
      const nextId = `KH-${String(nextNum).padStart(2, '0')}`;
      setFormData({
        id: nextId,
        avatar: '',
        fullname: '',
        phone: '',
        email: '',
        birthday: '1998-01-01',
        gender: 'Nam',
        tier: 'VIP Gold',
        ticketCount: 1
      });
      setModalType('ADD_CUSTOMER');
    } else {
      const nextNum = partnersList.length + 1;
      const nextId = `DT-${String(nextNum).padStart(2, '0')}`;
      setFormData({
        id: nextId,
        logo: '',
        companyName: '',
        taxCode: '',
        representative: '',
        phone: '',
        email: '',
        field: 'Tài trợ & Đồng hành sự kiện âm nhạc',
        contractValue: 1000000000,
        tier: 'Đối tác Vàng',
        status: 'ACTIVE'
      });
      setModalType('ADD_PARTNER');
    }
  };

  // Mở modal Chỉnh sửa
  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setFormData({ ...item });
    if (currentTab === 'STAFF') setModalType('EDIT_STAFF');
    else if (currentTab === 'CUSTOMERS') setModalType('EDIT_CUSTOMER');
    else setModalType('EDIT_PARTNER');
  };

  // Lưu Form Thêm / Sửa
  const handleSaveForm = async (e) => {
    e.preventDefault();
    if (modalType === 'ADD_STAFF' || modalType === 'EDIT_STAFF') {
      const isAdd = modalType === 'ADD_STAFF';
      const staffSalary = Number(formData.salary) || 0;
      
      if (isAdd) {
        setStaffList(prev => [...prev, { ...formData, salary: staffSalary }]);
      } else {
        setStaffList(prev => prev.map(s => s.id === editingItem.id ? { ...formData, salary: staffSalary } : s));
      }

      // KÍCH HOẠT TẠO TÀI KHOẢN VÀ BẮN EMAIL NẾU CÓ EMAIL
      if (formData.email && formData.email.includes('@')) {
        setSavingStaff(true);
        try {
          const res = await fetchGraphQL(`
            mutation CreateStaff(
              $fullname: String!
              $email: String!
              $phone: String
              $roleTitle: String
              $salary: Float
              $gender: String
              $address: String
              $avatar: String
            ) {
              createStaffAccount(
                fullname: $fullname
                email: $email
                phone: $phone
                roleTitle: $roleTitle
                salary: $salary
                gender: $gender
                address: $address
                avatar: $avatar
              ) {
                success
                message
                username
                email
                temporaryPassword
                emailSent
              }
            }
          `, {
            fullname: formData.fullname || '',
            email: formData.email.trim(),
            phone: formData.phone || '',
            roleTitle: formData.role || '',
            salary: staffSalary,
            gender: formData.gender || 'Nam',
            address: formData.address || '',
            avatar: formData.avatar || ''
          });

          if (res?.createStaffAccount) {
            setSuccessNotice(res.createStaffAccount);
          }
        } catch (err) {
          console.error('Lỗi gọi API tạo tài khoản nhân viên:', err);
        } finally {
          setSavingStaff(false);
        }
      }

    } else if (modalType === 'ADD_CUSTOMER') {
      setCustomersList(prev => [...prev, { ...formData, ticketCount: Number(formData.ticketCount) || 1 }]);
    } else if (modalType === 'EDIT_CUSTOMER') {
      setCustomersList(prev => prev.map(c => c.id === editingItem.id ? { ...formData, ticketCount: Number(formData.ticketCount) || 1 } : c));
    } else if (modalType === 'ADD_PARTNER') {
      setPartnersList(prev => [...prev, { ...formData, contractValue: Number(formData.contractValue) || 0 }]);
    } else if (modalType === 'EDIT_PARTNER') {
      setPartnersList(prev => prev.map(p => p.id === editingItem.id ? { ...formData, contractValue: Number(formData.contractValue) || 0 } : p));
    }
    setModalType(null);
    setEditingItem(null);
  };

  // Xóa mục
  const handleConfirmDelete = () => {
    if (!deleteConfirmTarget) return;
    const { type, item } = deleteConfirmTarget;
    if (type === 'STAFF') {
      setStaffList(prev => prev.filter(s => s.id !== item.id));
    } else if (type === 'CUSTOMER') {
      setCustomersList(prev => prev.filter(c => c.id !== item.id));
    } else if (type === 'PARTNER') {
      setPartnersList(prev => prev.filter(p => p.id !== item.id));
    }
    setDeleteConfirmTarget(null);
  };

  // Lọc tìm kiếm
  const filteredStaff = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return staffList;
    return staffList.filter(s =>
      s.fullname?.toLowerCase().includes(q) ||
      s.id?.toLowerCase().includes(q) ||
      s.role?.toLowerCase().includes(q) ||
      s.phone?.includes(q) ||
      s.email?.toLowerCase().includes(q) ||
      s.address?.toLowerCase().includes(q)
    );
  }, [staffList, searchQuery]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return customersList;
    return customersList.filter(c =>
      c.fullname?.toLowerCase().includes(q) ||
      c.id?.toLowerCase().includes(q) ||
      c.phone?.includes(q) ||
      c.email?.toLowerCase().includes(q) ||
      c.tier?.toLowerCase().includes(q)
    );
  }, [customersList, searchQuery]);

  const filteredPartners = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return partnersList;
    return partnersList.filter(p =>
      p.companyName?.toLowerCase().includes(q) ||
      p.taxCode?.includes(q) ||
      p.representative?.toLowerCase().includes(q) ||
      p.field?.toLowerCase().includes(q) ||
      p.phone?.includes(q) ||
      p.email?.toLowerCase().includes(q)
    );
  }, [partnersList, searchQuery]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* POPUP THÔNG BÁO TẠO TÀI KHOẢN VÀ GỬI EMAIL THÀNH CÔNG */}
      {successNotice && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.75)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: 20
        }}>
          <div style={{
            background: 'var(--ground)',
            border: '1.5px solid var(--limelight)',
            borderRadius: 16,
            maxWidth: 500,
            width: '100%',
            padding: 28,
            boxShadow: '0 16px 40px rgba(0,0,0,0.6)',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>
              {successNotice.emailSent ? '🎉' : '📋'}
            </div>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '1.35rem', fontWeight: 900, color: 'var(--limelight)' }}>
              {successNotice.emailSent ? 'Đã Cấp Tài Khoản & Gửi Email Thành Công!' : 'Đã Cấp Tài Khoản Nhân Viên!'}
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', margin: '0 0 16px 0' }}>
              {successNotice.emailSent 
                ? <>Hệ thống đã tự động gửi email thông tin đăng nhập từ <strong>lumina102.event@gmail.com</strong> tới hộp thư nhân sự.</>
                : <>Tài khoản đã sẵn sàng trên hệ thống. (Lưu ý: Nếu địa chỉ email không có thực trên Internet, bạn có thể sao chép thông tin bên dưới để gửi trực tiếp cho nhân sự).</>
              }
            </p>

            <div style={{
              background: 'var(--raised)',
              border: '1px solid var(--border-default)',
              borderRadius: 12,
              padding: 16,
              textAlign: 'left',
              fontSize: '0.88rem',
              marginBottom: 16
            }}>
              <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>Tên đăng nhập (hoặc Email):</span>
                <strong style={{ color: 'var(--daylight)', fontFamily: 'monospace', fontSize: '0.95rem' }}>{successNotice.username}</strong>
              </div>
              <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>Email nhận tin:</span>
                <strong style={{ color: 'var(--daylight)' }}>{successNotice.email}</strong>
              </div>
              <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>Mật khẩu cấp mới:</span>
                <span style={{
                  background: 'rgba(245,158,11,0.18)',
                  border: '1px solid var(--spotlight)',
                  color: 'var(--spotlight)',
                  padding: '3px 10px',
                  borderRadius: 6,
                  fontFamily: 'monospace',
                  fontWeight: 900,
                  fontSize: '1rem'
                }}>
                  {successNotice.temporaryPassword}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, borderTop: '1px dashed var(--border-subtle)', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <span>Mật khẩu mặc định / test:</span>
                <strong style={{ color: 'var(--success-text)', fontFamily: 'monospace' }}>123</strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ flex: 1, padding: '10px', fontSize: '0.88rem', fontWeight: 700 }}
                onClick={() => {
                  const text = `[Lumina EMS] Thông tin tài khoản nhân sự:\n- Link đăng nhập: ${window.location.origin}\n- Tên đăng nhập: ${successNotice.username}\n- Email: ${successNotice.email}\n- Mật khẩu: ${successNotice.temporaryPassword} (hoặc mật khẩu mặc định: 123)`;
                  navigator.clipboard?.writeText(text);
                  alert('Đã sao chép thông tin tài khoản vào bộ nhớ tạm!');
                }}
              >
                📋 Sao Chép Thông Tin
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1, padding: '10px', fontWeight: 800, fontSize: '0.88rem' }}
                onClick={() => setSuccessNotice(null)}
              >
                ✓ Đã Hiểu & Đóng
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ══ THANH ĐIỀU HƯỚNG 3 PHÂN HỆ QUẢN LÝ DANH MỤC ══ */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 16,
        background: "var(--ground)",
        padding: '16px 20px',
        borderRadius: 14,
        border: "1px solid var(--border-default)",
        boxShadow: '0 2px 8px rgba(0,0,0,0.03)'
      }}>
        {/* TABS SELECTOR */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            onClick={() => setCurrentTab('STAFF')}
            style={{
              padding: '10px 18px',
              borderRadius: 8,
              border: currentTab === 'STAFF' ? '2px solid var(--daylight)' : '1px solid #CBD5E1',
              background: currentTab === 'STAFF' ? 'var(--daylight)' : '#F8FAFC',
              color: currentTab === 'STAFF' ? '#FFFFFF' : '#334155',
              fontWeight: 800,
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: currentTab === 'STAFF' ? '0 3px 10px rgba(24, 119, 242, 0.3)' : 'none'
            }}
          >
            <Users size={18} />
            <span>Quản Lý Nhân Viên</span>
            <span style={{
              background: currentTab === 'STAFF' ? 'rgba(255,255,255,0.25)' : '#E2E8F0',
              padding: '2px 7px',
              borderRadius: 12,
              fontSize: '0.74rem'
            }}>
              {staffList.length}
            </span>
          </button>

          <button
            onClick={() => setCurrentTab('CUSTOMERS')}
            style={{
              padding: '10px 18px',
              borderRadius: 8,
              border: currentTab === 'CUSTOMERS' ? '2px solid var(--daylight)' : '1px solid #CBD5E1',
              background: currentTab === 'CUSTOMERS' ? 'var(--daylight)' : '#F8FAFC',
              color: currentTab === 'CUSTOMERS' ? '#FFFFFF' : '#334155',
              fontWeight: 800,
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: currentTab === 'CUSTOMERS' ? '0 3px 10px rgba(24, 119, 242, 0.3)' : 'none'
            }}
          >
            <UserCheck size={18} />
            <span>Quản Lý Khách Hàng</span>
            <span style={{
              background: currentTab === 'CUSTOMERS' ? 'rgba(255,255,255,0.25)' : '#E2E8F0',
              padding: '2px 7px',
              borderRadius: 12,
              fontSize: '0.74rem'
            }}>
              {customersList.length}
            </span>
          </button>

          <button
            onClick={() => setCurrentTab('PARTNERS')}
            style={{
              padding: '10px 18px',
              borderRadius: 8,
              border: currentTab === 'PARTNERS' ? '2px solid var(--daylight)' : '1px solid #CBD5E1',
              background: currentTab === 'PARTNERS' ? 'var(--daylight)' : '#F8FAFC',
              color: currentTab === 'PARTNERS' ? '#FFFFFF' : '#334155',
              fontWeight: 800,
              fontSize: '0.88rem',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: currentTab === 'PARTNERS' ? '0 3px 10px rgba(24, 119, 242, 0.3)' : 'none'
            }}
          >
            <Briefcase size={18} />
            <span>Quản Lý Đối Tác Doanh Nghiệp</span>
            <span style={{
              background: currentTab === 'PARTNERS' ? 'rgba(255,255,255,0.25)' : '#E2E8F0',
              padding: '2px 7px',
              borderRadius: 12,
              fontSize: '0.74rem'
            }}>
              {partnersList.length}
            </span>
          </button>
        </div>

        {/* Ô TÌM KIẾM NHANH */}
        <div style={{ position: 'relative', width: 260 }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: 11, color: "var(--text-muted)" }} />
          <input
            type="text"
            placeholder={
              currentTab === 'STAFF' ? 'Tìm nhân viên, chức vụ, SĐT...' :
                currentTab === 'CUSTOMERS' ? 'Tìm khách hàng, email, hạng vé...' : 'Tìm đối tác, MST, lĩnh vực...'
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '8px 12px 8px 36px',
              borderRadius: 8,
              border: "1px solid var(--border-subtle)",
              fontSize: '0.84rem',
              color: "var(--text-headline)",
              outline: 'none'
            }}
          />
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════
          1. BẢNG QUẢN LÝ NHÂN VIÊN SỰ KIỆN (CHUẨN LUMINA EMS)
      ══════════════════════════════════════════════════════════════════ */}
      {currentTab === 'STAFF' && (
        <div style={{
          background: "var(--ground)",
          borderRadius: 12,
          border: "1px solid var(--border-default)",
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
          overflow: 'hidden'
        }}>
          {/* HEADER CỦA BẢNG: TIÊU ĐỀ + NÚT THÊM */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '16px 20px',
            borderBottom: "1px solid var(--border-subtle)"
          }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: "var(--text-headline)" }}>
                Danh sách nhân sự sự kiện ({filteredStaff.length})
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: "var(--text-muted)" }}>
                Đội ngũ điều phối sân khấu, kỹ thuật AV, phòng vé Box Office và vận hành khán đài
              </p>
            </div>

            {/* NÚT THÊM + XANH */}
            <button
              onClick={handleOpenAdd}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--daylight)',
                fontWeight: 800,
                fontSize: '0.94rem',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                cursor: 'pointer',
                padding: '6px 12px',
                borderRadius: 6
              }}
            >
              <span>Thêm</span>
              <Plus size={18} strokeWidth={3} />
            </button>
          </div>

          {/* TABLE NHÂN VIÊN */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{
                  background: 'var(--daylight)',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '0.8rem',
                  letterSpacing: '0.5px'
                }}>
                  <th style={{ padding: '14px 16px', width: '8%' }}>MÃ NHÂN VIÊN</th>
                  <th style={{ padding: '14px 14px', width: '7%', textAlign: 'center' }}>HÌNH ẢNH</th>
                  <th style={{ padding: '14px 16px', width: '14%' }}>HỌ TÊN</th>
                  <th style={{ padding: '14px 12px', width: '6%' }}>GIỚI TÍNH</th>
                  <th style={{ padding: '14px 16px', width: '19%' }}>CHỨC VỤ</th>
                  <th style={{ padding: '14px 14px', width: '10%' }}>SỐ ĐIỆN THOẠI</th>
                  <th style={{ padding: '14px 16px', width: '13%' }}>EMAIL</th>
                  <th style={{ padding: '14px 14px', width: '11%' }}>ĐỊA CHỈ</th>
                  <th style={{ padding: '14px 14px', width: '9%' }}>LƯƠNG</th>
                  <th style={{ padding: '14px 16px', width: '8%', textAlign: 'center' }}>TÙY CHỌN</th>
                </tr>
              </thead>
              <tbody>
                {filteredStaff.map((staff, idx) => (
                  <tr
                    key={staff.id}
                    style={{
                      borderBottom: "1px solid var(--border-subtle)",
                      background: idx % 2 === 0 ? 'var(--ground)' : 'var(--raised)',
                      transition: 'background 0.15s ease'
                    }}
                  >
                    {/* Cột 1: Mã nhân viên */}
                    <td style={{ padding: '12px 16px', fontWeight: 800, color: 'var(--daylight)' }}>
                      {staff.id}
                    </td>

                    {/* Cột 2: Hình ảnh */}
                    <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                      <UserAvatar avatar={staff.avatar} name={staff.fullname} size={42} />
                    </td>

                    {/* Cột 3: Họ tên */}
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: "var(--text-headline)" }}>
                      {staff.fullname}
                    </td>

                    {/* Cột 4: Giới tính */}
                    <td style={{ padding: '12px 12px', color: "var(--text-muted)" }}>
                      {staff.gender || '—'}
                    </td>

                    {/* Cột 5: Chức vụ */}
                    <td style={{ padding: '12px 16px', color: "var(--text-headline)", fontWeight: 600 }}>
                      <span style={{
                        display: 'inline-block',
                        background: '#EFF6FF',
                        color: '#1D4ED8',
                        padding: '4px 10px',
                        borderRadius: 6,
                        fontSize: '0.8rem',
                        fontWeight: 700
                      }}>
                        {staff.role}
                      </span>
                    </td>

                    {/* Cột 6: Số điện thoại */}
                    <td style={{ padding: '12px 14px', color: "var(--text-headline)", fontWeight: 600 }}>
                      {staff.phone}
                    </td>

                    {/* Cột 7: Email */}
                    <td style={{ padding: '12px 16px', color: "var(--text-muted)" }}>
                      {staff.email}
                    </td>

                    {/* Cột 8: Địa chỉ */}
                    <td style={{ padding: '12px 14px', color: "var(--text-muted)" }}>
                      {staff.address}
                    </td>

                    {/* Cột 9: Lương */}
                    <td style={{ padding: '12px 14px', color: "var(--text-headline)", fontWeight: 800 }}>
                      {formatVND(staff.salary)}
                    </td>

                    {/* Cột 10: Tùy chọn (Sửa / Xóa) */}
                    <td style={{ padding: '10px 16px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                        <button
                          onClick={() => handleOpenEdit(staff)}
                          title="Chỉnh sửa nhân viên"
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 6,
                            background: '#F59E0B',
                            color: '#FFFFFF',
                            border: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            boxShadow: '0 1px 3px rgba(245, 158, 11, 0.3)'
                          }}
                        >
                          <Edit3 size={15} />
                        </button>

                        <button
                          onClick={() => setDeleteConfirmTarget({ type: 'STAFF', item: staff })}
                          title="Xóa nhân viên"
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 6,
                            background: '#EF4444',
                            color: '#FFFFFF',
                            border: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            boxShadow: '0 1px 3px rgba(239, 68, 68, 0.3)'
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          2. BẢNG QUẢN LÝ KHÁCH HÀNG MUA VÉ CONCERT (CHUẨN LUMINA EMS)
      ══════════════════════════════════════════════════════════════════ */}
      {currentTab === 'CUSTOMERS' && (
        <div style={{
          background: "var(--ground)",
          borderRadius: 12,
          border: "1px solid var(--border-default)",
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
          overflow: 'hidden'
        }}>
          {/* HEADER CỦA BẢNG */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '16px 20px',
            borderBottom: "1px solid var(--border-subtle)"
          }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: "var(--text-headline)" }}>
                Danh sách khán giả &amp; khách hàng thành viên ({filteredCustomers.length})
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: "var(--text-muted)" }}>
                Dữ liệu khách hàng mua vé trực tuyến, thành viên VIP và lịch sử tham gia concert
              </p>
            </div>

            {/* NÚT THÊM + */}
            <button
              onClick={handleOpenAdd}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--daylight)',
                fontWeight: 800,
                fontSize: '0.94rem',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                cursor: 'pointer',
                padding: '6px 12px',
                borderRadius: 6
              }}
            >
              <span>Thêm</span>
              <Plus size={18} strokeWidth={3} />
            </button>
          </div>

          {/* TABLE KHÁCH HÀNG */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{
                  background: 'var(--daylight)',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '0.8rem',
                  letterSpacing: '0.5px'
                }}>
                  <th style={{ padding: '14px 16px', width: '9%' }}>MÃ KHÁCH HÀNG</th>
                  <th style={{ padding: '14px 14px', width: '8%', textAlign: 'center' }}>HÌNH ẢNH</th>
                  <th style={{ padding: '14px 16px', width: '16%' }}>TÊN KHÁCH HÀNG</th>
                  <th style={{ padding: '14px 16px', width: '13%' }}>SỐ ĐIỆN THOẠI</th>
                  <th style={{ padding: '14px 16px', width: '17%' }}>EMAIL</th>
                  <th style={{ padding: '14px 16px', width: '11%' }}>NGÀY SINH</th>
                  <th style={{ padding: '14px 14px', width: '8%' }}>GIỚI TÍNH</th>
                  <th style={{ padding: '14px 14px', width: '12%' }}>HẠNG THÀNH VIÊN</th>
                  <th style={{ padding: '14px 16px', width: '9%', textAlign: 'center' }}>TÙY CHỌN</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((cust, idx) => (
                  <tr
                    key={cust.id}
                    style={{
                      borderBottom: "1px solid var(--border-subtle)",
                      background: idx % 2 === 0 ? 'var(--ground)' : 'var(--raised)',
                      transition: 'background 0.15s ease'
                    }}
                  >
                    {/* Cột 1: Mã khách hàng */}
                    <td style={{ padding: '12px 16px', fontWeight: 800, color: 'var(--daylight)' }}>
                      {cust.id}
                    </td>

                    {/* Cột 2: Hình ảnh */}
                    <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                      <UserAvatar avatar={cust.avatar} name={cust.fullname} size={42} />
                    </td>

                    {/* Cột 3: Tên khách hàng */}
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: "var(--text-headline)" }}>
                      {cust.fullname}
                    </td>

                    {/* Cột 4: Số điện thoại */}
                    <td style={{ padding: '12px 16px', color: "var(--text-headline)", fontWeight: 600 }}>
                      {cust.phone}
                    </td>

                    {/* Cột 5: Email */}
                    <td style={{ padding: '12px 16px', color: "var(--text-muted)" }}>
                      {cust.email}
                    </td>

                    {/* Cột 6: Ngày sinh */}
                    <td style={{ padding: '12px 16px', color: "var(--text-muted)" }}>
                      {cust.birthday}
                    </td>

                    {/* Cột 7: Giới tính */}
                    <td style={{ padding: '12px 14px', color: "var(--text-muted)" }}>
                      {cust.gender || '—'}
                    </td>

                    {/* Cột 8: Hạng thành viên */}
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{
                        display: 'inline-block',
                        background: cust.tier?.includes('Diamond') ? '#FEF3C7' :
                          cust.tier?.includes('Backstage') ? '#F3E8FF' :
                            cust.tier?.includes('Gold') ? '#FEF9C3' : '#F1F5F9',
                        color: cust.tier?.includes('Diamond') ? '#92400E' :
                          cust.tier?.includes('Backstage') ? '#7E22CE' :
                            cust.tier?.includes('Gold') ? '#854D0E' : '#334155',
                        padding: '4px 8px',
                        borderRadius: 6,
                        fontSize: '0.75rem',
                        fontWeight: 700
                      }}>
                        {cust.tier || 'Thành viên'}
                      </span>
                    </td>

                    {/* Cột 9: Tùy chọn */}
                    <td style={{ padding: '10px 16px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                        <button
                          onClick={() => handleOpenEdit(cust)}
                          title="Chỉnh sửa khách hàng"
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 6,
                            background: '#F59E0B',
                            color: '#FFFFFF',
                            border: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            boxShadow: '0 1px 3px rgba(245, 158, 11, 0.3)'
                          }}
                        >
                          <Edit3 size={15} />
                        </button>

                        <button
                          onClick={() => setDeleteConfirmTarget({ type: 'CUSTOMER', item: cust })}
                          title="Xóa khách hàng"
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 6,
                            background: '#EF4444',
                            color: '#FFFFFF',
                            border: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            boxShadow: '0 1px 3px rgba(239, 68, 68, 0.3)'
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          3. BẢNG QUẢN LÝ ĐỐI TÁC DOANH NGHIỆP & TÀI TRỢ B2B
      ══════════════════════════════════════════════════════════════════ */}
      {currentTab === 'PARTNERS' && (
        <div style={{
          background: "var(--ground)",
          borderRadius: 12,
          border: "1px solid var(--border-default)",
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)',
          overflow: 'hidden'
        }}>
          {/* HEADER CỦA BẢNG */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '16px 20px',
            borderBottom: "1px solid var(--border-subtle)"
          }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800, color: "var(--text-headline)" }}>
                Danh sách đối tác doanh nghiệp &amp; nhà tài trợ B2B ({filteredPartners.length})
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: "var(--text-muted)" }}>
                Các tập đoàn công nghệ, ngân hàng, nhãn hàng tài trợ và đối tác sản xuất âm nhạc chiến lược
              </p>
            </div>

            <button
              onClick={handleOpenAdd}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--daylight)',
                fontWeight: 800,
                fontSize: '0.94rem',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                cursor: 'pointer',
                padding: '6px 12px',
                borderRadius: 6
              }}
            >
              <span>Thêm</span>
              <Plus size={18} strokeWidth={3} />
            </button>
          </div>

          {/* TABLE ĐỐI TÁC */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{
                  background: 'var(--daylight)',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '0.8rem',
                  letterSpacing: '0.5px'
                }}>
                  <th style={{ padding: '14px 16px', width: '8%' }}>MÃ ĐỐI TÁC</th>
                  <th style={{ padding: '14px 14px', width: '7%', textAlign: 'center' }}>LOGO</th>
                  <th style={{ padding: '14px 16px', width: '22%' }}>TÊN DOANH NGHIỆP / TỔ CHỨC</th>
                  <th style={{ padding: '14px 14px', width: '10%' }}>MÃ SỐ THUẾ</th>
                  <th style={{ padding: '14px 14px', width: '12%' }}>ĐẠI DIỆN</th>
                  <th style={{ padding: '14px 14px', width: '10%' }}>HOTLINE</th>
                  <th style={{ padding: '14px 14px', width: '11%' }}>GIÁ TRỊ HĐ</th>
                  <th style={{ padding: '14px 14px', width: '12%' }}>CẤP BẬC ĐỐI TÁC</th>
                  <th style={{ padding: '14px 16px', width: '8%', textAlign: 'center' }}>TÙY CHỌN</th>
                </tr>
              </thead>
              <tbody>
                {filteredPartners.map((partner, idx) => (
                  <tr
                    key={partner.id}
                    style={{
                      borderBottom: "1px solid var(--border-subtle)",
                      background: idx % 2 === 0 ? 'var(--ground)' : 'var(--raised)',
                      transition: 'background 0.15s ease'
                    }}
                  >
                    {/* Cột 1: Mã đối tác */}
                    <td style={{ padding: '12px 16px', fontWeight: 800, color: 'var(--daylight)' }}>
                      {partner.id}
                    </td>

                    {/* Cột 2: Logo */}
                    <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                      <UserAvatar avatar={partner.logo} name={partner.companyName} size={42} isCompany={true} />
                    </td>

                    {/* Cột 3: Tên doanh nghiệp */}
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 800, color: "var(--text-headline)", fontSize: '0.88rem' }}>
                        {partner.companyName}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: "var(--text-muted)", marginTop: 2 }}>
                        {partner.field}
                      </div>
                    </td>

                    {/* Cột 4: Mã số thuế */}
                    <td style={{ padding: '12px 14px', color: "var(--text-muted)", fontFamily: 'monospace', fontWeight: 600 }}>
                      {partner.taxCode}
                    </td>

                    {/* Cột 5: Người đại diện */}
                    <td style={{ padding: '12px 14px', color: "var(--text-headline)", fontWeight: 600 }}>
                      {partner.representative}
                    </td>

                    {/* Cột 6: Điện thoại */}
                    <td style={{ padding: '12px 14px', color: "var(--text-headline)", fontWeight: 600 }}>
                      {partner.phone}
                    </td>

                    {/* Cột 7: Giá trị hợp đồng */}
                    <td style={{ padding: '12px 14px', color: '#059669', fontWeight: 800 }}>
                      {formatShortVND(partner.contractValue || 0)}
                    </td>

                    {/* Cột 8: Hạng đối tác */}
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{
                        display: 'inline-block',
                        background: partner.tier?.includes('Kim Cương') ? '#EFF6FF' :
                          partner.tier?.includes('Vàng') ? '#FEF9C3' :
                            partner.tier?.includes('Chiến Lược') ? '#F3E8FF' : '#F1F5F9',
                        color: partner.tier?.includes('Kim Cương') ? '#1D4ED8' :
                          partner.tier?.includes('Vàng') ? '#854D0E' :
                            partner.tier?.includes('Chiến Lược') ? '#7E22CE' : '#334155',
                        padding: '4px 8px',
                        borderRadius: 6,
                        fontSize: '0.75rem',
                        fontWeight: 700
                      }}>
                        {partner.tier}
                      </span>
                    </td>

                    {/* Cột 9: Tùy chọn */}
                    <td style={{ padding: '10px 16px', textAlign: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                        <button
                          onClick={() => handleOpenEdit(partner)}
                          title="Chỉnh sửa đối tác"
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 6,
                            background: '#F59E0B',
                            color: '#FFFFFF',
                            border: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            boxShadow: '0 1px 3px rgba(245, 158, 11, 0.3)'
                          }}
                        >
                          <Edit3 size={15} />
                        </button>

                        <button
                          onClick={() => setDeleteConfirmTarget({ type: 'PARTNER', item: partner })}
                          title="Xóa đối tác"
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 6,
                            background: '#EF4444',
                            color: '#FFFFFF',
                            border: 'none',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            boxShadow: '0 1px 3px rgba(239, 68, 68, 0.3)'
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL: THÊM MỚI / CHỈNH SỬA
      ══════════════════════════════════════════════════════════════════ */}
      {modalType && (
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
            background: "var(--ground)",
            borderRadius: 14,
            width: '100%',
            maxWidth: 540,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            overflow: 'hidden',
            border: "1px solid var(--border-default)"
          }}>
            {/* MODAL HEADER */}
            <div style={{
              padding: '16px 22px',
              background: 'var(--daylight)',
              color: '#FFFFFF',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                {modalType === 'ADD_STAFF' && '➕ Thêm Nhân Sự Mới'}
                {modalType === 'EDIT_STAFF' && '✏️ Chỉnh Sửa Nhân Sự'}
                {modalType === 'ADD_CUSTOMER' && '➕ Thêm Khách Hàng Mới'}
                {modalType === 'EDIT_CUSTOMER' && '✏️ Chỉnh Sửa Khách Hàng'}
                {modalType === 'ADD_PARTNER' && '➕ Thêm Đối Tác Mới'}
                {modalType === 'EDIT_PARTNER' && '✏️ Chỉnh Sửa Đối Tác'}
              </h4>
              <button
                onClick={() => setModalType(null)}
                style={{ background: 'transparent', border: 'none', color: '#FFF', cursor: 'pointer', display: 'flex' }}
              >
                <X size={20} />
              </button>
            </div>

            {/* MODAL BODY FORM */}
            <form onSubmit={handleSaveForm} style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 14 }}>

              {/* FORM CHO NHÂN VIÊN */}
              {(modalType === 'ADD_STAFF' || modalType === 'EDIT_STAFF') && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Mã nhân viên:
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.id || ''}
                        onChange={(e) => setFormData(p => ({ ...p, id: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Giới tính:
                      </label>
                      <select
                        value={formData.gender || 'Nam'}
                        onChange={(e) => setFormData(p => ({ ...p, gender: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      >
                        <option value="Nam">Nam</option>
                        <option value="Nữ">Nữ</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                      Họ và tên:
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ví dụ: Nguyễn Văn Phúc..."
                      value={formData.fullname || ''}
                      onChange={(e) => setFormData(p => ({ ...p, fullname: e.target.value }))}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Chức vụ sự kiện:
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Ví dụ: Đạo diễn sân khấu, Kỹ thuật AV, Soát vé..."
                        value={formData.role || ''}
                        onChange={(e) => setFormData(p => ({ ...p, role: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Lương (VNĐ):
                      </label>
                      <input
                        type="number"
                        required
                        value={formData.salary || ''}
                        onChange={(e) => setFormData(p => ({ ...p, salary: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Số điện thoại:
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.phone || ''}
                        onChange={(e) => setFormData(p => ({ ...p, phone: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Email:
                      </label>
                      <input
                        type="email"
                        required
                        value={formData.email || ''}
                        onChange={(e) => setFormData(p => ({ ...p, email: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                      Địa chỉ:
                    </label>
                    <input
                      type="text"
                      value={formData.address || ''}
                      onChange={(e) => setFormData(p => ({ ...p, address: e.target.value }))}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 6 }}>
                      Ảnh chân dung nhân sự (Avatar) — Bấm vào để mở file lấy ảnh:
                    </label>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '10px 12px',
                        borderRadius: 8,
                        border: '1px dashed #94A3B8',
                        background: "var(--raised)"
                      }}>
                        <div
                          onClick={() => staffFileInputRef.current?.click()}
                          style={{
                            width: 54,
                            height: 54,
                            borderRadius: '50%',
                            overflow: 'hidden',
                            border: '2px solid #3B82F6',
                            background: '#E2E8F0',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
                          }}
                          title="Bấm vào đây để mở file lấy ảnh từ máy"
                        >
                          {formData.avatar ? (
                            <img src={formData.avatar} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <Camera size={22} color="#64748B" />
                          )}
                        </div>

                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            <button
                              type="button"
                              onClick={() => staffFileInputRef.current?.click()}
                              style={{
                                padding: '5px 12px',
                                background: '#3B82F6',
                                color: '#FFF',
                                border: 'none',
                                borderRadius: 6,
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6
                              }}
                            >
                              <Upload size={14} /> Mở file lấy ảnh
                            </button>
                            {formData.avatar && (
                              <button
                                type="button"
                                onClick={() => setFormData(p => ({ ...p, avatar: '' }))}
                                style={{
                                  padding: '4px 8px',
                                  background: '#FEE2E2',
                                  color: '#EF4444',
                                  border: '1px solid #FCA5A5',
                                  borderRadius: 6,
                                  fontSize: '0.74rem',
                                  cursor: 'pointer',
                                  fontWeight: 600
                                }}
                              >
                                Xóa ảnh
                              </button>
                            )}
                            <span style={{ fontSize: '0.72rem', color: "var(--text-muted)" }}>
                              (Hỗ trợ JPG, PNG, WEBP)
                            </span>
                          </div>

                          <input
                            ref={staffFileInputRef}
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={(e) => handleImageFileSelect(e, (url) => setFormData(p => ({ ...p, avatar: url })))}
                          />

                          <input
                            type="text"
                            placeholder="Hoặc dán link ảnh trực tiếp (https://...)"
                            value={formData.avatar || ''}
                            onChange={(e) => setFormData(p => ({ ...p, avatar: e.target.value }))}
                            style={{ width: '100%', padding: '6px 8px', borderRadius: 5, border: "1px solid var(--border-subtle)", fontSize: '0.78rem' }}
                          />
                        </div>
                      </div>
                  </div>
                </>
              )}

              {/* FORM CHO KHÁCH HÀNG */}
              {(modalType === 'ADD_CUSTOMER' || modalType === 'EDIT_CUSTOMER') && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Mã khách hàng:
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.id || ''}
                        onChange={(e) => setFormData(p => ({ ...p, id: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Giới tính:
                      </label>
                      <select
                        value={formData.gender || 'Nam'}
                        onChange={(e) => setFormData(p => ({ ...p, gender: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      >
                        <option value="Nam">Nam</option>
                        <option value="Nữ">Nữ</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                      Tên khách hàng:
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.fullname || ''}
                      onChange={(e) => setFormData(p => ({ ...p, fullname: e.target.value }))}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Số điện thoại:
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.phone || ''}
                        onChange={(e) => setFormData(p => ({ ...p, phone: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Email:
                      </label>
                      <input
                        type="email"
                        required
                        value={formData.email || ''}
                        onChange={(e) => setFormData(p => ({ ...p, email: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Ngày sinh:
                      </label>
                      <input
                        type="date"
                        value={formData.birthday || '1998-01-01'}
                        onChange={(e) => setFormData(p => ({ ...p, birthday: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Hạng thành viên:
                      </label>
                      <select
                        value={formData.tier || 'VIP Gold'}
                        onChange={(e) => setFormData(p => ({ ...p, tier: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      >
                        <option value="VIP Diamond">VIP Diamond</option>
                        <option value="VVIP Backstage">VVIP Backstage</option>
                        <option value="VIP Gold">VIP Gold</option>
                        <option value="Fan Zone Early Bird">Fan Zone Early Bird</option>
                        <option value="Standard GA">Standard GA</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 6 }}>
                      Ảnh đại diện khách hàng — Bấm vào để mở file lấy ảnh:
                    </label>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: '10px 12px',
                        borderRadius: 8,
                        border: '1px dashed #94A3B8',
                        background: "var(--raised)"
                      }}>
                        <div
                          onClick={() => customerFileInputRef.current?.click()}
                          style={{
                            width: 54,
                            height: 54,
                            borderRadius: '50%',
                            overflow: 'hidden',
                            border: '2px solid #10B981',
                            background: '#E2E8F0',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
                          }}
                          title="Bấm vào đây để mở file lấy ảnh"
                        >
                          {formData.avatar ? (
                            <img src={formData.avatar} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <Camera size={22} color="#64748B" />
                          )}
                        </div>

                        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                            <button
                              type="button"
                              onClick={() => customerFileInputRef.current?.click()}
                              style={{
                                padding: '5px 12px',
                                background: '#10B981',
                                color: '#FFF',
                                border: 'none',
                                borderRadius: 6,
                                fontSize: '0.78rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6
                              }}
                            >
                              <Upload size={14} /> Mở file lấy ảnh
                            </button>
                            {formData.avatar && (
                              <button
                                type="button"
                                onClick={() => setFormData(p => ({ ...p, avatar: '' }))}
                                style={{
                                  padding: '4px 8px',
                                  background: '#FEE2E2',
                                  color: '#EF4444',
                                  border: '1px solid #FCA5A5',
                                  borderRadius: 6,
                                  fontSize: '0.74rem',
                                  cursor: 'pointer',
                                  fontWeight: 600
                                }}
                              >
                                Xóa ảnh
                              </button>
                            )}
                            <span style={{ fontSize: '0.72rem', color: "var(--text-muted)" }}>
                              (Hỗ trợ JPG, PNG, WEBP)
                            </span>
                          </div>

                          <input
                            ref={customerFileInputRef}
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={(e) => handleImageFileSelect(e, (url) => setFormData(p => ({ ...p, avatar: url })))}
                          />

                          <input
                            type="text"
                            placeholder="Hoặc dán link ảnh trực tiếp (https://...)"
                            value={formData.avatar || ''}
                            onChange={(e) => setFormData(p => ({ ...p, avatar: e.target.value }))}
                            style={{ width: '100%', padding: '6px 8px', borderRadius: 5, border: "1px solid var(--border-subtle)", fontSize: '0.78rem' }}
                          />
                        </div>
                      </div>
                  </div>
                </>
              )}

              {/* FORM CHO ĐỐI TÁC */}
              {(modalType === 'ADD_PARTNER' || modalType === 'EDIT_PARTNER') && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Mã đối tác:
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.id || ''}
                        onChange={(e) => setFormData(p => ({ ...p, id: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Mã số thuế:
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.taxCode || ''}
                        onChange={(e) => setFormData(p => ({ ...p, taxCode: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                      Tên doanh nghiệp / Đơn vị:
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.companyName || ''}
                      onChange={(e) => setFormData(p => ({ ...p, companyName: e.target.value }))}
                      style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Người đại diện:
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.representative || ''}
                        onChange={(e) => setFormData(p => ({ ...p, representative: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Cấp bậc đối tác:
                      </label>
                      <select
                        value={formData.tier || 'Đối tác Vàng'}
                        onChange={(e) => setFormData(p => ({ ...p, tier: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      >
                        <option value="Đối tác Kim Cương">Đối tác Kim Cương</option>
                        <option value="Đối tác Vàng">Đối tác Vàng</option>
                        <option value="Đối tác Chiến Lược">Đối tác Chiến Lược</option>
                        <option value="Đối tác Đồng Hành">Đối tác Đồng Hành</option>
                      </select>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Số điện thoại liên hệ:
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.phone || ''}
                        onChange={(e) => setFormData(p => ({ ...p, phone: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Email liên hệ:
                      </label>
                      <input
                        type="email"
                        required
                        value={formData.email || ''}
                        onChange={(e) => setFormData(p => ({ ...p, email: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: 12 }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Lĩnh vực hợp tác &amp; tài trợ:
                      </label>
                      <input
                        type="text"
                        value={formData.field || ''}
                        onChange={(e) => setFormData(p => ({ ...p, field: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 4 }}>
                        Giá trị hợp đồng (VNĐ):
                      </label>
                      <input
                        type="number"
                        value={formData.contractValue || ''}
                        onChange={(e) => setFormData(p => ({ ...p, contractValue: e.target.value }))}
                        style={{ width: '100%', padding: '8px 10px', borderRadius: 6, border: "1px solid var(--border-subtle)", fontSize: '0.84rem' }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: "var(--text-secondary)", marginBottom: 6 }}>
                      Logo đối tác doanh nghiệp — Bấm vào để mở file lấy ảnh:
                    </label>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: '1px dashed #94A3B8',
                      background: "var(--raised)"
                    }}>
                      {/* Bấm vào ảnh để mở file */}
                      <input
                        ref={partnerFileInputRef}
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => handleImageFileSelect(e, (url) => setFormData(p => ({ ...p, logo: url })))}
                      />
                      <div
                        onClick={() => partnerFileInputRef.current?.click()}
                        title="Bấm vào để chọn tệp logo từ máy tính"
                        style={{
                          width: 58,
                          height: 58,
                          borderRadius: 8,
                          overflow: 'hidden',
                          border: '2px solid var(--daylight)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: "var(--ground)",
                          flexShrink: 0,
                          boxShadow: '0 2px 6px rgba(24, 119, 242, 0.25)',
                          position: 'relative'
                        }}
                      >
                        {formData.logo ? (
                          <img
                            src={formData.logo}
                            alt="Logo preview"
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = 'https://images.unsplash.com/photo-1549923746-c502d488b3ea?auto=format&fit=crop&w=160&q=80';
                            }}
                          />
                        ) : (
                          <div style={{ fontSize: '0.65rem', color: "var(--text-muted)", textAlign: 'center', padding: 2, fontWeight: 700 }}>
                            Chọn logo
                          </div>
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
                          Đổi tệp
                        </div>
                      </div>

                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
                          <button
                            type="button"
                            onClick={() => partnerFileInputRef.current?.click()}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 6,
                              padding: '6px 12px',
                              borderRadius: 6,
                              background: 'var(--daylight)',
                              color: '#FFFFFF',
                              border: 'none',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            📁 Mở file lấy ảnh từ máy
                          </button>
                          {formData.logo && (
                            <button
                              type="button"
                              onClick={() => setFormData(p => ({ ...p, logo: '' }))}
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
                          placeholder="Hoặc dán URL link ảnh logo: https://..."
                          value={formData.logo || ''}
                          onChange={(e) => setFormData(p => ({ ...p, logo: e.target.value }))}
                          style={{
                            width: '100%',
                            padding: '6px 10px',
                            borderRadius: 6,
                            border: "1px solid var(--border-subtle)",
                            fontSize: '0.78rem',
                            background: "var(--ground)"
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* NÚT THAO TÁC */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10, paddingTop: 14, borderTop: '1px solid #E2E8F0' }}>
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 6,
                    border: "1px solid var(--border-subtle)",
                    background: "var(--raised)",
                    color: "var(--text-muted)",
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
                    background: 'var(--daylight)',
                    color: '#FFFFFF',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(24, 119, 242, 0.3)'
                  }}
                >
                  Lưu Thông Tin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          MODAL XÁC NHẬN XÓA
      ══════════════════════════════════════════════════════════════════ */}
      {deleteConfirmTarget && (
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
            background: "var(--ground)",
            borderRadius: 14,
            width: '100%',
            maxWidth: 420,
            padding: 24,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)',
            textAlign: 'center',
            border: "1px solid var(--border-default)"
          }}>
            <div style={{
              width: 52,
              height: 52,
              borderRadius: '50%',
              background: '#FEE2E2',
              color: '#DC2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px'
            }}>
              <Trash2 size={26} />
            </div>

            <h4 style={{ margin: '0 0 8px', fontSize: '1.1rem', fontWeight: 800, color: "var(--text-headline)" }}>
              Xác Nhận Xóa Dữ Liệu?
            </h4>
            <p style={{ margin: '0 0 20px', fontSize: '0.85rem', color: "var(--text-muted)", lineHeight: 1.5 }}>
              Bạn có chắc chắn muốn xóa bản ghi: <strong style={{ color: "var(--text-headline)" }}>{deleteConfirmTarget.item.fullname || deleteConfirmTarget.item.companyName}</strong> (Mã: {deleteConfirmTarget.item.id})? Hành động này không thể hoàn tác.
            </p>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button
                onClick={() => setDeleteConfirmTarget(null)}
                style={{
                  padding: '9px 18px',
                  borderRadius: 8,
                  border: "1px solid var(--border-subtle)",
                  background: "var(--raised)",
                  color: "var(--text-muted)",
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                Hủy bỏ
              </button>
              <button
                onClick={handleConfirmDelete}
                style={{
                  padding: '9px 22px',
                  borderRadius: 8,
                  border: 'none',
                  background: '#EF4444',
                  color: '#FFFFFF',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(239, 68, 68, 0.3)'
                }}
              >
                Xóa Vĩnh Viễn
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
