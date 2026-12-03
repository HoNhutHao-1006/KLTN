import React, { useState, useEffect, useMemo } from 'react';
import { fetchGraphQL } from '../../api/axiosClient';
import { 
  Users, Sparkles, Crown, CheckCircle, RefreshCw, 
  Printer, Plus, Trash2, ArrowRight, ShieldCheck, AlertCircle, 
  Building2, UserCheck, Layers, Eye, MapPin, Sliders, ChevronDown, 
  Check, Music, Radio, ChevronRight, LayoutGrid, Info, Tag, Ticket
} from 'lucide-react';
import ConcertStadium2DSeatingMap from '../ticketing/ConcertStadium2DSeatingMap';

// ══════════════════════════════════════════════════════════════════
// 3 MẪU KHÁN ĐÀI SÂN KHẤU CHUẨN CỦA HỆ THỐNG LUMINA EMS
// (ĐỒNG BỘ 100% VỚI BẢN KẾ HOẠCH TỔ CHỨC CỦA NHÂN VIÊN TỔ CHỨC)
// ══════════════════════════════════════════════════════════════════
const STAGE_BLEACHER_TEMPLATES = [
  {
    id: 'END_STAGE',
    name: 'Mẫu 1: Mega Concert End-Stage (Sân Khấu Cuối Sân & 4 Khán Đài)',
    tag: 'Sân Vận Động QK7 / Mega Arena',
    desc: 'Sân khấu biểu diễn chính ở cuối sân, khu đứng Fanzone cận sàn diễn, và 4 Khối Khán Đài A - B - C - D bao quanh theo hình chữ U.',
    totalCapacity: 3500,
    zones: [
      {
        id: 'Z-FANZONE',
        name: 'Khu Fanzone VIP Standing (Cận Sàn Diễn)',
        code: 'FAN',
        type: 'STANDING',
        color: '#EF4444',
        price: 1800000,
        capacity: 800,
        assignedCount: 650,
        desc: 'Khu đứng sát bục Catwalk sân khấu chính, tầm nhìn trực diện nghệ sĩ'
      },
      {
        id: 'Z-BLEACHER-A',
        name: 'Khán Đài A: VIP Center (Chính Diện Sân Khấu & FOH)',
        code: 'A',
        type: 'SEATED',
        color: 'var(--daylight)',
        price: 1500000,
        capacity: 900,
        rows: 10,
        seatsPerRow: 20,
        assignedCount: 780,
        desc: 'Khu ghế ngồi đệm cao cấp, góc nhìn chính diện màn hình LED 4K'
      },
      {
        id: 'Z-BLEACHER-B',
        name: 'Khán Đài B: West Wing (Cánh Trái Sân Khấu)',
        code: 'B',
        type: 'SEATED',
        color: '#10B981',
        price: 900000,
        capacity: 700,
        rows: 8,
        seatsPerRow: 18,
        assignedCount: 520,
        desc: 'Khán đài bậc thang dốc cánh trái, gần lối vào Cổng B'
      },
      {
        id: 'Z-BLEACHER-C',
        name: 'Khán Đài C: East Wing (Cánh Phải Sân Khấu)',
        code: 'C',
        type: 'SEATED',
        color: '#F59E0B',
        price: 900000,
        capacity: 700,
        rows: 8,
        seatsPerRow: 18,
        assignedCount: 490,
        desc: 'Khán đài bậc thang dốc cánh phải, gần lối vào Cổng C'
      },
      {
        id: 'Z-BLEACHER-D',
        name: 'Khán Đài D: Upper Deck (Tầng 2 Khán Đài Phía Xa)',
        code: 'D',
        type: 'SEATED',
        color: '#A855F7',
        price: 550000,
        capacity: 400,
        rows: 6,
        seatsPerRow: 15,
        assignedCount: 280,
        desc: 'Khu vực ghế phổ thông tầng 2, bao quát toàn cảnh hiệu ứng ánh sáng'
      }
    ]
  },
  {
    id: 'CENTER_360',
    name: 'Mẫu 2: Center-Stage 360° (Sân Khấu Tròn Trung Tâm Đa Hướng)',
    tag: 'Nhà Thi Đấu Tròn / Đấu Trường Đa Năng',
    desc: 'Sân khấu tròn xoay 360 độ ở chính tâm, vòng VIP Ring và 4 Khán đài Đông - Tây - Nam - Bắc bao quanh trọn vẹn.',
    totalCapacity: 3200,
    zones: [
      {
        id: 'Z-RING-360',
        name: 'Vòng Tròn VIP Ring 360° (Cận Sàn Diễn Tròn)',
        code: 'RING',
        type: 'SEATED',
        color: '#EF4444',
        price: 2000000,
        capacity: 500,
        rows: 5,
        seatsPerRow: 20,
        assignedCount: 420,
        desc: 'Hàng ghế tròn VIP bao quanh sàn diễn xoay 360 độ'
      },
      {
        id: 'Z-NORTH',
        name: 'Khán Đài Bắc (North Bleachers)',
        code: 'N',
        type: 'SEATED',
        color: 'var(--daylight)',
        price: 1100000,
        capacity: 650,
        rows: 8,
        seatsPerRow: 16,
        assignedCount: 510,
        desc: 'Khán đài hướng Bắc nhìn về màn LED trung tâm'
      },
      {
        id: 'Z-SOUTH',
        name: 'Khán Đài Nam (South Bleachers)',
        code: 'S',
        type: 'SEATED',
        color: '#10B981',
        price: 1100000,
        capacity: 650,
        rows: 8,
        seatsPerRow: 16,
        assignedCount: 480,
        desc: 'Khán đài hướng Nam'
      },
      {
        id: 'Z-EAST',
        name: 'Khán Đài Đông (East Bleachers)',
        code: 'E',
        type: 'SEATED',
        color: '#F59E0B',
        price: 850000,
        capacity: 700,
        rows: 8,
        seatsPerRow: 18,
        assignedCount: 560,
        desc: 'Khán đài hướng Đông'
      },
      {
        id: 'Z-WEST',
        name: 'Khán Đài Tây (West Bleachers)',
        code: 'W',
        type: 'SEATED',
        color: '#A855F7',
        price: 850000,
        capacity: 700,
        rows: 8,
        seatsPerRow: 18,
        assignedCount: 530,
        desc: 'Khán đài hướng Tây'
      }
    ]
  },
  {
    id: 'THEATRE_AUDITORIUM',
    name: 'Mẫu 3: Nhà Hát & Thính Phòng (Theatre & Auditorium Proscenium Stage)',
    tag: 'Nhà Hát Thành Phố / Trung Tâm Hội Nghị',
    desc: 'Sân khấu vòm Proscenium cao cấp, khu hàng ghế VIP Orchestra phía trước và khu ghế Tầng Lửng Mezzanine phía sau.',
    totalCapacity: 1500,
    zones: [
      {
        id: 'Z-ORCHESTRA',
        name: 'Khu Ghế VIP Orchestra (Hàng A - D)',
        code: 'ORC',
        type: 'SEATED',
        color: '#EF4444',
        price: 1600000,
        capacity: 350,
        rows: 4,
        seatsPerRow: 22,
        assignedCount: 310,
        desc: 'Ghế nhung rạp hát cao cấp, cự ly vàng thưởng thức âm nhạc acoustic'
      },
      {
        id: 'Z-STALLS',
        name: 'Khu Ghế Tiêu Chuẩn Stalls (Hàng E - L)',
        code: 'STL',
        type: 'SEATED',
        color: 'var(--daylight)',
        price: 950000,
        capacity: 650,
        rows: 8,
        seatsPerRow: 20,
        assignedCount: 540,
        desc: 'Khu ghế khán phòng tầng trệt'
      },
      {
        id: 'Z-MEZZANINE',
        name: 'Tầng Lửng Ban Công (Mezzanine & Balcony)',
        code: 'BAL',
        type: 'SEATED',
        color: '#10B981',
        price: 600000,
        capacity: 500,
        rows: 6,
        seatsPerRow: 18,
        assignedCount: 390,
        desc: 'Tầng 2 ban công nhìn xuống toàn cảnh sân khấu chính'
      }
    ]
  }
];

// Danh sách mẫu Khách mời & Đại biểu phục vụ Xếp chỗ thông minh (AI Seating)
const INITIAL_GUEST_ROSTER = [
  { id: 'GST-01', name: 'Ông Hồ Nhựt Hào', title: 'Chủ Tịch BTC / Đại Diện', company: 'Lumina Event Management', vipLevel: 'VVIP', assignedSeat: 'A-01', zoneId: 'Z-BLEACHER-A' },
  { id: 'GST-02', name: 'Bà Lê Thị Minh Anh', title: 'Tổng Giám Đốc', company: 'SpaceSpeakers Entertainment', vipLevel: 'VVIP', assignedSeat: 'A-02', zoneId: 'Z-BLEACHER-A' },
  { id: 'GST-03', name: 'Ông Phạm Quốc Cường', title: 'Giám Đốc Đối Ngoại', company: 'Vingroup JSC', vipLevel: 'VVIP', assignedSeat: 'A-03', zoneId: 'Z-BLEACHER-A' },
  { id: 'GST-04', name: 'Bà Hoàng Thu Trang', title: 'Trưởng Ban Truyền Thông', company: 'Vingroup JSC', vipLevel: 'VIP', assignedSeat: 'A-04', zoneId: 'Z-BLEACHER-A' },
  { id: 'GST-05', name: 'Ông Nguyễn Đăng Khoa', title: 'Phó Giám Đốc Kỹ Thuật', company: 'FPT Software', vipLevel: 'VIP', assignedSeat: 'A-05', zoneId: 'Z-BLEACHER-A' },
  { id: 'GST-06', name: 'Bà Đặng Mai Phương', title: 'Chuyên Viên Cao Cấp', company: 'FPT Software', vipLevel: 'VIP', assignedSeat: 'A-06', zoneId: 'Z-BLEACHER-A' },
  { id: 'GST-07', name: 'Ông Vũ Tuấn Kiệt', title: 'Trưởng Khối Khách Hàng', company: 'Techcombank Corp', vipLevel: 'VIP', assignedSeat: 'A-07', zoneId: 'Z-BLEACHER-A' },
  { id: 'GST-08', name: 'Bà Ngô Bảo Trâm', title: 'Trưởng Phòng Tài Trợ', company: 'Techcombank Corp', vipLevel: 'VIP', assignedSeat: 'A-08', zoneId: 'Z-BLEACHER-A' },
  { id: 'GST-09', name: 'Ông Đỗ Hoàng Nam', title: 'Giám Đốc Vận Hành', company: 'Shopee Vietnam', vipLevel: 'VIP', assignedSeat: 'B-01', zoneId: 'Z-BLEACHER-B' },
  { id: 'GST-10', name: 'Ông Bùi Thế Hiển', title: 'Trưởng Ban Sự Kiện', company: 'Shopee Vietnam', vipLevel: 'VIP', assignedSeat: 'B-02', zoneId: 'Z-BLEACHER-B' },
  { id: 'GST-11', name: 'Bà Lý Tuyết Nhung', title: 'Đại Diện Nhà Tài Trợ', company: 'Lâm Đồng Travel', vipLevel: 'STANDARD', assignedSeat: null, zoneId: null },
  { id: 'GST-12', name: 'Ông Trương Vĩnh Phúc', title: 'Quản Lý Dự Án', company: 'Sun Group', vipLevel: 'STANDARD', assignedSeat: null, zoneId: null },
  { id: 'GST-13', name: 'Bà Võ Thị Kim Chi', title: 'Trưởng Phòng Nhân Sự', company: 'Unilever VN', vipLevel: 'VIP', assignedSeat: null, zoneId: null },
  { id: 'GST-14', name: 'Ông Mai Văn Thành', title: 'Kỹ Sư Trưởng Âm Thanh', company: 'ProSound Studio', vipLevel: 'STANDARD', assignedSeat: null, zoneId: null }
];

export default function SmartSeatingStudio({ currentUser }) {
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [seatingViewMode, setSeatingViewMode] = useState('2D_TICKETING'); // '2D_TICKETING' | 'DETAILED_ALLOCATOR'
  const [selectedTemplateId, setSelectedTemplateId] = useState('END_STAGE');
  const [selectedZoneId, setSelectedZoneId] = useState('Z-BLEACHER-A');
  const [selectedSeat, setSelectedSeat] = useState(null); // { seatCode, rowNumber, seatIndex, zoneId, guest }

  const [guests, setGuests] = useState(() => {
    try {
      const stored = localStorage.getItem('lumina_stage_seating_guests');
      if (stored) return JSON.parse(stored);
    } catch (_) {}
    return INITIAL_GUEST_ROSTER;
  });

  const [aiLoading, setAiLoading] = useState(false);
  const [notification, setNotification] = useState('');
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [filterVip, setFilterVip] = useState('ALL');

  // Nạp danh sách sự kiện từ GraphQL hoặc Local Plans
  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    try {
      let loadedEvents = [];
      try {
        const res = await fetchGraphQL(`query { getAllEvents { id title date location eventType status } }`);
        if (res?.getAllEvents) loadedEvents = res.getAllEvents;
      } catch (_) {}

      // Bổ sung các sự kiện từ local_event_plans
      try {
        const localPlans = JSON.parse(localStorage.getItem('local_event_plans') || '[]');
        localPlans.forEach(lp => {
          if (!loadedEvents.some(e => e.id === lp.id || e.title === lp.title)) {
            loadedEvents.unshift({
              id: lp.id,
              title: lp.title,
              date: lp.date,
              location: lp.location,
              status: lp.status || 'Approved'
            });
          }
        });
      } catch (_) {}

      if (loadedEvents.length > 0) {
        setEvents(loadedEvents);
        setSelectedEventId(loadedEvents[0].id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const selectedEvent = events.find(e => e.id === selectedEventId) || events[0] || null;

  // Lấy mẫu khán đài hiện tại
  const currentTemplate = useMemo(() => {
    return STAGE_BLEACHER_TEMPLATES.find(t => t.id === selectedTemplateId) || STAGE_BLEACHER_TEMPLATES[0];
  }, [selectedTemplateId]);

  // Lấy khán đài / khu vực ghế đang chọn
  const currentZone = useMemo(() => {
    return currentTemplate.zones.find(z => z.id === selectedZoneId) || currentTemplate.zones[0];
  }, [currentTemplate, selectedZoneId]);

  const showToast = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(''), 6000);
  };

  const saveGuests = (updated) => {
    setGuests(updated);
    try {
      localStorage.setItem('lumina_stage_seating_guests', JSON.stringify(updated));
    } catch (_) {}
  };

  // Khách chưa có chỗ ngồi
  const unassignedGuests = useMemo(() => {
    return guests.filter(g => !g.assignedSeat);
  }, [guests]);

  // Khách đã có chỗ ngồi
  const assignedGuests = useMemo(() => {
    return guests.filter(g => !!g.assignedSeat);
  }, [guests]);

  // ═══ TỰ ĐỘNG PHÂN BỔ CHỖ NGỒI SÂN KHẤU THÔNG MINH (AI SMART SEATING) ═══
  const handleAISmartSeatAssign = () => {
    setAiLoading(true);
    setTimeout(() => {
      setAiLoading(false);
      
      // Thuật toán:
      // 1. VVIP & VIP vào hàng ghế A1 - A10 của Khán Đài A (Chính diện sân khấu)
      // 2. Khách cùng công ty được xếp ngồi cạnh nhau liên tiếp
      // 3. Khách tiêu chuẩn vào Khán đài B và C
      const updated = [...guests];
      let vipSeatIdx = 1;
      let stdSeatIdx = 1;

      // Nhóm khách theo công ty
      updated.sort((a, b) => {
        if (a.vipLevel === 'VVIP' && b.vipLevel !== 'VVIP') return -1;
        if (b.vipLevel === 'VVIP' && a.vipLevel !== 'VVIP') return 1;
        if (a.vipLevel === 'VIP' && b.vipLevel === 'STANDARD') return -1;
        if (b.vipLevel === 'VIP' && a.vipLevel === 'STANDARD') return 1;
        return (a.company || '').localeCompare(b.company || '');
      });

      updated.forEach(g => {
        if (g.vipLevel === 'VVIP' || g.vipLevel === 'VIP') {
          g.assignedSeat = `A-${String(vipSeatIdx).padStart(2, '0')}`;
          g.zoneId = 'Z-BLEACHER-A';
          vipSeatIdx++;
        } else {
          g.assignedSeat = `B-${String(stdSeatIdx).padStart(2, '0')}`;
          g.zoneId = 'Z-BLEACHER-B';
          stdSeatIdx++;
        }
      });

      saveGuests(updated);
      showToast('✨ AI Smart Seating Optimizer đã hoàn tất phân bổ chỗ ngồi sân khấu!\n✔ Khách VVIP & VIP được ưu tiên Hàng ghế A (Chính diện Sân khấu)\n✔ Đại biểu cùng Công ty được xếp ngồi liền kề.');
    }, 600);
  };

  // Gán khách vào ghế đang chọn
  const handleAssignGuestToCurrentSeat = (guest) => {
    if (!selectedSeat) {
      alert('Vui lòng nhấp chọn một ghế trên sơ đồ khán đài trước!');
      return;
    }

    const updated = guests.map(g => {
      if (g.id === guest.id) {
        return {
          ...g,
          assignedSeat: selectedSeat.seatCode,
          zoneId: selectedSeat.zoneId
        };
      }
      return g;
    });

    saveGuests(updated);
    setSelectedSeat({
      ...selectedSeat,
      guest: { ...guest, assignedSeat: selectedSeat.seatCode, zoneId: selectedSeat.zoneId }
    });
    showToast(`✅ Đã xếp "${guest.name}" vào ghế ${selectedSeat.seatCode} (${currentZone.name})!`);
  };

  // Hủy gán ghế
  const handleRemoveGuestFromSeat = (guestId) => {
    const updated = guests.map(g => {
      if (g.id === guestId) {
        return { ...g, assignedSeat: null, zoneId: null };
      }
      return g;
    });
    saveGuests(updated);
    if (selectedSeat?.guest?.id === guestId) {
      setSelectedSeat({ ...selectedSeat, guest: null });
    }
    showToast('Đã hủy xếp chỗ cho đại biểu. Ghế đã trở lại trạng thái trống.');
  };

  return (
    <div className="curtain-reveal" style={{ paddingBottom: 60 }}>

      {/* ══ HEADER BẢNG SƠ ĐỒ CHỖ NGỒI SÂN KHẤU ══ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 className="page-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <Layers color="var(--spotlight)" size={28} /> Sơ Đồ Chỗ Ngồi Sân Khấu &amp; Khán Đài
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: '4px 0 0' }}>
            Quản lý sơ đồ mặt bằng khán đài thực tế: Sân khấu chính, bục Catwalk, khu Fanzone và hệ thống dãy ghế khán đài cho đại nhạc hội &amp; sự kiện.
          </p>
        </div>

        {/* Thanh chọn sự kiện & Nút AI Smart Seating & Nút In sơ đồ */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <select 
            className="form-control" 
            style={{ minWidth: 260, fontWeight: 700 }}
            value={selectedEventId}
            onChange={e => setSelectedEventId(e.target.value)}
          >
            {events.map(e => (
              <option key={e.id} value={e.id}>
                {e.title}
              </option>
            ))}
          </select>

          {/* Nút AI Xếp Chỗ Thông Minh */}
          <button
            className="btn"
            style={{
              background: 'linear-gradient(135deg, #0284C7, #0369A1)',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '0.82rem',
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}
            onClick={handleAISmartSeatAssign}
            disabled={aiLoading}
          >
            <Sparkles size={16} /> {aiLoading ? 'AI Đang Xếp Chỗ...' : '✨ AI Xếp Chỗ Sân Khấu Tự Động'}
          </button>

          {/* Nút In Sơ Đồ Khán Đài */}
          <button
            className="btn outline"
            style={{ fontSize: '0.82rem', padding: '7px 14px', display: 'flex', alignItems: 'center', gap: 6 }}
            onClick={() => setShowPrintModal(true)}
          >
            <Printer size={16} /> In Sơ Đồ Khán Đài (PDF)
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

      {/* ══ CHUYỂN ĐỔI CHẾ ĐỘ XEM SƠ ĐỒ SÂN KHẤU ══ */}
      <div style={{
        display: 'flex',
        gap: 12,
        marginBottom: 20,
        background: 'rgba(255,255,255,0.02)',
        padding: 8,
        borderRadius: 12,
        border: '1px solid var(--border-subtle)',
        flexWrap: 'wrap'
      }}>
        <button
          type="button"
          className="btn"
          style={{
            flex: '1 1 280px',
            padding: '10px 16px',
            fontSize: '0.86rem',
            fontWeight: 800,
            background: seatingViewMode === '2D_TICKETING'
              ? 'linear-gradient(135deg, #EF4444, #F97316)'
              : 'transparent',
            color: '#fff',
            border: seatingViewMode === '2D_TICKETING' ? '1px solid #EF4444' : '1px solid transparent',
            boxShadow: seatingViewMode === '2D_TICKETING' ? '0 0 16px rgba(239,68,68,0.3)' : 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            cursor: 'pointer'
          }}
          onClick={() => setSeatingViewMode('2D_TICKETING')}
        >
          <Ticket size={17} /> 🗺️ Sơ Đồ 2D Bán Vé Sân Khấu (Khớp 100% Sơ Đồ Thực Tế Hình 2)
        </button>

        <button
          type="button"
          className="btn"
          style={{
            flex: '1 1 280px',
            padding: '10px 16px',
            fontSize: '0.86rem',
            fontWeight: 800,
            background: seatingViewMode === 'DETAILED_ALLOCATOR'
              ? 'linear-gradient(135deg, #0284C7, #0369A1)'
              : 'transparent',
            color: seatingViewMode === 'DETAILED_ALLOCATOR' ? '#000' : '#fff',
            border: seatingViewMode === 'DETAILED_ALLOCATOR' ? '1px solid #00F0FF' : '1px solid transparent',
            boxShadow: seatingViewMode === 'DETAILED_ALLOCATOR' ? '0 0 16px rgba(2, 132, 199, 0.3)' : 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            cursor: 'pointer'
          }}
          onClick={() => setSeatingViewMode('DETAILED_ALLOCATOR')}
        >
          <Layers size={17} /> 💺 Phân Bổ Chỗ Ngồi Chi Tiết (Từng Hàng &amp; Ghế Khán Đài Cho Đại Biểu)
        </button>
      </div>

      {seatingViewMode === '2D_TICKETING' ? (
        <div style={{ marginBottom: 30 }}>
          <div style={{ 
            background: 'linear-gradient(135deg, rgba(239,68,68,0.1), rgba(2, 132, 199, 0.05))', 
            border: '1px solid #EF4444', 
            borderRadius: 12, 
            padding: '12px 18px', 
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: '1.4rem' }}>🎟️</span>
              <div>
                <strong style={{ color: '#fff', fontSize: '0.9rem' }}>SƠ ĐỒ 2D BÁN VÉ TƯƠNG TÁC THỜI GIAN THỰC (THEO ĐÚNG MẶT BẰNG SÂN KHẤU HÌNH 2)</strong>
                <p style={{ margin: '2px 0 0', color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
                  Khán giả hoặc bộ phận vé có thể nhấp trực tiếp vào bất kỳ khối khán đài (Hỏa Lực, Hỏa Ca, Gai Con, Truyền Lửa, Gia Tộc, Anh Tài...) để xem giá vé, số ghế trống và tiến hành đặt vé ngay lập tức.
                </p>
              </div>
            </div>
            <span style={{ fontSize: '0.74rem', background: '#EF4444', color: '#fff', padding: '3px 10px', borderRadius: 20, fontWeight: 800 }}>
              Live Interactive 2D
            </span>
          </div>

          <ConcertStadium2DSeatingMap 
            eventTitle={events.find(e => e.id === selectedEventId)?.title || 'ĐẠI NHẠC HỘI KOSMIK'}
            activeTemplate={selectedTemplateId}
            onTemplateChange={(newTpl) => setSelectedTemplateId(newTpl)}
            isOrganizerMode={true}
          />
        </div>
      ) : (
        <>
          {/* ══ BỘ CHỌN 3 MẪU KHÁN ĐÀI SÂN KHẤU (THEO YÊU CẦU NGƯỜI DÙNG) ══ */}
          <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)', borderRadius: 14, padding: '14px 18px', marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
          <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--spotlight)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sliders size={16} /> LỰA CHỌN MẪU KHÁN ĐÀI &amp; SÂN KHẤU PHÙ HỢP VỚI SỰ KIỆN:
          </div>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Nhân viên tổ chức có thể linh hoạt chọn mẫu khán đài theo quy mô và địa điểm
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
          {STAGE_BLEACHER_TEMPLATES.map(tpl => {
            const isSelected = selectedTemplateId === tpl.id;
            return (
              <div
                key={tpl.id}
                onClick={() => {
                  setSelectedTemplateId(tpl.id);
                  setSelectedZoneId(tpl.zones[0].id);
                  setSelectedSeat(null);
                  showToast(`✅ Đã áp dụng "${tpl.name}" cho sơ đồ chỗ ngồi sự kiện!`);
                }}
                style={{
                  padding: '12px 16px',
                  borderRadius: 10,
                  border: isSelected ? '2px solid var(--spotlight)' : '1px solid var(--border-subtle)',
                  background: isSelected ? 'rgba(2, 132, 199, 0.08)' : 'rgba(255,255,255,0.02)',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: isSelected ? '0 0 16px rgba(2, 132, 199, 0.2)' : 'none'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span style={{ fontWeight: 800, fontSize: '0.88rem', color: isSelected ? '#00F0FF' : '#fff' }}>
                    {tpl.name.split(':')[0]}
                  </span>
                  <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: 4, background: isSelected ? '#00F0FF' : 'rgba(255,255,255,0.1)', color: isSelected ? '#000' : 'var(--text-muted)', fontWeight: 800 }}>
                    {tpl.totalCapacity.toLocaleString('vi-VN')} chỗ
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: isSelected ? '#fff' : 'var(--text-secondary)', fontWeight: 600 }}>
                  {tpl.name.split(':')[1]}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  📍 {tpl.tag}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ══ 4 THẺ THỐNG KÊ SÂN KHẤU (ĐÃ ĐỔI TỪ BÀN TIỆC THÀNH SÂN KHẤU KHÁN ĐÀI) ══ */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 20 }}>
        {/* Card 1: Tổng Sức Chứa Sân Khấu */}
        <div className="placard" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: 'rgba(2, 132, 199, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--daylight)' }}>
            <Layers size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Tổng Sức Chứa Khán Đài</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#fff' }}>
              {currentTemplate.totalCapacity.toLocaleString('vi-VN')} <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Chỗ</span>
            </div>
          </div>
        </div>

        {/* Card 2: Khu Vực Ghế VIP / VVIP */}
        <div className="placard" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: 'rgba(255,215,0,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFD700' }}>
            <Crown size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Ghế VIP Sát Sân Khấu</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#FFD700' }}>
              {guests.filter(g => g.vipLevel === 'VVIP' || g.vipLevel === 'VIP').length} <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Đại biểu</span>
            </div>
          </div>
        </div>

        {/* Card 3: Khán Giả Đã Xếp Chỗ */}
        <div className="placard" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: 'rgba(16,185,129,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#10B981' }}>
            <CheckCircle size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Khách Đã Có Ghế</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#10B981' }}>
              {assignedGuests.length} / {guests.length} <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>({Math.round((assignedGuests.length / (guests.length || 1)) * 100)}%)</span>
            </div>
          </div>
        </div>

        {/* Card 4: Chưa Xếp Chỗ */}
        <div className="placard" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 44, height: 44, borderRadius: 10, background: unassignedGuests.length > 0 ? 'rgba(239,68,68,0.15)' : 'rgba(16,185,129,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: unassignedGuests.length > 0 ? '#EF4444' : '#10B981' }}>
            <AlertCircle size={22} />
          </div>
          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Chưa Phân Bổ Chỗ</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 900, color: unassignedGuests.length > 0 ? '#EF4444' : '#10B981' }}>
              {unassignedGuests.length} <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Đại biểu</span>
            </div>
          </div>
        </div>
      </div>

      {/* ═══ KHÔNG GIAN SƠ ĐỒ SÂN KHẤU CHÍNH & KHÁN ĐÀI (INTERACTIVE STAGE SEATING) ═══ */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2.3fr) minmax(320px, 1fr)', gap: 18 }}>

        {/* ── CỘT TRÁI: SƠ ĐỒ MẶT BẰNG SÂN KHẤU VÀ CÁC DÃY GHẾ KHÁN ĐÀI ── */}
        <div className="panel" style={{ padding: 20, minHeight: 680, display: 'flex', flexDirection: 'column' }}>

          {/* BỤC SÂN KHẤU CHÍNH (MAIN STAGE & LED 4K) */}
          <div style={{ 
            background: 'linear-gradient(135deg, rgba(239,68,68,0.2), rgba(2, 132, 199, 0.25), rgba(168,85,247,0.2))', 
            border: '2px solid var(--daylight)', 
            borderRadius: 14, 
            padding: '14px 20px', 
            textAlign: 'center', 
            marginBottom: 20, 
            boxShadow: '0 0 25px rgba(2, 132, 199, 0.25)',
            position: 'relative'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#FFD700', letterSpacing: '1px' }}>
                🔊 DÀN LINE ARRAY JBL V25 (CÁNH TRÁI)
              </span>
              <div style={{ fontSize: '1.15rem', fontWeight: 900, color: 'var(--daylight)', letterSpacing: '3px', textTransform: 'uppercase' }}>
                ✦ SÂN KHẤU CHÍNH &amp; MÀN HÌNH LED P3 (MAIN CONCERT STAGE) ✦
              </div>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#FFD700', letterSpacing: '1px' }}>
                🔊 DÀN LINE ARRAY JBL V25 (CÁNH PHẢI)
              </span>
            </div>
            <div style={{ fontSize: '0.75rem', color: '#CBD5E1', marginTop: 4 }}>
              Kích thước: 18m x 12m • Bục nâng DJ &amp; Ban nhạc • Bục Catwalk chữ T vươn về phía khán giả
            </div>

            {/* BỤC CATWALK VƯƠN RA GIỮA SÂN */}
            <div style={{
              width: 120, height: 32, margin: '10px auto -24px',
              background: 'linear-gradient(180deg, #00F0FF, rgba(2, 132, 199, 0.3))',
              borderRadius: '0 0 8px 8px', border: '1px solid var(--daylight)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.7rem', fontWeight: 800, color: '#000'
            }}>
              BỤC CATWALK (T)
            </div>
          </div>

          {/* TAB CHỌN KHU VỰC / KHÁN ĐÀI CON */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 16, overflowX: 'auto', paddingBottom: 6 }}>
            {currentTemplate.zones.map(z => {
              const isSelected = selectedZoneId === z.id;
              return (
                <button
                  key={z.id}
                  className={`btn ${isSelected ? '' : 'outline'}`}
                  style={{
                    padding: '8px 14px',
                    fontSize: '0.8rem',
                    background: isSelected ? z.color : 'transparent',
                    borderColor: z.color,
                    color: isSelected ? '#000' : z.color,
                    fontWeight: 800,
                    whiteSpace: 'nowrap',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6
                  }}
                  onClick={() => {
                    setSelectedZoneId(z.id);
                    setSelectedSeat(null);
                  }}
                >
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: isSelected ? '#000' : z.color }} />
                  {z.name} ({z.capacity} chỗ)
                </button>
              );
            })}
          </div>

          {/* KHÔNG GIAN BỐ TRÍ DÃY GHẾ CỦA KHÁN ĐÀI ĐANG CHỌN */}
          <div style={{
            background: 'rgba(0,0,0,0.3)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 12,
            padding: 20,
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center'
          }}>
            <div style={{ textAlign: 'center', marginBottom: 14 }}>
              <h4 style={{ margin: 0, color: currentZone.color, fontSize: '1rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <Tag size={16} /> {currentZone.name}
              </h4>
              <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                {currentZone.desc} • Giá vé niêm yết: <strong style={{ color: '#10B981' }}>{currentZone.price.toLocaleString('vi-VN')} ₫</strong>
              </p>
            </div>

            {/* NẾU LÀ KHU ĐỨNG FANZONE */}
            {currentZone.type === 'STANDING' ? (
              <div style={{
                width: '90%', maxWidth: 540, height: 260,
                background: 'radial-gradient(circle, rgba(239,68,68,0.2) 0%, rgba(239,68,68,0.05) 70%)',
                border: '2px dashed #EF4444',
                borderRadius: 16,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 20,
                textAlign: 'center'
              }}>
                <Music size={42} color="#EF4444" style={{ marginBottom: 10 }} />
                <div style={{ fontSize: '1.2rem', fontWeight: 900, color: '#fff' }}>
                  KHU VỰC VÉ ĐỨNG TỰ DO (FANZONE VIP)
                </div>
                <div style={{ fontSize: '0.85rem', color: '#CBD5E1', marginTop: 4, maxWidth: 380 }}>
                  Khu vực đứng cận sàn diễn không đánh số ghế. Khán giả vào cửa theo thứ tự quét mã vé QR tại cổng kiểm soát.
                </div>
                <div style={{ marginTop: 14, display: 'flex', gap: 16, fontSize: '0.85rem' }}>
                  <span>Sức chứa tối đa: <strong style={{ color: 'var(--daylight)' }}>{currentZone.capacity} người</strong></span>
                  <span>Đã phát hành: <strong style={{ color: '#10B981' }}>{currentZone.assignedCount} vé</strong></span>
                </div>
              </div>
            ) : (
              /* NẾU LÀ KHÁN ĐÀI CÓ GHẾ NGỒI ĐÁNH SỐ (SEATED BLEACHERS) */
              <div style={{ width: '100%', maxWidth: 650, overflowX: 'auto', padding: '10px 0' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
                  {Array.from({ length: currentZone.rows || 6 }).map((_, rIdx) => {
                    const rowLetter = String.fromCharCode(65 + rIdx); // A, B, C, D...
                    const seatsInRow = currentZone.seatsPerRow || 16;

                    return (
                      <div key={rIdx} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        {/* Nhãn Tên Hàng Ghế */}
                        <span style={{ width: 28, fontSize: '0.75rem', fontWeight: 800, color: currentZone.color, textAlign: 'right' }}>
                          {rowLetter}
                        </span>

                        {/* Các Ghế Trong Hàng */}
                        <div style={{ display: 'flex', gap: 5 }}>
                          {Array.from({ length: seatsInRow }).map((_, sIdx) => {
                            const seatNumber = sIdx + 1;
                            const seatCode = `${rowLetter}-${String(seatNumber).padStart(2, '0')}`;
                            
                            // Kiểm tra xem ghế này đã có khách hay chưa
                            const assignedGuest = guests.find(g => g.assignedSeat === seatCode && (g.zoneId === currentZone.id || !g.zoneId));
                            const isSelected = selectedSeat?.seatCode === seatCode;

                            // Màu sắc trạng thái ghế
                            let seatBg = 'rgba(255,255,255,0.12)';
                            let seatBorder = '1px solid rgba(255,255,255,0.2)';
                            if (isSelected) {
                              seatBg = '#00F0FF';
                              seatBorder = '2px solid #fff';
                            } else if (assignedGuest) {
                              if (assignedGuest.vipLevel === 'VVIP') {
                                seatBg = '#FFD700';
                                seatBorder = '1px solid #B45309';
                              } else if (assignedGuest.vipLevel === 'VIP') {
                                seatBg = '#F59E0B';
                                seatBorder = '1px solid #D97706';
                              } else {
                                seatBg = '#10B981';
                                seatBorder = '1px solid #059669';
                              }
                            }

                            return (
                              <button
                                key={sIdx}
                                onClick={() => {
                                  setSelectedSeat({
                                    seatCode,
                                    rowLetter,
                                    seatNumber,
                                    zoneId: currentZone.id,
                                    guest: assignedGuest || null
                                  });
                                }}
                                title={assignedGuest ? `${seatCode}: ${assignedGuest.name} (${assignedGuest.company || ''})` : `${seatCode} (Ghế Trống)`}
                                style={{
                                  width: 26,
                                  height: 26,
                                  borderRadius: 5,
                                  background: seatBg,
                                  border: seatBorder,
                                  color: assignedGuest || isSelected ? '#000' : '#CBD5E1',
                                  fontSize: '0.65rem',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                  padding: 0,
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  transition: 'all 0.15s ease',
                                  boxShadow: isSelected ? '0 0 10px #00F0FF' : 'none'
                                }}
                              >
                                {seatNumber}
                              </button>
                            );
                          })}
                        </div>

                        {/* Nhãn Tên Hàng Ghế (Bên phải) */}
                        <span style={{ width: 28, fontSize: '0.75rem', fontWeight: 800, color: currentZone.color, textAlign: 'left' }}>
                          {rowLetter}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CHÚ THÍCH KÝ HIỆU GHẾ (LEGEND) */}
            <div style={{ display: 'flex', gap: 16, marginTop: 18, fontSize: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 14, height: 14, borderRadius: 3, background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.3)' }} />
                <span>Ghế trống</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 14, height: 14, borderRadius: 3, background: '#FFD700' }} />
                <span>Ghế VVIP (Chính khách / Chủ tọa)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 14, height: 14, borderRadius: 3, background: '#F59E0B' }} />
                <span>Ghế VIP (Đối tác chiến lược)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 14, height: 14, borderRadius: 3, background: '#10B981' }} />
                <span>Đã có khán giả / Đã xếp</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 14, height: 14, borderRadius: 3, background: '#00F0FF', border: '2px solid #fff' }} />
                <span>Ghế đang chọn</span>
              </div>
            </div>
          </div>
        </div>

        {/* ── CỘT PHẢI: CHI TIẾT GHẾ ĐANG CHỌN & BỂ ĐẠI BIỂU CHƯA XẾP CHỖ ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* CHI TIẾT GHẾ ĐANG CHỌN (SEAT INSPECTOR) */}
          <div className="panel" style={{ padding: 18, border: '1px solid rgba(2, 132, 199, 0.3)', background: 'rgba(2, 132, 199, 0.02)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h3 style={{ margin: 0, color: 'var(--daylight)', display: 'flex', alignItems: 'center', gap: 6, fontSize: '1rem' }}>
                <ShieldCheck size={18} /> Chi Tiết Vị Trí Ghế
              </h3>
              {selectedSeat ? (
                <span style={{ fontWeight: 900, fontSize: '1.1rem', color: '#FFD700', background: 'rgba(255,215,0,0.15)', padding: '2px 10px', borderRadius: 6, border: '1px solid #FFD700' }}>
                  {selectedSeat.seatCode}
                </span>
              ) : (
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Chưa chọn ghế</span>
              )}
            </div>

            {selectedSeat ? (
              <div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
                  Khu vực: <strong style={{ color: currentZone.color }}>{currentZone.name}</strong> • Giá vé: <strong style={{ color: '#10B981' }}>{currentZone.price.toLocaleString('vi-VN')} ₫</strong>
                </div>

                {selectedSeat.guest ? (
                  <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 10, padding: 12, border: '1px solid var(--border-subtle)', marginBottom: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#fff', display: 'flex', alignItems: 'center', gap: 6 }}>
                          {selectedSeat.guest.vipLevel === 'VVIP' && <Crown size={14} color="#FFD700" />}
                          {selectedSeat.guest.name}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                          {selectedSeat.guest.title} • {selectedSeat.guest.company}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#10B981', marginTop: 4, fontWeight: 700 }}>
                          ✓ Đã gán vị trí: {selectedSeat.seatCode}
                        </div>
                      </div>
                      <button
                        className="btn outline"
                        style={{ padding: '4px 8px', borderColor: '#EF4444', color: '#EF4444', fontSize: '0.72rem' }}
                        onClick={() => handleRemoveGuestFromSeat(selectedSeat.guest.id)}
                        title="Hủy gán chỗ này"
                      >
                        <Trash2 size={13} /> Hủy
                      </button>
                    </div>
                  </div>
                ) : (
                  <div style={{ textAlign: 'center', padding: '14px 0', color: 'var(--text-muted)', fontSize: '0.8rem', background: 'rgba(255,255,255,0.02)', borderRadius: 8 }}>
                    Ghế này hiện đang trống.<br />
                    Chọn một đại biểu từ danh sách bên dưới để gán vào ghế {selectedSeat.seatCode}.
                  </div>
                )}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                👉 Hãy nhấp vào một ghế trên khán đài để xem chi tiết hoặc phân bổ khách mời.
              </div>
            )}
          </div>

          {/* BỂ KHÁCH MỜI / ĐẠI BIỂU CHƯA XẾP CHỖ */}
          <div className="panel" style={{ padding: 18, flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Users size={17} color="var(--daylight)" /> Danh Sách Khách Mời ({unassignedGuests.length} chưa xếp)
              </h3>
              <select 
                value={filterVip} 
                onChange={e => setFilterVip(e.target.value)}
                style={{ background: 'rgba(255,255,255,0.05)', color: '#fff', border: '1px solid var(--border-color)', borderRadius: 6, padding: '3px 8px', fontSize: '0.72rem' }}
              >
                <option value="ALL">Tất cả ({guests.length})</option>
                <option value="UNASSIGNED">Chưa có ghế ({unassignedGuests.length})</option>
                <option value="VIP">Chỉ VIP / VVIP</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, overflowY: 'auto', flex: 1, maxHeight: 360 }}>
              {guests
                .filter(g => {
                  if (filterVip === 'UNASSIGNED') return !g.assignedSeat;
                  if (filterVip === 'VIP') return g.vipLevel === 'VVIP' || g.vipLevel === 'VIP';
                  return true;
                })
                .map(g => (
                  <div 
                    key={g.id} 
                    style={{ 
                      display: 'flex', 
                      justifyContent: 'space-between', 
                      alignItems: 'center', 
                      padding: '8px 10px', 
                      background: g.assignedSeat ? 'rgba(255,255,255,0.02)' : 'rgba(2, 132, 199, 0.04)', 
                      borderRadius: 8, 
                      border: g.assignedSeat ? '1px solid var(--border-subtle)' : '1px solid rgba(2, 132, 199, 0.2)' 
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#fff', display: 'flex', alignItems: 'center', gap: 4 }}>
                        {g.vipLevel === 'VVIP' && <Crown size={13} color="#FFD700" />}
                        {g.name}
                        {g.assignedSeat && (
                          <span style={{ fontSize: '0.7rem', padding: '1px 6px', borderRadius: 4, background: '#10B981', color: '#000', fontWeight: 800 }}>
                            {g.assignedSeat}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {g.title} • {g.company}
                      </div>
                    </div>

                    {selectedSeat && !g.assignedSeat && (
                      <button 
                        className="btn" 
                        style={{ padding: '3px 8px', fontSize: '0.72rem', background: '#00F0FF', color: '#000', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 3 }}
                        onClick={() => handleAssignGuestToCurrentSeat(g)}
                      >
                        Vào Ghế {selectedSeat.seatCode} <ArrowRight size={11} />
                      </button>
                    )}
                  </div>
                ))}

              {unassignedGuests.length === 0 && (
                <div style={{ textAlign: 'center', padding: 24, color: '#10B981' }}>
                  <CheckCircle size={28} style={{ margin: '0 auto 6px' }} />
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Toàn Bộ Khách Đã Được Xếp Chỗ!</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Sơ đồ khán đài đã hoàn thiện và sẵn sàng in danh sách.</div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      </>
      )}

      {/* ═══ MODAL IN SƠ ĐỒ KHÁN ĐÀI & DANH SÁCH CHỖ NGỒI (PDF) ═══ */}
      {showPrintModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div className="panel" style={{ width: '100%', maxWidth: 760, maxHeight: '85vh', overflowY: 'auto', padding: 24, border: '1px solid var(--daylight)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, color: 'var(--daylight)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Printer size={22} /> In Sơ Đồ Khán Đài &amp; Danh Sách Chỗ Ngồi Sự Kiện
              </h3>
              <button className="btn outline" onClick={() => setShowPrintModal(false)}>✕ Đóng</button>
            </div>

            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Bản danh sách phân bổ chỗ ngồi chi tiết bàn giao cho Đội ngũ Lễ tân &amp; Soát vé (Ushers) ngày diễn ra sự kiện.
            </p>

            <div style={{ border: '2px solid #333', borderRadius: 10, padding: 18, background: '#fff', color: '#000', marginTop: 14 }}>
              <div style={{ textAlign: 'center', borderBottom: '2px solid #000', paddingBottom: 10, marginBottom: 14 }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, letterSpacing: '2px', color: '#666' }}>LUMINA EMS • SƠ ĐỒ CHỖ NGỒI SÂN KHẤU</div>
                <div style={{ fontSize: '1.4rem', fontWeight: 900, color: '#000' }}>{selectedEvent?.title || 'ĐẠI NHẠC HỘI KOSMIK'}</div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#D97706' }}>
                  {currentTemplate.name}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
                {currentTemplate.zones.map(z => (
                  <div key={z.id} style={{ border: '1px solid #CBD5E1', borderRadius: 8, padding: 12, background: '#F8FAFC' }}>
                    <div style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0F172A', marginBottom: 4 }}>
                      {z.name} ({z.capacity} chỗ)
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#64748B', marginBottom: 8 }}>
                      Loại: {z.type === 'STANDING' ? 'Vé đứng Fanzone' : 'Ghế ngồi đánh số'} • Giá vé: {z.price.toLocaleString('vi-VN')} ₫
                    </div>

                    <div style={{ fontSize: '0.75rem', fontWeight: 700, marginBottom: 4 }}>Khách mời đã gán ghế:</div>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.75rem' }}>
                      {guests.filter(g => g.zoneId === z.id || (!g.zoneId && g.assignedSeat?.startsWith(z.code))).slice(0, 6).map(g => (
                        <li key={g.id}>
                          <strong>[{g.assignedSeat}]</strong> {g.name} - {g.company} {g.vipLevel === 'VVIP' ? '(👑 VVIP)' : ''}
                        </li>
                      ))}
                      {guests.filter(g => g.zoneId === z.id).length === 0 && (
                        <li style={{ color: '#94A3B8' }}>Chưa có khách gán vào khu vực này</li>
                      )}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 20 }}>
              <button className="btn" style={{ background: '#10B981', color: '#fff', fontWeight: 800 }} onClick={() => window.print()}>
                🖨️ In Ngay (Print Preview)
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
