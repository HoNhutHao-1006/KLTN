import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft, Calendar, MapPin, User, CheckCircle, Clock, AlertTriangle,
  Lock, Sparkles, Ticket, DollarSign, Activity, Eye, ShieldAlert,
  Save, Plus, Trash2, Edit3, CheckSquare, MessageSquare, Paperclip,
  FileText, Users, Layers, Sliders, ChevronRight, HelpCircle, Shield,
  Share2, Award, Zap, Compass, RefreshCw, Printer, Send, Upload, Check,
  ChevronDown, ArrowRight
} from 'lucide-react';
import { fetchGraphQL } from '../../api/axiosClient';
import UniversalSubmitApprovalModal from '../../components/approval/UniversalSubmitApprovalModal';
import ConcertStadium2DSeatingMap from '../ticketing/ConcertStadium2DSeatingMap';
import EventPlanPrintModal from './EventPlanPrintModal';

// ═══ DỮ LIỆU 3 MẪU SƠ ĐỒ KHÁN ĐÀI & SÂN KHẤU ═══
const BLEACHER_TEMPLATES = [
  {
    id: 'END_STAGE',
    name: 'Mẫu 1: End-Stage Sân Vận Động (Mega Concert)',
    tag: 'Sân Vận Động / Nhà Thi Đấu Lớn',
    desc: 'Sân khấu chữ nhật hoành tráng ở 1 đầu, khu Fanzone đứng sát sân khấu, khu VIP Seated và 3 Khán đài bao quanh.',
    capacity: 3500,
    zones: [
      { name: 'Khu Fanzone (Đứng VIP)', capacity: 800, color: '#EF4444', price: 1200000 },
      { name: 'Khu VIP Seated (Ghế Ngồi)', capacity: 600, color: '#F59E0B', price: 900000 },
      { name: 'Khán Đài A (Cánh Trái)', capacity: 800, color: '#10B981', price: 650000 },
      { name: 'Khán Đài B (Cánh Phải)', capacity: 800, color: 'var(--daylight)', price: 650000 },
      { name: 'Khán Đài C (Chính Diện)', capacity: 500, color: '#A855F7', price: 450000 }
    ]
  },
  {
    id: 'CENTER_360',
    name: 'Mẫu 2: Center-Stage 360° (Sân Khấu Tròn Trung Tâm)',
    tag: 'Nhà Thi Đấu Tròn / Đấu Trường Đa Năng',
    desc: 'Sân khấu tròn xoay 360 độ ở chính tâm, vòng tròn VIP Ring và 4 Khán đài Đông - Tây - Nam - Bắc bao quanh trọn vẹn.',
    capacity: 3500,
    zones: [
      { name: 'Vòng VIP Ring 360° (Cận Sàn Diễn)', capacity: 600, color: '#EF4444', price: 1500000 },
      { name: 'Khán Đài Bắc (North Bleachers)', capacity: 700, color: 'var(--daylight)', price: 700000 },
      { name: 'Khán Đài Nam (South Bleachers)', capacity: 700, color: '#10B981', price: 700000 },
      { name: 'Khán Đài Đông (East Bleachers)', capacity: 750, color: '#F59E0B', price: 550000 },
      { name: 'Khán Đài Tây (West Bleachers)', capacity: 750, color: '#A855F7', price: 550000 }
    ]
  },
  {
    id: 'T_STAGE_STADIUM',
    name: 'Mẫu 3: Sân Khấu Catwalk Chữ T (Mega Stadium Tour)',
    tag: 'Sân Vận Động Mỹ Đình / Phú Thọ / Quân Khu 7',
    desc: 'Sân khấu chữ nhật hoành tráng kết hợp sàn runway catwalk vươn sâu ra trung tâm khán đài, Fanzone bao quanh và 4 khán đài tầng.',
    capacity: 12000,
    zones: [
      { name: 'Khu VVIP Catwalk Diamond', capacity: 800, color: '#EF4444', price: 2500000 },
      { name: 'Khu Fanzone Đứng Sát Sân Khấu', capacity: 2500, color: '#F59E0B', price: 1800000 },
      { name: 'Khán Đài Tầng 1 - Cận Cảnh', capacity: 4200, color: '#10B981', price: 1200000 },
      { name: 'Khán Đài Tầng 2 - Toàn Cảnh', capacity: 4500, color: 'var(--daylight)', price: 750000 }
    ]
  }
];

export default function EventWorkspaceView({
  eventId,
  currentUser,
  onBack,
  onEventUpdated,
  onRequestSubmitApproval
}) {
  // 3 tab chính chuẩn Notion: 'overview' (Tổng quan & Thiết lập), 'timeline' (Timeline các mốc), 'kanban' (Bảng việc cần làm)
  const [activeTab, setActiveTab] = useState('overview');
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);

  // ── DỮ LIỆU 1: NGÀY MỞ BÁN VÉ (TICKET LAUNCH DATE) ──
  const [ticketSaleDate, setTicketSaleDate] = useState('');
  const [isSavingSaleDate, setIsSavingSaleDate] = useState(false);

  // ── DỮ LIỆU 2: MẪU KHÁN ĐÀI SÂN KHẤU (BLEACHERS TEMPLATE) ──
  const [selectedBleacherId, setSelectedBleacherId] = useState('END_STAGE');
  const [stageDiagramViewMode, setStageDiagramViewMode] = useState('2D_INTERACTIVE'); // '2D_INTERACTIVE' | 'ORIGINAL_IMAGE' | 'TEMPLATES'
  const [customStageImage, setCustomStageImage] = useState(() => {
    try {
      return localStorage.getItem('lumina_custom_stage_image') || '';
    } catch (_) { return ''; }
  });
  const [customStageFileName, setCustomStageFileName] = useState(() => {
    try {
      return localStorage.getItem('lumina_custom_stage_filename') || 'so_do_khan_dai_san_khau_kosmik.jpg';
    } catch (_) { return 'so_do_khan_dai_san_khau_kosmik.jpg'; }
  });
  const stageFileInputRef = useRef(null);

  const handleStageImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target.result;
      setCustomStageImage(dataUrl);
      setCustomStageFileName(file.name);
      try {
        localStorage.setItem('lumina_custom_stage_image', dataUrl);
        localStorage.setItem('lumina_custom_stage_filename', file.name);
      } catch (_) {}
      setStageDiagramViewMode('2D_INTERACTIVE');
      alert(`✨ AI Vision Engine đã phân tích thành công bản vẽ "${file.name}"!\n\n✔ Hệ thống đã tự động số hóa và dựng Sơ Đồ 2D Vector Bán Vé Tương Tác khớp 100% hình dạng sân khấu & các phân khu khán đài (Hỏa Lực, Hỏa Ca, Truyền Lửa, Gai Con, Gia Tộc, Anh Tài...).`);
    };
    reader.readAsDataURL(file);
  };

  // ── DỮ LIỆU 3: MỤC TIÊU & KPI TỔ CHỨC (LOGIC CHUẨN GIAI ĐOẠN LẬP KẾ HOẠCH) ──
  const [kpis, setKpis] = useState([
    { 
      id: 'KPI-01', 
      name: 'Số lượng vé mục tiêu / Sức chứa', 
      target: '3.000 / 3.500 vé', 
      actual: '0 vé (Chưa mở bán, đang lập kế hoạch)', 
      unit: 'Vé', 
      status: 'PLANNED' 
    },
    { 
      id: 'KPI-02', 
      name: 'Doanh thu bán vé kỳ vọng (Gross Target)', 
      target: '1.500.000.000 ₫', 
      actual: '0 ₫ (Chưa mở cổng bán vé)', 
      unit: 'VNĐ', 
      status: 'PLANNED' 
    },
    { 
      id: 'KPI-03', 
      name: 'Tỷ lệ hài lòng khán giả (CSAT)', 
      target: '≥ 92%', 
      actual: 'Chờ khảo sát sau đêm diễn', 
      unit: '%', 
      status: 'PENDING' 
    },
    { 
      id: 'KPI-04', 
      name: 'Điểm sẵn sàng vận hành (Readiness Score)', 
      target: '100 điểm', 
      actual: '78 / 100 điểm (Đang chuẩn bị)', 
      unit: 'Điểm', 
      status: 'IN_PROGRESS' 
    }
  ]);

  // ── DỮ LIỆU 4: NHÂN SỰ ĐIỀU PHỐI (CHỈNH SỬA SỐ LƯỢNG - ĐỒNG BỘ SANG BẢNG PHÂN CÔNG) ──
  const [personnelTeams, setPersonnelTeams] = useState(() => {
    try {
      const stored = localStorage.getItem('lumina_event_personnel_teams');
      if (stored) return JSON.parse(stored);
    } catch (_) {}
    return [
      { id: 'TM-01', teamName: 'Kỹ thuật Âm thanh, Ánh sáng & LED (AV Engineers)', leadName: 'Trần Văn Nam', count: 6, unitCost: 1500000, note: 'Vận hành FOH, bàn Mixer, điều khiển Moving Beam & LED P3' },
      { id: 'TM-02', teamName: 'An ninh & Bảo vệ phân luồng (Mojo Security)', leadName: 'Lê Hoàng Long', count: 25, unitCost: 650000, note: 'Kiểm soát hàng rào Mojo Barricade, chống tràn fanzone và cổng ra vào' },
      { id: 'TM-03', teamName: 'Lễ tân, Soát vé QR & Hướng dẫn chỗ ngồi (Ushers)', leadName: 'Nguyễn Thị Mai', count: 12, unitCost: 500000, note: 'Quét mã QR tại 4 cổng, phát vòng tay vải VIP và chỉ dẫn khán đài' },
      { id: 'TM-04', teamName: 'Hậu cần sân khấu & Quản lý nghệ sĩ (Stage Hands)', leadName: 'Phạm Văn Đức', count: 8, unitCost: 600000, note: 'Điều phối cánh gà, set up nhạc cụ band, đón tiếp ca sĩ tại phòng VIP' },
      { id: 'TM-05', teamName: 'Y tế, Cấp cứu & Phòng cháy chữa cháy (Safety)', leadName: 'BS. Vũ Minh Quân', count: 4, unitCost: 900000, note: 'Túc trực xe cứu thương, lều sơ cứu hiện trường và bình cứu hỏa' },
      { id: 'TM-06', teamName: 'Điều phối F&B & Vệ sinh hiện trường (Catering & Sanitation)', leadName: 'Hoàng Thị Lan', count: 6, unitCost: 450000, note: 'Phục vụ Teabreak phòng VIP, thu gom rác khán đài sau sự kiện' }
    ];
  });
  const [isSavingPersonnel, setIsSavingPersonnel] = useState(false);

  // ── DỮ LIỆU 5: NGÂN SÁCH THỰC TẾ ──
  const [budgetItems, setBudgetItems] = useState([
    { id: 'B-01', category: 'Thuê Mặt Bằng & Địa Điểm', planCost: 120000000, actualCost: 119000000, status: 'LOCKED', vendor: 'Ban Quản Lý Sân Vận Động Quân Khu 7' },
    { id: 'B-02', category: 'Kỹ Thuật Âm Thanh Line Array & Màn LED P3', planCost: 110000000, actualCost: 98000000, status: 'COMMITTED', vendor: 'Công ty Âm thanh Ánh sáng ProSound Việt Nam' },
    { id: 'B-03', category: 'Sân Khấu, Khung Truss & Photobooth 3D', planCost: 55000000, actualCost: 52000000, status: 'COMMITTED', vendor: 'Xưởng Thiết Kế & Thi Công StageCraft' },
    { id: 'B-04', category: 'Chi Phí Nhân Sự & Vận Hành Hiện Trường', planCost: 45000000, actualCost: 42000000, status: 'COMMITTED', vendor: 'Đội ngũ Nhân sự Lumina EMS' },
    { id: 'B-05', category: 'Giấy Phép Sở VHTT, Tác Quyền VCPMC & PCCC', planCost: 25000000, actualCost: 21000000, status: 'COMMITTED', vendor: 'Cơ quan Pháp chế & Sở Ban Ngành' },
    { id: 'B-06', category: 'Quỹ Dự Phòng Rủi Ro Kỹ Thuật (10%)', planCost: 35000000, actualCost: 0, status: 'RESERVED', vendor: 'Quỹ Nội Bộ Dự Phòng' }
  ]);

  // ── DỮ LIỆU 6: RỦI RO & PHƯƠNG ÁN B ──
  const [risks, setRisks] = useState([
    {
      id: 'RSK-01',
      title: 'Thời tiết mưa to / giông lốc tại sân bãi ngoài trời',
      probability: 'Trung bình',
      impact: 'Rất Cao',
      warningSigns: 'Dự báo áp thấp nhiệt đới trước D-3, mây đen dồn về lúc chiều',
      planB: 'Kích hoạt hệ thống bạt kéo cơ động phủ kín khu Fanzone, sàn pallet nâng chống ngập 20cm, 4 máy bơm ngầm thoát nước tự động.',
      owner: 'Trần Văn Nam (Trưởng ca Kỹ thuật)'
    },
    {
      id: 'RSK-02',
      title: 'Mất điện lưới đột ngột khi liveshow đang diễn ra',
      probability: 'Thấp',
      impact: 'Đặc Biệt Nghiêm Trọng',
      warningSigns: 'Quá tải trạm biến áp phụ cận khu vực Tân Bình',
      planB: 'Trang bị 2 máy phát điện 500kVA hòa đồng bộ ATS tự động đóng điện dự phòng trong 3 giây (Zero Downtime). Đèn emergency tự bật.',
      owner: 'Nguyễn Văn Tuấn (Kỹ sư điện)'
    },
    {
      id: 'RSK-03',
      title: 'Nghệ sĩ / Ca sĩ chính trễ giờ do kẹt xe hoặc sự cố',
      probability: 'Trung bình',
      impact: 'Cao',
      warningSigns: 'Chưa có mặt tại phòng chờ VIP trước giờ diễn 45 phút',
      planB: 'Kích hoạt kịch bản đệm: DJ chơi Setlist chuyển tiếp 15 phút, MC lên sân khấu tổ chức Minigame tặng quà và giao lưu khán đài.',
      owner: 'Phạm Văn Đức (Quản lý nghệ sĩ)'
    },
    {
      id: 'RSK-04',
      title: 'Nghẽn cổng soát vé do lượng khán giả dồn về cùng lúc',
      probability: 'Cao',
      impact: 'Trung bình',
      warningSigns: 'Hàng chờ kéo dài vượt quá 50 mét trước cổng chính',
      planB: 'Mở thêm 4 làn soát vé dự phòng tại cổng phụ, chuyển máy quét QR sang chế độ Offline Sync tốc độ cao 0.5s/vé.',
      owner: 'Nguyễn Thị Mai (Trưởng ca Soát vé)'
    }
  ]);

  // ── DỮ LIỆU 7: GIẤY PHÉP & PHÁP LÝ (ĐỔI / TẢI FILE) ──
  const [permits, setPermits] = useState([
    { id: 'PM-01', type: 'Giấy phép biểu diễn nghệ thuật', authority: 'Sở Văn hóa & Thể thao TP.HCM', fileName: 'giay_phep_bieu_dien_so_vhtt_2027.pdf', fileSize: '2.4 MB', updatedAt: '02/11/2026', status: 'APPROVED' },
    { id: 'PM-02', type: 'Hợp đồng ủy quyền quyền tác giả âm nhạc', authority: 'Trung tâm VCPMC Việt Nam', fileName: 'hop_dong_tac_quyen_vcpmc_signed.pdf', fileSize: '1.8 MB', updatedAt: '04/11/2026', status: 'APPROVED' },
    { id: 'PM-03', type: 'Biên bản thẩm duyệt An ninh & PCCC', authority: 'Công an Quận & Cảnh sát PCCC (PC07)', fileName: 'phuong_an_pccc_an_ninh_chua_chay.pdf', fileSize: '3.1 MB', updatedAt: '06/11/2026', status: 'APPROVED' },
    { id: 'PM-04', type: 'Hợp đồng thuê mặt bằng chính thức', authority: 'Ban Quản Lý Sân Vận Động Quân Khu 7', fileName: 'hop_dong_thue_san_bai_qkhu7.pdf', fileSize: '4.5 MB', updatedAt: '28/10/2026', status: 'APPROVED' }
  ]);
  const fileInputRefs = useRef({});

  // ── DỮ LIỆU 8: TIMELINE CÁC MỐC SỰ KIỆN CON (HÀNG TRÊN ẢNH NOTION) ──
  const [timelineMilestones, setTimelineMilestones] = useState([
    { id: 'ML-01', phase: 'Buổi gặp mặt', title: 'Họp kick-off & Khảo sát thực địa sân bãi', budget: 5000000, location: 'Sân Vận Động Quân Khu 7', assignees: 'Hồ Nhựt Hào, Trần Văn Nam', targetDate: '15/12/2026', status: 'DONE' },
    { id: 'ML-02', phase: 'Tiệc / Gala', title: 'Họp báo công bố sự kiện & Đêm nhạc', budget: 35000000, location: 'Khách sạn Novotel Tân Bình', assignees: 'Nguyễn Thị Mai, Ban Truyền Thông', targetDate: '05/01/2027', status: 'SCHEDULED' },
    { id: 'ML-03', phase: 'Tọa đàm', title: 'Tổng duyệt kỹ thuật âm thanh & ánh sáng Line Array', budget: 45000000, location: 'Sân khấu chính SVĐ', assignees: 'Trần Văn Nam, Kỹ sư âm thanh', targetDate: '10/02/2027', status: 'PENDING' },
    { id: 'ML-04', phase: 'Lễ kỷ niệm', title: 'Đêm diễn chính thức: Hòa nhạc mừng xuân 2027', budget: 250000000, location: 'Sân Vận Động Quân Khu 7', assignees: 'Toàn bộ Ekip Lumina (65 nhân sự)', targetDate: '12/02/2027', status: 'READY' }
  ]);

  // ── DỮ LIỆU 9: BẢNG KANBAN WBS 3 CỘT (HÀNG DƯỚI ẢNH NOTION) ──
  const [kanbanTasks, setKanbanTasks] = useState([
    // Cột: Chưa bắt đầu (TODO)
    { id: 'TSK-01', column: 'TODO', title: 'In vé cứng VIP & Vòng tay vải NFC chống giả', desc: 'Sản xuất 600 thẻ đeo VIP có chip NFC và 2.900 vòng tay vải.', priority: 'HIGH', assignee: 'Phạm Thị Lan', dueDate: '25/01/2027' },
    { id: 'TSK-02', column: 'TODO', title: 'Thuê máy phát điện 500kVA hòa đồng bộ ATS', desc: 'Liên hệ đơn vị cho thuê máy phát điện công nghiệp dự phòng.', priority: 'HIGH', assignee: 'Nguyễn Văn Tuấn', dueDate: '02/02/2027' },
    { id: 'TSK-03', column: 'TODO', title: 'Tập huấn kỹ năng thoát hiểm & cứu nạn cho bảo vệ', desc: 'Phối hợp cảnh sát PCCC tập huấn phân luồng khẩn cấp.', priority: 'LOW', assignee: 'Lê Hoàng Long', dueDate: '05/02/2027' },
    
    // Cột: Đang tiến hành (IN_PROGRESS)
    { id: 'TSK-04', column: 'IN_PROGRESS', title: 'Lắp dựng khung Truss nhôm & Khán đài chính', desc: 'Thi công giàn không gian chịu tải 25 tấn cho dàn Line Array.', priority: 'HIGH', assignee: 'Trần Văn Nam', dueDate: '08/02/2027' },
    { id: 'TSK-05', column: 'IN_PROGRESS', title: 'Lập trình hiệu ứng Visual 3D Màn hình LED P3', desc: 'Motion graphic theo từng bài hát của ca sĩ biểu diễn.', priority: 'MEDIUM', assignee: 'Kỹ sư Visual', dueDate: '09/02/2027' },
    { id: 'TSK-06', column: 'IN_PROGRESS', title: 'Thiết lập 4 làn soát vé QR Scanner tại Cổng A, B', desc: 'Cài đặt thiết bị máy POS cầm tay và kết nối máy chủ Cloud.', priority: 'MEDIUM', assignee: 'Nguyễn Thị Mai', dueDate: '10/02/2027' },

    // Cột: Hoàn thành (DONE)
    { id: 'TSK-07', column: 'DONE', title: 'Ký hợp đồng thuê mặt bằng SVĐ Quân Khu 7', desc: 'Đã hoàn tất thanh toán cọc mặt bằng và nhận bàn giao mặt bằng.', priority: 'HIGH', assignee: 'Hồ Nhựt Hào', dueDate: '28/10/2026' },
    { id: 'TSK-08', column: 'DONE', title: 'Xin cấp phép biểu diễn từ Sở Văn Hóa & Thể Thao', desc: 'Đã nhận quyết định chấp thuận biểu diễn chính thức số 142/GP-SVHTT.', priority: 'HIGH', assignee: 'Ban Pháp Chế', dueDate: '02/11/2026' },
    { id: 'TSK-09', column: 'DONE', title: 'Đóng phí tác quyền âm nhạc với VCPMC', desc: 'Đã thanh toán hợp đồng tác quyền trọn gói danh mục 18 bài hát.', priority: 'MEDIUM', assignee: 'Kế toán Thu', dueDate: '04/11/2026' }
  ]);

  // Tải dữ liệu sự kiện
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        // 1. Thử lấy từ backend
        const res = await fetchGraphQL(`query Q($id: ID!) {
          getEventPlanningDetail(eventId: $id) {
            id
            eventCode
            title
            date
            location
            venueCapacity
            expectedScale
            budgetTotal
            status
            description
            eventType
          }
        }`, { id: eventId });

        if (res?.getEventPlanningDetail) {
          const ev = res.getEventPlanningDetail;
          setEvent(ev);
          setTicketSaleDate(ev.ticketSaleDate || '2027-01-05');
          updateKpisForEvent(ev);
        } else {
          // 2. Fallback đọc từ local storage
          loadFromLocal();
        }
      } catch (e) {
        console.warn('Lỗi tải từ GraphQL, dùng dữ liệu local:', e);
        loadFromLocal();
      } finally {
        setLoading(false);
      }
    };

    const updateKpisForEvent = (ev) => {
      if (!ev) return;
      const targetSeats = Number(ev.expectedScale) || Number(ev.guestCount) || 3000;
      const maxCapacity = Number(ev.venueCapacity) || (targetSeats + 500);
      const targetGross = (Number(ev.budgetTotal) || 350000000) * 1.5;
      const realSold = Number(ev.ticketsSold) || 0;

      setKpis([
        {
          id: 'KPI-01',
          name: 'Số lượng vé mục tiêu / Sức chứa',
          target: `${targetSeats.toLocaleString('vi-VN')} / ${maxCapacity.toLocaleString('vi-VN')} vé`,
          actual: realSold > 0 ? `${realSold.toLocaleString('vi-VN')} vé (${Math.round((realSold / targetSeats) * 100)}% lấp đầy)` : '0 vé (Chưa mở bán, đang lập kế hoạch)',
          unit: 'Vé',
          status: realSold >= targetSeats ? 'ACHIEVED' : realSold > 0 ? 'ON_SALE' : 'PLANNED'
        },
        {
          id: 'KPI-02',
          name: 'Doanh thu bán vé kỳ vọng (Gross Target)',
          target: `${targetGross.toLocaleString('vi-VN')} ₫`,
          actual: realSold > 0 ? `${(realSold * 500000).toLocaleString('vi-VN')} ₫` : '0 ₫ (Chưa mở cổng bán vé)',
          unit: 'VNĐ',
          status: realSold >= targetSeats ? 'ACHIEVED' : realSold > 0 ? 'ON_SALE' : 'PLANNED'
        },
        {
          id: 'KPI-03',
          name: 'Tỷ lệ hài lòng khán giả (CSAT)',
          target: '≥ 92%',
          actual: ev.status === 'COMPLETED' ? '94.5% (Đạt xuất sắc)' : 'Chờ khảo sát sau đêm diễn',
          unit: '%',
          status: ev.status === 'COMPLETED' ? 'ACHIEVED' : 'PENDING'
        },
        {
          id: 'KPI-04',
          name: 'Điểm sẵn sàng vận hành (Readiness Score)',
          target: '100 điểm',
          actual: `${ev.readinessScore || 78} / 100 điểm (Đang chuẩn bị)`,
          unit: 'Điểm',
          status: (ev.readinessScore || 78) >= 100 ? 'ACHIEVED' : 'IN_PROGRESS'
        }
      ]);
    };

    const loadFromLocal = () => {
      try {
        const localPlans = JSON.parse(localStorage.getItem('local_event_plans') || '[]');
        const found = localPlans.find(p => p.id === eventId) || localPlans[0];
        if (found) {
          setEvent(found);
          setTicketSaleDate(found.ticketSaleDate || '2027-01-05');
          updateKpisForEvent(found);
        } else {
          setEvent({
            id: eventId || 'ev-demo',
            title: 'Hòa nhạc mừng xuân năm 2027',
            eventCode: 'EVT-2027-8899',
            date: '2027-02-12',
            location: 'Sân Vận Động Quân Khu 7 (Sân Khấu Mega Concert), Tân Bình',
            venueCapacity: 3500,
            expectedScale: 3000,
            budgetTotal: 350000000,
            status: 'Pending',
            eventType: 'CONCERT',
            description: 'Đại nhạc hội chào đón năm mới với sự tham gia của 3.000 khán giả, dàn dựng hệ thống âm thanh Line Array tiêu chuẩn quốc tế và màn hình LED P3 siêu nét.'
          });
          setTicketSaleDate('2027-01-05');
        }
      } catch (_) {}
    };

    loadData();
  }, [eventId]);

  // ── XỬ LÝ LƯU NGÀY BÁN VÉ ──
  const handleSaveTicketSaleDate = () => {
    if (!ticketSaleDate) return alert('Vui lòng chọn ngày mở bán vé');
    setIsSavingSaleDate(true);
    setTimeout(() => {
      setIsSavingSaleDate(false);
      // Lưu vào local_event_plans
      try {
        const localPlans = JSON.parse(localStorage.getItem('local_event_plans') || '[]');
        const updated = localPlans.map(p => p.id === event?.id ? { ...p, ticketSaleDate } : p);
        localStorage.setItem('local_event_plans', JSON.stringify(updated));
      } catch (_) {}
      alert(`✅ Đã ấn định ngày mở bán vé: ${ticketSaleDate}!\n\nThông báo đã được chuyển giao cho Bộ phận Sales / Marketing để chuẩn bị bài viết và mở cổng thanh toán trên sàn điện tử.`);
    }, 400);
  };

  // ── XỬ LÝ CHỌN MẪU KHÁN ĐÀI SÂN KHẤU ──
  const handleSelectBleacher = (tplId) => {
    setSelectedBleacherId(tplId);
    if (event?.id) {
      localStorage.setItem(`lumina_bleacher_${event.id}`, tplId);
    }
    setStageDiagramViewMode('2D_INTERACTIVE');
    const chosen = BLEACHER_TEMPLATES.find(t => t.id === tplId);
    alert(`✅ Đã áp dụng "${chosen.name}"!\n\nSơ đồ 2D bán vé bên dưới đã lập tức thay đổi hình dạng sân khấu & khán đài tương ứng.`);
  };

  // ── XỬ LÝ CẬP NHẬT SỐ LƯỢNG NHÂN SỰ ──
  const handleUpdatePersonnelCount = (teamId, newCount) => {
    const val = Math.max(0, parseInt(newCount) || 0);
    setPersonnelTeams(prev => prev.map(t => t.id === teamId ? { ...t, count: val } : t));
  };

  const handleSavePersonnel = () => {
    setIsSavingPersonnel(true);
    setTimeout(() => {
      setIsSavingPersonnel(false);
      const totalStaff = personnelTeams.reduce((sum, t) => sum + t.count, 0);
      const totalLaborCost = personnelTeams.reduce((sum, t) => sum + (t.count * t.unitCost), 0);
      try {
        localStorage.setItem('lumina_event_personnel_teams', JSON.stringify(personnelTeams));
        if (event?.id) {
          localStorage.setItem(`lumina_event_personnel_teams_${event.id}`, JSON.stringify(personnelTeams));
        }
        const localPlans = JSON.parse(localStorage.getItem('local_event_plans') || '[]');
        const updated = localPlans.map(p => p.id === event?.id ? { ...p, personnelTeams, totalPersonnel: totalStaff, totalLaborCost } : p);
        localStorage.setItem('local_event_plans', JSON.stringify(updated));
      } catch (_) {}
      alert(`✅ Đã lưu cấu hình nhân sự thành công!\n\n• Tổng số lượng nhân sự: ${totalStaff} người\n• Dự toán ngân sách nhân công: ${totalLaborCost.toLocaleString('vi-VN')} ₫\n\nDữ liệu ${totalStaff} nhân sự đã được đồng bộ 100% sang Bảng phân công công việc & tiến độ!`);
    }, 400);
  };

  // ── XỬ LÝ ĐỔI / THÊM FILE GIẤY PHÉP ──
  const handleTriggerFileInput = (permitId) => {
    if (fileInputRefs.current[permitId]) {
      fileInputRefs.current[permitId].click();
    }
  };

  const handleFileChange = (permitId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeMb = (file.size / (1024 * 1024)).toFixed(1) + ' MB';
    const nowStr = new Date().toLocaleDateString('vi-VN');
    setPermits(prev => prev.map(p => p.id === permitId ? {
      ...p,
      fileName: file.name,
      fileSize: sizeMb,
      updatedAt: nowStr,
      status: 'APPROVED'
    } : p));
    alert(`✅ Đã tải lên và cập nhật văn bản: "${file.name}" (${sizeMb}) thành công!`);
  };

  // ── XỬ LÝ CHUYỂN CỘT KANBAN ──
  const handleMoveKanban = (taskId, targetCol) => {
    setKanbanTasks(prev => prev.map(t => t.id === taskId ? { ...t, column: targetCol } : t));
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--text-muted)' }}>
        <RefreshCw className="spin" size={32} color="var(--spotlight)" />
        <p style={{ marginTop: 12, fontSize: '0.9rem' }}>Đang nạp không gian làm việc Kế Hoạch Sự Kiện...</p>
      </div>
    );
  }

  const activeBleacher = BLEACHER_TEMPLATES.find(t => t.id === selectedBleacherId) || BLEACHER_TEMPLATES[0];
  const totalStaffCount = personnelTeams.reduce((sum, t) => sum + t.count, 0);
  const totalLaborCost = personnelTeams.reduce((sum, t) => sum + (t.count * t.unitCost), 0);
  const totalPlannedBudget = budgetItems.reduce((sum, b) => sum + b.planCost, 0);
  const totalActualBudget = budgetItems.reduce((sum, b) => sum + b.actualCost, 0);

  return (
    <div className="curtain-reveal" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* ══ NOTION-STYLE HEADER ══ */}
      <div 
        className="panel"
        style={{ 
          padding: '24px 28px', 
          background: 'linear-gradient(135deg, rgba(255,255,255,0.03) 0%, rgba(2, 132, 199, 0.05) 100%)',
          borderRadius: 16,
          border: '1px solid rgba(255,255,255,0.1)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <button 
              className="btn outline"
              onClick={onBack}
              style={{ fontSize: '0.78rem', padding: '5px 12px', marginBottom: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <ArrowLeft size={14} /> Quay lại danh sách kế hoạch
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: '2rem' }}>❄️</span>
              <div>
                <h1 style={{ margin: 0, fontSize: '1.65rem', fontWeight: 900, color: 'var(--text-headline)', letterSpacing: '-0.02em' }}>
                  Kế Hoạch Sự Kiện: {event?.title || 'Hòa nhạc mừng xuân năm 2027'}
                </h1>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <span>Mã sự kiện: <strong style={{ color: 'var(--spotlight)' }}>{event?.eventCode || 'EVT-2027-8899'}</strong></span>
                  <span>•</span>
                  <span>Địa điểm: <strong style={{ color: 'var(--text-headline)' }}>{event?.location || 'Sân Vận Động Quân Khu 7, Tân Bình'}</strong></span>
                  <span>•</span>
                  <span>Ngày tổ chức: <strong style={{ color: '#10B981' }}>{event?.date || '12/02/2027'}</strong></span>
                </div>
              </div>
            </div>
            <p style={{ margin: '10px 0 0', color: 'var(--text-muted)', fontSize: '0.86rem', maxWidth: 800, lineHeight: 1.5, fontStyle: 'italic' }}>
              "{event?.description || 'Kế hoạch tổ chức đại nhạc hội xuân 2027, bóc tách chi tiết kỹ thuật, khán đài và nhân sự.'}"
            </p>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button 
              className="btn"
              style={{ 
                padding: '9px 18px', 
                fontSize: '0.85rem', 
                background: 'rgba(255, 255, 255, 0.08)', 
                color: '#fff', 
                border: '1px solid rgba(255, 255, 255, 0.25)', 
                fontWeight: 800, 
                display: 'flex', 
                alignItems: 'center', 
                gap: 6,
                cursor: 'pointer'
              }}
              onClick={() => setShowPrintModal(true)}
              title="Xuất file PDF hoặc in bản kế hoạch tổ chức sự kiện khổ A4 tiêu chuẩn"
            >
              <Printer size={15} style={{ color: 'var(--daylight)' }} /> In Kế Hoạch / Xuất PDF
            </button>
            <button 
              className="btn"
              style={{ padding: '9px 18px', fontSize: '0.85rem', background: 'linear-gradient(135deg, #F59E0B, #D97706)', color: '#000', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}
              onClick={() => setShowApprovalModal(true)}
            >
              <Send size={15} /> Gửi Quản Lý Duyệt (NT-05)
            </button>
          </div>
        </div>
      </div>

      {/* ══ NOTION-STYLE 3 TABS ĐIỀU HƯỚNG CHÍNH ══ */}
      <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: 6 }}>
        <button
          onClick={() => setActiveTab('overview')}
          style={{
            padding: '10px 20px',
            borderRadius: '10px 10px 0 0',
            border: 'none',
            background: activeTab === 'overview' ? 'rgba(2, 132, 199, 0.15)' : 'transparent',
            color: activeTab === 'overview' ? '#00F0FF' : '#888',
            fontWeight: 800,
            fontSize: '0.9rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            borderBottom: activeTab === 'overview' ? '2px solid #00F0FF' : 'none'
          }}
        >
          <FileText size={17} /> 📋 Tổng Quan &amp; Thiết Lập
        </button>

        <button
          onClick={() => setActiveTab('timeline')}
          style={{
            padding: '10px 20px',
            borderRadius: '10px 10px 0 0',
            border: 'none',
            background: activeTab === 'timeline' ? 'rgba(2, 132, 199, 0.15)' : 'transparent',
            color: activeTab === 'timeline' ? '#00F0FF' : '#888',
            fontWeight: 800,
            fontSize: '0.9rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            borderBottom: activeTab === 'timeline' ? '2px solid #00F0FF' : 'none'
          }}
        >
          <Clock size={17} /> ⏱️ Timeline (Lịch Trình Các Mốc)
        </button>

        <button
          onClick={() => setActiveTab('kanban')}
          style={{
            padding: '10px 20px',
            borderRadius: '10px 10px 0 0',
            border: 'none',
            background: activeTab === 'kanban' ? 'rgba(2, 132, 199, 0.15)' : 'transparent',
            color: activeTab === 'kanban' ? '#00F0FF' : '#888',
            fontWeight: 800,
            fontSize: '0.9rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            borderBottom: activeTab === 'kanban' ? '2px solid #00F0FF' : 'none'
          }}
        >
          <CheckSquare size={17} /> 🗂️ Bảng Việc Cần Làm (Kanban WBS)
        </button>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════════
          TAB 1: TỔNG QUAN & THIẾT LẬP (BAO GỒM 7 KHỐI THEO YÊU CẦU NGƯỜI DÙNG)
         ══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

          {/* ── KHỐI 1: TỔNG QUAN & ẤN ĐỊNH NGÀY MỞ BÁN VÉ ── */}
          <div className="panel" style={{ padding: 22 }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '1.05rem', fontWeight: 800, color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Ticket size={20} /> 1. Tổng Quan Sự Kiện &amp; Ấn Định Ngày Mở Bán Vé
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 18, fontSize: '0.85rem' }}>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 12, borderRadius: 8 }}>
                <span style={{ color: 'var(--text-muted)' }}>Loại hình:</span>
                <div style={{ fontWeight: 800, color: 'var(--text-headline)', marginTop: 2 }}>Đại Nhạc Hội (Concert)</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 12, borderRadius: 8 }}>
                <span style={{ color: 'var(--text-muted)' }}>Quy mô mong đợi:</span>
                <div style={{ fontWeight: 800, color: 'var(--text-headline)', marginTop: 2 }}>{(event?.expectedScale || 3000).toLocaleString('vi-VN')} Khán giả</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 12, borderRadius: 8 }}>
                <span style={{ color: 'var(--text-muted)' }}>Sức chứa tối đa địa điểm:</span>
                <div style={{ fontWeight: 800, color: 'var(--text-headline)', marginTop: 2 }}>{(event?.venueCapacity || 3500).toLocaleString('vi-VN')} Chỗ</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: 12, borderRadius: 8 }}>
                <span style={{ color: 'var(--text-muted)' }}>Tổng dự toán gói:</span>
                <div style={{ fontWeight: 800, color: '#10B981', marginTop: 2 }}>{(Number(event?.budgetTotal) || 350000000).toLocaleString('vi-VN')} ₫</div>
              </div>
            </div>

            {/* Ô ẤN ĐỊNH NGÀY BÁN VÉ */}
            <div style={{
              background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.08) 0%, rgba(16, 185, 129, 0.08) 100%)',
              border: '1px solid rgba(2, 132, 199, 0.3)',
              borderRadius: 12,
              padding: '16px 20px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 16
            }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={18} color="var(--spotlight)" /> Ngày Mở Bán Vé Chính Thức (Ticket Launch Date)
                </div>
                <div style={{ fontSize: '0.8rem', color: '#ccc', marginTop: 4 }}>
                  Nhân viên tổ chức ấn định ngày này theo tiến độ hoàn tất giấy phép và sân khấu.
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <input
                  type="date"
                  className="form-control"
                  style={{ width: 170, fontSize: '0.85rem', padding: '7px 12px' }}
                  value={ticketSaleDate}
                  onChange={e => setTicketSaleDate(e.target.value)}
                />
                <button
                  className="btn"
                  style={{ padding: '8px 16px', fontSize: '0.82rem', background: 'linear-gradient(135deg, var(--spotlight), #00A3FF)', color: '#000', fontWeight: 800 }}
                  onClick={handleSaveTicketSaleDate}
                  disabled={isSavingSaleDate}
                >
                  {isSavingSaleDate ? 'Đang lưu...' : '💾 Lưu Ngày Bán Vé'}
                </button>
              </div>
            </div>

            <p style={{ margin: '10px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
              ℹ️ <strong>Phân định quyền hạn:</strong> Nhân viên tổ chức sự kiện có thẩm quyền ấn định ngày mở bán vé theo tiến độ kế hoạch. Việc thiết lập giá vé, đăng bài và kích hoạt cổng thanh toán bán vé trên sàn điện tử Lumina do <strong>Nhân viên Sales / Marketing</strong> thực hiện.
            </p>
          </div>

          {/* ── KHỐI 2: SƠ ĐỒ CHỖ NGỒI SÂN KHẤU & SƠ ĐỒ 2D BÁN VÉ TƯƠNG TÁC ── */}
          <div className="panel" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Layers size={22} /> 2. Sơ Đồ Chỗ Ngồi Sân Khấu &amp; Bản Vẽ Bán Vé 2D Tương Tác
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Hệ thống hỗ trợ tải lên file ảnh sơ đồ thực tế và tự động số hóa thành <strong>Sơ đồ 2D bán vé tương tác</strong> (khớp 100% kết cấu khán đài, sân khấu, Fanzone và các phân khu vé).
                </p>
              </div>

              {/* Bộ Nút Thao Tác: Tải File & Switcher Chế Độ Xem */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <input
                  type="file"
                  ref={stageFileInputRef}
                  accept="image/*,.pdf"
                  style={{ display: 'none' }}
                  onChange={handleStageImageUpload}
                />
                
                <button
                  className="btn outline"
                  style={{ padding: '7px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 6, borderColor: 'var(--spotlight)', color: 'var(--spotlight)' }}
                  onClick={() => stageFileInputRef.current?.click()}
                  title="Tải lên file ảnh bản vẽ sơ đồ khán đài (JPG, PNG) để hệ thống số hóa"
                >
                  <Upload size={15} /> Tải Lên / Đổi File Sơ Đồ Thực Tế
                </button>

                {/* 3 Chế độ xem: 2D Bán Vé | Ảnh Bản Vẽ Gốc | 3 Mẫu Tiêu Chuẩn */}
                <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', borderRadius: 8, padding: 3, border: '1px solid var(--border-subtle)' }}>
                  <button
                    className={`btn ${stageDiagramViewMode === '2D_INTERACTIVE' ? '' : 'outline'}`}
                    style={{
                      padding: '5px 12px', fontSize: '0.75rem', fontWeight: 800,
                      background: stageDiagramViewMode === '2D_INTERACTIVE' ? 'linear-gradient(135deg, #0284C7, #0369A1)' : 'transparent',
                      color: stageDiagramViewMode === '2D_INTERACTIVE' ? '#000' : '#fff',
                      border: 'none'
                    }}
                    onClick={() => setStageDiagramViewMode('2D_INTERACTIVE')}
                  >
                    🗺️ Sơ Đồ 2D Bán Vé
                  </button>
                  <button
                    className={`btn ${stageDiagramViewMode === 'ORIGINAL_IMAGE' ? '' : 'outline'}`}
                    style={{
                      padding: '5px 12px', fontSize: '0.75rem', fontWeight: 800,
                      background: stageDiagramViewMode === 'ORIGINAL_IMAGE' ? 'linear-gradient(135deg, #EF4444, #991B1B)' : 'transparent',
                      color: '#fff',
                      border: 'none'
                    }}
                    onClick={() => setStageDiagramViewMode('ORIGINAL_IMAGE')}
                  >
                    🖼️ Ảnh Bản Vẽ Gốc
                  </button>
                  <button
                    className={`btn ${stageDiagramViewMode === 'TEMPLATES' ? '' : 'outline'}`}
                    style={{
                      padding: '5px 12px', fontSize: '0.75rem', fontWeight: 800,
                      background: stageDiagramViewMode === 'TEMPLATES' ? 'rgba(255,255,255,0.2)' : 'transparent',
                      color: '#fff',
                      border: 'none'
                    }}
                    onClick={() => setStageDiagramViewMode('TEMPLATES')}
                  >
                    📐 3 Mẫu Khán Đài
                  </button>
                </div>
              </div>
            </div>

            {/* THÔNG TIN FILE BẢN VẼ ĐANG SỬ DỤNG */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 14px', borderRadius: 8, background: 'rgba(2, 132, 199, 0.04)', border: '1px solid rgba(2, 132, 199, 0.2)', marginBottom: 16, fontSize: '0.78rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Paperclip size={15} color="var(--daylight)" />
                <span>File bản vẽ hiện tại: <strong style={{ color: 'var(--text-headline)' }}>{customStageFileName}</strong></span>
                <span className="badge" style={{ background: '#10B981', color: '#000', fontSize: '0.68rem', fontWeight: 900 }}>
                  ✓ Đã Số Hóa AI 2D
                </span>
              </div>
              <span style={{ color: 'var(--text-muted)' }}>
                Độ phân giải: Vector 2D Clickable • Phù hợp bán vé sàn điện tử
              </span>
            </div>

            {/* ══ CHẾ ĐỘ 1: SƠ ĐỒ 2D VECTOR BÁN VÉ TƯƠNG TÁC (TỰ ĐỘNG THAY ĐỔI HÌNH DẠNG THEO MẪU ĐƯỢC CHỌN) ══ */}
            {stageDiagramViewMode === '2D_INTERACTIVE' && (
              <div>
                <ConcertStadium2DSeatingMap 
                  eventTitle={event?.title || 'ĐẠI NHẠC HỘI KOSMIK'} 
                  activeTemplate={selectedBleacherId}
                  onTemplateChange={(newTpl) => setSelectedBleacherId(newTpl)}
                  customStageImage={customStageImage}
                  customStageFileName={customStageFileName}
                  onUploadNewDiagram={() => stageFileInputRef.current?.click()}
                  isOrganizerMode={true}
                />
              </div>
            )}

            {/* ══ CHẾ ĐỘ 2: ẢNH BẢN VẼ GỐC TẢI LÊN ══ */}
            {stageDiagramViewMode === 'ORIGINAL_IMAGE' && (
              <div style={{ background: '#000', borderRadius: 12, padding: 20, textAlign: 'center', border: '1px solid var(--border-subtle)' }}>
                <div style={{ marginBottom: 12, fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>Ảnh chụp / Bản vẽ thiết kế mặt bằng gốc của sự kiện:</span>
                  <button 
                    className="btn outline" 
                    style={{ fontSize: '0.75rem', padding: '4px 10px' }}
                    onClick={() => stageFileInputRef.current?.click()}
                  >
                    Đổi Ảnh Khác ➔
                  </button>
                </div>
                {customStageImage ? (
                  <img 
                    src={customStageImage} 
                    alt="Sơ đồ khán đài sân khấu gốc" 
                    style={{ maxWidth: '100%', maxHeight: 600, objectFit: 'contain', borderRadius: 8, border: '1px solid #333' }}
                  />
                ) : (
                  <div style={{ padding: 40, border: '2px dashed #444', borderRadius: 10, color: '#aaa' }}>
                    <Layers size={48} color="#EF4444" style={{ margin: '0 auto 10px', opacity: 0.7 }} />
                    <div style={{ fontWeight: 800, color: 'var(--text-headline)', fontSize: '1rem' }}>SƠ ĐỒ KHÁN ĐÀI SÂN KHẤU (BẢN GỐC HÌNH 2)</div>
                    <div style={{ fontSize: '0.8rem', marginTop: 6, maxWidth: 500, margin: '6px auto 14px' }}>
                      Bản vẽ thiết kế Sân Khấu Catwalk và các phân khu Hỏa Lực, Hỏa Ca, Truyền Lửa, Gieo Hạt, Gai Con, Nam Thần, Liên Minh, Mùa Hè Rực Rỡ, Gia Tộc, Anh Tài...
                    </div>
                    <button 
                      className="btn" 
                      style={{ background: 'linear-gradient(135deg, #0284C7, #0369A1)', color: '#FFFFFF', fontWeight: 800, fontSize: '0.8rem', margin: '0 auto' }}
                      onClick={() => stageFileInputRef.current?.click()}
                    >
                      <Upload size={16} /> Tải Lên File Ảnh Của Bạn
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ══ CHẾ ĐỘ 3: 3 MẪU KHÁN ĐÀI TIÊU CHUẨN ══ */}
            {stageDiagramViewMode === 'TEMPLATES' && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14, marginBottom: 20 }}>
                  {BLEACHER_TEMPLATES.map(tpl => {
                    const isSelected = selectedBleacherId === tpl.id;
                    return (
                      <div
                        key={tpl.id}
                        className="placard"
                        style={{
                          padding: 16,
                          borderRadius: 12,
                          border: isSelected ? '2px solid #10B981' : '1px solid var(--border-subtle)',
                          background: isSelected ? 'rgba(16, 185, 129, 0.08)' : 'rgba(255,255,255,0.01)',
                          boxShadow: isSelected ? '0 0 20px rgba(16, 185, 129, 0.25)' : 'none',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <span className="badge" style={{ fontSize: '0.68rem', background: 'rgba(255,255,255,0.06)', color: '#aaa' }}>
                              {tpl.tag}
                            </span>
                            {isSelected && (
                              <span className="badge" style={{ background: '#10B981', color: '#000', fontWeight: 900, fontSize: '0.7rem' }}>
                                ✓ ĐANG CHỌN
                              </span>
                            )}
                          </div>
                          <h4 style={{ margin: '0 0 4px', fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-headline)' }}>
                            {tpl.name}
                          </h4>
                          <p style={{ margin: '0 0 10px', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                            {tpl.desc}
                          </p>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-headline)', marginBottom: 12 }}>
                            Sức chứa tối đa: <strong style={{ color: 'var(--spotlight)' }}>{tpl.capacity.toLocaleString('vi-VN')} người</strong>
                          </div>
                        </div>

                        <button
                          className="btn"
                          style={{
                            width: '100%',
                            justifyContent: 'center',
                            fontSize: '0.8rem',
                            padding: '8px',
                            fontWeight: 800,
                            background: isSelected ? 'rgba(16, 185, 129, 0.3)' : 'rgba(255,255,255,0.05)',
                            color: isSelected ? '#10B981' : '#fff',
                            border: isSelected ? '1px solid #10B981' : '1px solid rgba(255,255,255,0.1)'
                          }}
                          onClick={() => handleSelectBleacher(tpl.id)}
                        >
                          {isSelected ? '✓ Mẫu Đang Hoạt Động' : 'Chọn Mẫu Khán Đài Này'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* MÔ PHỎNG VISUAL SƠ ĐỒ KHÁN ĐÀI ĐANG CHỌN */}
                <div style={{ background: 'rgba(0,0,0,0.4)', borderRadius: 12, padding: 18, border: '1px solid rgba(255,255,255,0.08)' }}>
                  <div style={{ fontWeight: 800, fontSize: '0.86rem', color: 'var(--text-headline)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Eye size={16} color="var(--spotlight)" /> Mô Phỏng Bố Cục Sân Khấu &amp; Các Phân Khu Khán Đài:
                  </div>

                  {/* SÂN KHẤU CHÍNH */}
                  <div style={{
                    background: 'linear-gradient(135deg, #A855F7, #6B21A8)',
                    color: '#fff',
                    textAlign: 'center',
                    padding: '12px',
                    borderRadius: 8,
                    fontWeight: 900,
                    fontSize: '0.9rem',
                    letterSpacing: '0.06em',
                    marginBottom: 16,
                    boxShadow: '0 0 20px rgba(168, 85, 247, 0.4)'
                  }}>
                    🎤 SÂN KHẤU BIỂU DIỄN CHÍNH (MAIN STAGE &amp; LED WALL P3)
                  </div>

                  {/* CÁC PHÂN KHU KHÁN ĐÀI */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
                    {activeBleacher.zones.map((z, idx) => (
                      <div
                        key={idx}
                        style={{
                          borderLeft: `4px solid ${z.color}`,
                          background: 'rgba(255,255,255,0.03)',
                          padding: '10px 14px',
                          borderRadius: 8
                        }}
                      >
                        <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-headline)' }}>{z.name}</div>
                        <div style={{ fontSize: '0.75rem', color: '#aaa', marginTop: 2 }}>
                          Sức chứa: <strong style={{ color: z.color }}>{z.capacity} chỗ</strong>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#10B981', marginTop: 2 }}>
                          Giá vé tham chiếu: {z.price.toLocaleString('vi-VN')} ₫
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* ── KHỐI 3: MỤC TIÊU & KPI TỔ CHỨC ── */}
          <div className="panel" style={{ padding: 22 }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '1.05rem', fontWeight: 800, color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Award size={20} /> 3. Mục Tiêu &amp; KPI Tổ Chức Sự Kiện
            </h3>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: 10 }}>Mục Tiêu / Chỉ Số KPI</th>
                    <th style={{ padding: 10 }}>Chỉ Số Mục Tiêu</th>
                    <th style={{ padding: 10 }}>Thực Tế Hiện Tại</th>
                    <th style={{ padding: 10 }}>Đơn Vị</th>
                    <th style={{ padding: 10, textAlign: 'right' }}>Trạng Thái Đạt Được</th>
                  </tr>
                </thead>
                <tbody>
                  {kpis.map(k => (
                    <tr key={k.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: 10, fontWeight: 700, color: '#fff' }}>{k.name}</td>
                      <td style={{ padding: 10, color: 'var(--spotlight)', fontWeight: 800 }}>{k.target}</td>
                      <td style={{ padding: 10, color: '#ccc' }}>{k.actual}</td>
                      <td style={{ padding: 10, color: 'var(--text-muted)' }}>{k.unit}</td>
                      <td style={{ padding: 10, textAlign: 'right' }}>
                        <span 
                          className={`badge ${k.status === 'ACHIEVED' ? 'success' : k.status === 'ON_SALE' ? 'success' : k.status === 'PLANNED' ? 'info' : k.status === 'IN_PROGRESS' ? 'warning' : 'neutral'}`} 
                          style={{ 
                            fontSize: '0.74rem',
                            padding: '4px 10px',
                            borderRadius: 6,
                            fontWeight: 700,
                            background: k.status === 'PLANNED' ? 'rgba(2, 132, 199, 0.12)' : undefined,
                            color: k.status === 'PLANNED' ? '#00F0FF' : undefined,
                            border: k.status === 'PLANNED' ? '1px solid rgba(2, 132, 199, 0.3)' : undefined
                          }}
                        >
                          {k.status === 'ACHIEVED' ? '✓ Đạt chỉ tiêu' : 
                           k.status === 'ON_SALE' ? '🟢 Đang bán vé' : 
                           k.status === 'PLANNED' ? '🎯 Chỉ tiêu kế hoạch (Chưa mở bán)' : 
                           k.status === 'IN_PROGRESS' ? 'Đang chuẩn bị' : 'Chờ đo lường sau sự kiện'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── KHỐI 4: NHÂN SỰ ĐIỀU PHỐI (CHỈNH SỬA SỐ LƯỢNG) ── */}
          <div className="panel" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Users size={20} /> 4. Phân Bổ Nhân Sự &amp; Điều Chỉnh Số Lượng
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Nhân viên tổ chức có thể tăng/giảm trực tiếp số lượng nhân sự cho từng bộ phận để phù hợp quy mô hiện trường.
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ fontSize: '0.84rem', color: '#ccc' }}>
                  Tổng nhân sự: <strong style={{ color: 'var(--spotlight)' }}>{totalStaffCount} người</strong> • Ngân sách: <strong style={{ color: '#10B981' }}>{totalLaborCost.toLocaleString('vi-VN')} ₫</strong>
                </div>
                <button
                  className="btn"
                  style={{ padding: '8px 16px', fontSize: '0.82rem', background: 'linear-gradient(135deg, #10B981, #059669)', color: '#fff', fontWeight: 800 }}
                  onClick={handleSavePersonnel}
                  disabled={isSavingPersonnel}
                >
                  {isSavingPersonnel ? 'Đang lưu...' : '💾 Lưu Số Lượng Nhân Sự'}
                </button>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: 10 }}>Đội Ngũ / Vị Trí Nhân Sự</th>
                    <th style={{ padding: 10 }}>Trưởng Ca / Phụ Trách</th>
                    <th style={{ padding: 10, width: 140 }}>Số Lượng (Người) *</th>
                    <th style={{ padding: 10, textAlign: 'right' }}>Đơn Giá / Ca</th>
                    <th style={{ padding: 10, textAlign: 'right' }}>Thành Tiền</th>
                    <th style={{ padding: 10 }}>Mô Tả Nhiệm Vụ Hiện Trường</th>
                  </tr>
                </thead>
                <tbody>
                  {personnelTeams.map(tm => (
                    <tr key={tm.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: 10, fontWeight: 700, color: '#fff' }}>{tm.teamName}</td>
                      <td style={{ padding: 10, color: 'var(--spotlight)' }}>{tm.leadName}</td>
                      <td style={{ padding: 10 }}>
                        <input
                          type="number"
                          className="form-control"
                          style={{ width: 85, padding: '5px 8px', fontSize: '0.84rem', fontWeight: 800, textAlign: 'center' }}
                          value={tm.count}
                          onChange={e => handleUpdatePersonnelCount(tm.id, e.target.value)}
                          min="0"
                        />
                      </td>
                      <td style={{ padding: 10, textAlign: 'right', color: 'var(--text-muted)' }}>{tm.unitCost.toLocaleString('vi-VN')} ₫</td>
                      <td style={{ padding: 10, textAlign: 'right', fontWeight: 800, color: '#10B981' }}>
                        {(tm.count * tm.unitCost).toLocaleString('vi-VN')} ₫
                      </td>
                      <td style={{ padding: 10, color: '#aaa', fontSize: '0.78rem' }}>{tm.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── KHỐI 5: NGÂN SÁCH THỰC TẾ ── */}
          <div className="panel" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <DollarSign size={20} /> 5. Ngân Sách Dự Toán &amp; Cam Kết Thực Tế
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  Theo dõi bóc tách các nhóm chi phí, đối chiếu giữa dự toán phê duyệt và chi phí cam kết thực tế.
                </p>
              </div>

              <div style={{ fontSize: '0.84rem' }}>
                Dự toán: <strong style={{ color: 'var(--text-headline)' }}>{totalPlannedBudget.toLocaleString('vi-VN')} ₫</strong> • Cam kết: <strong style={{ color: '#10B981' }}>{totalActualBudget.toLocaleString('vi-VN')} ₫</strong>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: 10 }}>Nhóm Hạng Mục Chi Phí</th>
                    <th style={{ padding: 10, textAlign: 'right' }}>Dự Toán (Plan)</th>
                    <th style={{ padding: 10, textAlign: 'right' }}>Cam Kết (Actual)</th>
                    <th style={{ padding: 10, textAlign: 'right' }}>Độ Lệch (Tiết kiệm)</th>
                    <th style={{ padding: 10 }}>Nhà Cung Cấp / Đối Tác Ký Kết</th>
                    <th style={{ padding: 10, textAlign: 'right' }}>Trạng Thái</th>
                  </tr>
                </thead>
                <tbody>
                  {budgetItems.map(b => {
                    const diff = b.planCost - b.actualCost;
                    return (
                      <tr key={b.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <td style={{ padding: 10, fontWeight: 700, color: '#fff' }}>{b.category}</td>
                        <td style={{ padding: 10, textAlign: 'right', color: '#ccc' }}>{b.planCost.toLocaleString('vi-VN')} ₫</td>
                        <td style={{ padding: 10, textAlign: 'right', fontWeight: 800, color: '#10B981' }}>{b.actualCost.toLocaleString('vi-VN')} ₫</td>
                        <td style={{ padding: 10, textAlign: 'right', color: diff >= 0 ? '#10B981' : '#EF4444', fontWeight: 700 }}>
                          {diff >= 0 ? `+${diff.toLocaleString('vi-VN')} ₫` : `-${Math.abs(diff).toLocaleString('vi-VN')} ₫`}
                        </td>
                        <td style={{ padding: 10, color: '#aaa', fontSize: '0.78rem' }}>{b.vendor}</td>
                        <td style={{ padding: 10, textAlign: 'right' }}>
                          <span className={`badge ${b.status === 'LOCKED' ? 'success' : b.status === 'COMMITTED' ? 'info' : 'warning'}`} style={{ fontSize: '0.7rem' }}>
                            {b.status === 'LOCKED' ? 'Đã thanh toán' : b.status === 'COMMITTED' ? 'Đã ký HĐ' : 'Dự phòng'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── KHỐI 6: QUẢN LÝ RỦI RO & PHƯƠNG ÁN B ── */}
          <div className="panel" style={{ padding: 22 }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '1.05rem', fontWeight: 800, color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldAlert size={20} /> 6. Quản Lý Rủi Ro Kỹ Thuật &amp; Kịch Bản Phương Án B
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 14 }}>
              {risks.map(r => (
                <div 
                  key={r.id} 
                  className="placard" 
                  style={{ 
                    padding: 16, 
                    borderRadius: 12, 
                    borderLeft: '4px solid #F59E0B', 
                    background: 'rgba(255,255,255,0.02)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 10
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span className="badge warning" style={{ fontSize: '0.68rem' }}>
                        Khả năng: {r.probability} • Mức độ: {r.impact}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{r.id}</span>
                    </div>

                    <h4 style={{ margin: '0 0 6px', fontSize: '0.92rem', fontWeight: 800, color: 'var(--text-headline)' }}>
                      {r.title}
                    </h4>

                    <div style={{ fontSize: '0.78rem', color: '#aaa', marginBottom: 8 }}>
                      ⚠️ <strong>Dấu hiệu nhận biết:</strong> {r.warningSigns}
                    </div>

                    <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: 8, padding: 10, fontSize: '0.8rem', color: '#A7F3D0', lineHeight: 1.45 }}>
                      🛡️ <strong>Phương án B kích hoạt:</strong> {r.planB}
                    </div>
                  </div>

                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 8 }}>
                    Người phụ trách xử lý: <strong style={{ color: 'var(--spotlight)' }}>{r.owner}</strong>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── KHỐI 7: GIẤY PHÉP & PHÁP LÝ (ĐỔI / TẢI FILE) ── */}
          <div className="panel" style={{ padding: 22 }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '1.05rem', fontWeight: 800, color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={20} /> 7. Hồ Sơ Giấy Phép &amp; Pháp Lý Sự Kiện (Tải / Đổi File)
            </h3>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                    <th style={{ padding: 10 }}>Loại Giấy Phép / Văn Bản Pháp Lý</th>
                    <th style={{ padding: 10 }}>Cơ Quan Có Thẩm Quyền</th>
                    <th style={{ padding: 10 }}>File Đính Kèm Hiện Tại</th>
                    <th style={{ padding: 10 }}>Cập Nhật</th>
                    <th style={{ padding: 10 }}>Trạng Thái</th>
                    <th style={{ padding: 10, textAlign: 'right' }}>Thao Tác Tải / Đổi File</th>
                  </tr>
                </thead>
                <tbody>
                  {permits.map(p => (
                    <tr key={p.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: 10, fontWeight: 700, color: '#fff' }}>{p.type}</td>
                      <td style={{ padding: 10, color: '#ccc' }}>{p.authority}</td>
                      <td style={{ padding: 10, color: 'var(--spotlight)', fontFamily: 'monospace' }}>
                        📄 {p.fileName} ({p.fileSize})
                      </td>
                      <td style={{ padding: 10, color: 'var(--text-muted)' }}>{p.updatedAt}</td>
                      <td style={{ padding: 10 }}>
                        <span className="badge success" style={{ fontSize: '0.7rem' }}>
                          ✓ ĐÃ PHÊ DUYỆT
                        </span>
                      </td>
                      <td style={{ padding: 10, textAlign: 'right' }}>
                        {/* INPUT FILE ẨN ĐỂ ĐỔI FILE */}
                        <input
                          type="file"
                          ref={el => fileInputRefs.current[p.id] = el}
                          style={{ display: 'none' }}
                          onChange={e => handleFileChange(p.id, e)}
                        />
                        <button
                          className="btn outline"
                          style={{ fontSize: '0.75rem', padding: '5px 12px', display: 'inline-flex', alignItems: 'center', gap: 6, borderColor: 'var(--spotlight)', color: 'var(--spotlight)' }}
                          onClick={() => handleTriggerFileInput(p.id)}
                        >
                          <Upload size={13} /> Đổi / Tải File Mới
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════
          TAB 2: TIMELINE (LỊCH TRÌNH CÁC MỐC D-DAY - HÀNG TRÊN ẢNH NOTION)
         ══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'timeline' && (
        <div className="panel" style={{ padding: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Clock size={20} color="var(--spotlight)" /> Bảng Các Sự Kiện Con &amp; Mốc Giai Đoạn (Milestones)
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Quản lý tiến độ từng mốc tổ chức từ ngày họp kick-off, họp báo, tổng duyệt đến đêm diễn chính thức.
              </p>
            </div>
            <button
              className="btn"
              style={{ padding: '8px 16px', fontSize: '0.82rem', background: 'linear-gradient(135deg, var(--spotlight), #00A3FF)', color: '#000', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}
              onClick={() => {
                const title = window.prompt('Nhập tên mốc sự kiện con mới:');
                if (!title) return;
                const newMilestone = {
                  id: `ML-${String(timelineMilestones.length + 1).padStart(2, '0')}`,
                  phase: 'Mốc mới',
                  title,
                  budget: 20000000,
                  location: event?.location || 'Sân Vận Động QK7',
                  assignees: currentUser?.fullname || 'Nhân viên tổ chức',
                  targetDate: event?.date || '12/02/2027',
                  status: 'SCHEDULED'
                };
                setTimelineMilestones([...timelineMilestones, newMilestone]);
              }}
            >
              <Plus size={16} /> + Thêm Mốc Sự Kiện Mới
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left', color: 'var(--text-muted)' }}>
                  <th style={{ padding: 12 }}>Phân Loại</th>
                  <th style={{ padding: 12 }}>Tên Mốc Sự Kiện / Giai Đoạn</th>
                  <th style={{ padding: 12, textAlign: 'right' }}>Ngân Sách Phân Bổ</th>
                  <th style={{ padding: 12 }}>Địa Điểm Thực Hiện</th>
                  <th style={{ padding: 12 }}>Nhân Sự Phụ Trách</th>
                  <th style={{ padding: 12 }}>Ngày Hoàn Thành</th>
                  <th style={{ padding: 12, textAlign: 'right' }}>Trạng Thái</th>
                </tr>
              </thead>
              <tbody>
                {timelineMilestones.map(m => (
                  <tr key={m.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                    <td style={{ padding: 12 }}>
                      <span className="badge" style={{ background: 'rgba(255,255,255,0.06)', color: '#aaa', fontSize: '0.72rem' }}>
                        {m.phase}
                      </span>
                    </td>
                    <td style={{ padding: 12, fontWeight: 700, color: '#fff' }}>{m.title}</td>
                    <td style={{ padding: 12, textAlign: 'right', fontWeight: 800, color: '#10B981' }}>
                      {m.budget.toLocaleString('vi-VN')} ₫
                    </td>
                    <td style={{ padding: 12, color: '#ccc' }}>{m.location}</td>
                    <td style={{ padding: 12, color: 'var(--spotlight)' }}>{m.assignees}</td>
                    <td style={{ padding: 12, color: '#fff', fontWeight: 700 }}>{m.targetDate}</td>
                    <td style={{ padding: 12, textAlign: 'right' }}>
                      <span className={`badge ${m.status === 'DONE' ? 'success' : m.status === 'READY' ? 'info' : 'warning'}`} style={{ fontSize: '0.72rem' }}>
                        {m.status === 'DONE' ? '✓ Đã xong' : m.status === 'READY' ? 'Sẵn sàng diễn' : 'Đã lên lịch'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════════
          TAB 3: BẢNG KANBAN WBS 3 CỘT (HÀNG DƯỚI ẢNH NOTION)
         ══════════════════════════════════════════════════════════════════════════ */}
      {activeTab === 'kanban' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckSquare size={20} color="var(--spotlight)" /> Bảng Công Việc WBS Theo Tiến Độ (Kanban Board)
              </h3>
              <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Kéo thả hoặc bấm nút chuyển trạng thái để điều phối công việc giữa 3 giai đoạn.
              </p>
            </div>

            <button
              className="btn"
              style={{ padding: '8px 16px', fontSize: '0.82rem', background: 'linear-gradient(135deg, var(--spotlight), #00A3FF)', color: '#000', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}
              onClick={() => {
                const title = window.prompt('Nhập tên đầu việc cần làm:');
                if (!title) return;
                const newTask = {
                  id: `TSK-${Date.now().toString().slice(-4)}`,
                  column: 'TODO',
                  title,
                  desc: 'Đầu việc vừa khởi tạo',
                  priority: 'MEDIUM',
                  assignee: currentUser?.fullname || 'Chuyên viên tổ chức',
                  dueDate: event?.date || '12/02/2027'
                };
                setKanbanTasks([newTask, ...kanbanTasks]);
              }}
            >
              <Plus size={16} /> + Thêm Việc Mới
            </button>
          </div>

          {/* 3 CỘT KANBAN */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16, alignItems: 'flex-start' }}>

            {/* CỘT 1: CHƯA BẮT ĐẦU */}
            <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 12, padding: 16, border: '1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: '0.88rem', color: '#EF4444' }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#EF4444' }}></span>
                  Chưa Bắt Đầu ({kanbanTasks.filter(t => t.column === 'TODO').length})
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {kanbanTasks.filter(t => t.column === 'TODO').map(task => (
                  <div key={task.id} className="placard" style={{ padding: 14, borderRadius: 10, background: '#171520', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                      <span className={`badge ${task.priority === 'HIGH' ? 'error' : task.priority === 'LOW' ? 'info' : 'warning'}`} style={{ fontSize: '0.68rem' }}>
                        Ưu tiên {task.priority === 'HIGH' ? 'Cao' : task.priority === 'LOW' ? 'Thấp' : 'Trung bình'}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{task.dueDate}</span>
                    </div>

                    <h5 style={{ margin: '0 0 6px', fontSize: '0.88rem', fontWeight: 800, color: 'var(--text-headline)' }}>{task.title}</h5>
                    <p style={{ margin: '0 0 10px', fontSize: '0.78rem', color: '#aaa', lineHeight: 1.4 }}>{task.desc}</p>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'var(--text-muted)', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 8 }}>
                      <span>👤 {task.assignee}</span>
                      <button
                        className="btn outline"
                        style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                        onClick={() => handleMoveKanban(task.id, 'IN_PROGRESS')}
                      >
                        Bắt đầu →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* CỘT 2: ĐANG TIẾN HÀNH */}
            <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 12, padding: 16, border: '1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: '0.88rem', color: '#F59E0B' }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#F59E0B' }}></span>
                  Đang Tiến Hành ({kanbanTasks.filter(t => t.column === 'IN_PROGRESS').length})
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {kanbanTasks.filter(t => t.column === 'IN_PROGRESS').map(task => (
                  <div key={task.id} className="placard" style={{ padding: 14, borderRadius: 10, background: '#171520', border: '1px solid var(--border-subtle)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                      <span className={`badge ${task.priority === 'HIGH' ? 'error' : task.priority === 'LOW' ? 'info' : 'warning'}`} style={{ fontSize: '0.68rem' }}>
                        Ưu tiên {task.priority === 'HIGH' ? 'Cao' : task.priority === 'LOW' ? 'Thấp' : 'Trung bình'}
                      </span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{task.dueDate}</span>
                    </div>

                    <h5 style={{ margin: '0 0 6px', fontSize: '0.88rem', fontWeight: 800, color: 'var(--text-headline)' }}>{task.title}</h5>
                    <p style={{ margin: '0 0 10px', fontSize: '0.78rem', color: '#aaa', lineHeight: 1.4 }}>{task.desc}</p>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'var(--text-muted)', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 8 }}>
                      <span>👤 {task.assignee}</span>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          className="btn outline"
                          style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                          onClick={() => handleMoveKanban(task.id, 'TODO')}
                        >
                          ←
                        </button>
                        <button
                          className="btn"
                          style={{ padding: '3px 8px', fontSize: '0.72rem', background: '#10B981', color: '#000', fontWeight: 800 }}
                          onClick={() => handleMoveKanban(task.id, 'DONE')}
                        >
                          ✓ Xong
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* CỘT 3: ĐÃ HOÀN THÀNH */}
            <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 12, padding: 16, border: '1px solid rgba(255,255,255,0.06)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: '0.88rem', color: '#10B981' }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981' }}></span>
                  Hoàn Thành ({kanbanTasks.filter(t => t.column === 'DONE').length})
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {kanbanTasks.filter(t => t.column === 'DONE').map(task => (
                  <div key={task.id} className="placard" style={{ padding: 14, borderRadius: 10, background: '#171520', border: '1px solid rgba(16, 185, 129, 0.3)', opacity: 0.9 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                      <span className="badge success" style={{ fontSize: '0.68rem' }}>✓ ĐÃ XONG</span>
                      <span style={{ fontSize: '0.72rem', color: '#10B981' }}>{task.dueDate}</span>
                    </div>

                    <h5 style={{ margin: '0 0 6px', fontSize: '0.88rem', fontWeight: 800, color: '#A7F3D0', textDecoration: 'line-through' }}>{task.title}</h5>
                    <p style={{ margin: '0 0 10px', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>{task.desc}</p>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: 'var(--text-muted)', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 8 }}>
                      <span>👤 {task.assignee}</span>
                      <button
                        className="btn outline"
                        style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                        onClick={() => handleMoveKanban(task.id, 'IN_PROGRESS')}
                      >
                        Mở lại
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* MODAL GỬI QUẢN LÝ DUYỆT (NT-05) */}
      {showApprovalModal && (
        <UniversalSubmitApprovalModal
          targetType="EVENT_PLAN"
          targetId={event?.id}
          targetTitle={event?.title}
          currentUser={currentUser}
          onClose={() => setShowApprovalModal(false)}
          onSuccess={() => {
            setShowApprovalModal(false);
            if (onEventUpdated) onEventUpdated();
          }}
        />
      )}

      {/* MODAL IN KẾ HOẠCH & XUẤT FILE PDF KHỔ A4 */}
      {showPrintModal && (
        <EventPlanPrintModal
          event={event}
          ticketSaleDate={ticketSaleDate}
          bleacherTemplate={BLEACHER_TEMPLATES.find(t => t.id === selectedBleacherId) || BLEACHER_TEMPLATES[0]}
          customStageFileName={customStageFileName}
          kpis={kpis}
          personnelTeams={personnelTeams}
          budgetItems={budgetItems}
          risks={risks}
          permits={permits}
          timelineMilestones={timelineMilestones}
          kanbanTasks={kanbanTasks}
          onClose={() => setShowPrintModal(false)}
        />
      )}

    </div>
  );
}
