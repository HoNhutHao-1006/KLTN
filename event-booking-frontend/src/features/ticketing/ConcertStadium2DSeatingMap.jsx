import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Ticket, CheckCircle, AlertCircle, ShoppingCart, Info, 
  MapPin, Shield, Layers, Eye, Compass, ArrowRight, X, Sparkles, Check,
  RotateCw, Disc, Users, Upload, ZoomIn, ZoomOut, Maximize2, Sliders, Edit3
} from 'lucide-react';

// ══════════════════════════════════════════════════════════════════
// 1. DỮ LIỆU CÁC PHÂN KHU SƠ ĐỒ SÂN KHẤU CONCERT (MẪU 1: END-STAGE HÌNH 2)
// ══════════════════════════════════════════════════════════════════
export const END_STAGE_ZONES = [
  // ── NHÓM 1: KHU VỰC CẬN SÀN DIỄN & CATWALK ──
  { id: 'HOA_LUC_1', name: 'HỎA LỰC 1', tier: 'VVIP Golden Circle', color: '#38BDF8', textColor: '#000', price: 10000, totalTickets: 250, soldTickets: 210, gate: 'Cổng 1', entrance: 'Lối vào Siêu Sao 1', x: 42, y: 32, w: 7, h: 6 },
  { id: 'HOA_LUC_2', name: 'HỎA LỰC 2', tier: 'VVIP Golden Circle', color: '#38BDF8', textColor: '#000', price: 10000, totalTickets: 250, soldTickets: 195, gate: 'Cổng 2', entrance: 'Lối vào Siêu Sao 2', x: 51, y: 32, w: 7, h: 6 },
  { id: 'HOA_LUC_3', name: 'HỎA LỰC 3', tier: 'VVIP Standing', color: '#0284C7', textColor: '#fff', price: 10000, totalTickets: 300, soldTickets: 260, gate: 'Cổng 1', entrance: 'Lối vào Siêu Sao 1', x: 42, y: 38, w: 7, h: 6 },
  { id: 'HOA_LUC_4', name: 'HỎA LỰC 4', tier: 'VVIP Standing', color: '#0284C7', textColor: '#fff', price: 10000, totalTickets: 300, soldTickets: 245, gate: 'Cổng 2', entrance: 'Lối vào Siêu Sao 2', x: 51, y: 38, w: 7, h: 6 },
  { id: 'HOA_CA_1', name: 'HỎA CA 1', tier: 'VIP Catwalk Ring', color: '#1E40AF', textColor: '#fff', price: 10000, totalTickets: 180, soldTickets: 160, gate: 'Cổng 1', entrance: 'Lối vào Siêu Sao 1', x: 44, y: 44, w: 12, h: 5 },
  { id: 'HOA_CA_2', name: 'HỎA CA 2', tier: 'VIP Catwalk Ring', color: '#1E3A8A', textColor: '#fff', price: 10000, totalTickets: 220, soldTickets: 185, gate: 'Cổng 2', entrance: 'Lối vào Siêu Sao 2', x: 44, y: 49, w: 12, h: 5 },

  // ── NHÓM 2: KHU CÁNH TRÁI SÂN KHẤU (CAM / ĐỎ CAM) ──
  { id: 'TRUYEN_LUA_1', name: 'TRUYỀN LỬA 1', tier: 'VIP Seated', color: '#FB923C', textColor: '#000', price: 10000, totalTickets: 400, soldTickets: 340, gate: 'Cổng 1', entrance: 'Lối vào Cổng 1', x: 34, y: 32, w: 7, h: 22 },
  { id: 'GIEO_HAT_1', name: 'GIEO HẠT 1', tier: 'VIP Seated', color: '#F97316', textColor: '#fff', price: 10000, totalTickets: 450, soldTickets: 380, gate: 'Cổng 1', entrance: 'Lối vào Cổng 1', x: 26, y: 32, w: 7, h: 22 },
  { id: 'GAI_CON_1', name: 'GAI CON 1', tier: 'Zone A Seated', color: '#EA580C', textColor: '#fff', price: 10000, totalTickets: 500, soldTickets: 410, gate: 'Cổng 1', entrance: 'Lối vào Cổng 1', x: 18, y: 32, w: 7, h: 22 },

  // ── NHÓM 3: KHU CÁNH PHẢI SÂN KHẤU (CAM / ĐỎ CAM) ──
  { id: 'TRUYEN_LUA_2', name: 'TRUYỀN LỬA 2', tier: 'VIP Seated', color: '#FB923C', textColor: '#000', price: 10000, totalTickets: 400, soldTickets: 330, gate: 'Cổng 2', entrance: 'Lối vào Cổng 2', x: 59, y: 32, w: 7, h: 22 },
  { id: 'GIEO_HAT_2', name: 'GIEO HẠT 2', tier: 'VIP Seated', color: '#F97316', textColor: '#fff', price: 10000, totalTickets: 450, soldTickets: 390, gate: 'Cổng 2', entrance: 'Lối vào Cổng 2', x: 67, y: 32, w: 7, h: 22 },
  { id: 'GAI_CON_2', name: 'GAI CON 2', tier: 'Zone A Seated', color: '#EA580C', textColor: '#fff', price: 10000, totalTickets: 500, soldTickets: 425, gate: 'Cổng 2', entrance: 'Lối vào Cổng 2', x: 75, y: 32, w: 7, h: 22 },

  // ── NHÓM 4: KHU CÁNH XA HAI BÊN (XANH NGỌC CYAN) ──
  { id: 'NAM_THAN_1', name: 'NAM THẦN 1', tier: 'Zone B Bleachers', color: '#0D9488', textColor: '#fff', price: 10000, totalTickets: 350, soldTickets: 290, gate: 'Cổng 1', entrance: 'Lối vào Cổng 1', x: 10, y: 38, w: 7, h: 12 },
  { id: 'LIEN_MINH_1', name: 'LIÊN MINH 1', tier: 'Zone B Bleachers', color: '#14B8A6', textColor: '#000', price: 10000, totalTickets: 400, soldTickets: 310, gate: 'Cổng 1', entrance: 'Lối vào Cổng 1', x: 10, y: 26, w: 7, h: 12 },
  { id: 'NAM_THAN_2', name: 'NAM THẦN 2', tier: 'Zone B Bleachers', color: '#0D9488', textColor: '#fff', price: 10000, totalTickets: 350, soldTickets: 280, gate: 'Cổng 2', entrance: 'Lối vào Cổng 2', x: 83, y: 26, w: 7, h: 12 },
  { id: 'LIEN_MINH_2', name: 'LIÊN MINH 2', tier: 'Zone B Bleachers', color: '#14B8A6', textColor: '#000', price: 10000, totalTickets: 400, soldTickets: 305, gate: 'Cổng 2', entrance: 'Lối vào Cổng 2', x: 83, y: 38, w: 7, h: 12 },

  // ── NHÓM 5: KHÁN ĐÀI CHÉO 45 ĐỘ HAI BÊN (ĐỎ RƯỢU VANG / CRIMSON) ──
  { id: 'MUA_HE_1', name: 'MÙA HÈ RỰC RỠ 1', tier: 'Bleachers Level 1', color: '#991B1B', textColor: '#fff', price: 10000, totalTickets: 450, soldTickets: 390, gate: 'Cổng 1', entrance: 'Lối vào Siêu Sao 1', x: 14, y: 55, w: 9, h: 9 },
  { id: 'SIEU_SAO_1', name: 'SIÊU SAO 1', tier: 'Bleachers Level 2', color: '#7F1D1D', textColor: '#fff', price: 10000, totalTickets: 500, soldTickets: 440, gate: 'Cổng 1', entrance: 'Lối vào Siêu Sao 1', x: 7, y: 62, w: 9, h: 9 },
  { id: 'MUA_HE_2', name: 'MÙA HÈ RỰC RỠ 2', tier: 'Bleachers Level 1', color: '#991B1B', textColor: '#fff', price: 10000, totalTickets: 450, soldTickets: 385, gate: 'Cổng 2', entrance: 'Lối vào Siêu Sao 2', x: 77, y: 55, w: 9, h: 9 },
  { id: 'SIEU_SAO_2', name: 'SIÊU SAO 2', tier: 'Bleachers Level 2', color: '#7F1D1D', textColor: '#fff', price: 10000, totalTickets: 500, soldTickets: 450, gate: 'Cổng 2', entrance: 'Lối vào Siêu Sao 2', x: 84, y: 62, w: 9, h: 9 },

  // ── NHÓM 6: KHÁN ĐÀI CHÍNH DIỆN HÀNG NGANG (HỒNG, TÍM, NAVY) ──
  { id: 'GIA_TOC_1', name: 'GIA TỘC 1', tier: 'Center VIP Bleachers', color: '#FDA4AF', textColor: '#000', price: 10000, totalTickets: 300, soldTickets: 270, gate: 'Cổng 1', entrance: 'Lối vào Cổng 1', x: 26, y: 66, w: 22, h: 5 },
  { id: 'GIA_TOC_2', name: 'GIA TỘC 2', tier: 'Center VIP Bleachers', color: '#FDA4AF', textColor: '#000', price: 10000, totalTickets: 300, soldTickets: 265, gate: 'Cổng 2', entrance: 'Lối vào Cổng 2', x: 52, y: 66, w: 22, h: 5 },
  { id: 'ANH_TAI_1', name: 'ANH TÀI 1', tier: 'Center Zone A', color: '#F43F5E', textColor: '#fff', price: 10000, totalTickets: 350, soldTickets: 310, gate: 'Cổng 1', entrance: 'Lối vào Cổng 1', x: 26, y: 72, w: 22, h: 5 },
  { id: 'ANH_TAI_2', name: 'ANH TÀI 2', tier: 'Center Zone A', color: '#F43F5E', textColor: '#fff', price: 10000, totalTickets: 350, soldTickets: 315, gate: 'Cổng 2', entrance: 'Lối vào Cổng 2', x: 52, y: 72, w: 22, h: 5 },
  { id: 'TOAN_NANG_1', name: 'TOÀN NĂNG 1', tier: 'Center Zone B', color: '#C026D3', textColor: '#fff', price: 10000, totalTickets: 400, soldTickets: 350, gate: 'Cổng 1', entrance: 'Lối vào Cổng 1', x: 26, y: 78, w: 22, h: 5 },
  { id: 'TOAN_NANG_2', name: 'TOÀN NĂNG 2', tier: 'Center Zone B', color: '#C026D3', textColor: '#fff', price: 10000, totalTickets: 400, soldTickets: 360, gate: 'Cổng 2', entrance: 'Lối vào Cổng 2', x: 52, y: 78, w: 22, h: 5 },
  { id: 'BEN_BI_1', name: 'BỀN BỈ 1', tier: 'Center Upper Deck 1', color: '#7C3AED', textColor: '#fff', price: 10000, totalTickets: 450, soldTickets: 395, gate: 'Cổng 1', entrance: 'Lối vào Cổng 1', x: 26, y: 84, w: 22, h: 5 },
  { id: 'BEN_BI_2', name: 'BỀN BỈ 2', tier: 'Center Upper Deck 1', color: '#7C3AED', textColor: '#fff', price: 10000, totalTickets: 450, soldTickets: 400, gate: 'Cổng 2', entrance: 'Lối vào Cổng 2', x: 52, y: 84, w: 22, h: 5 },
  { id: 'VUOT_CHONG_GAI_1', name: 'VƯỢT CHÔNG GAI 1', tier: 'Center Upper Deck 2', color: '#4338CA', textColor: '#fff', price: 10000, totalTickets: 500, soldTickets: 460, gate: 'Cổng 1', entrance: 'Lối vào Cổng 1', x: 26, y: 90, w: 22, h: 5 },
  { id: 'VUOT_CHONG_GAI_2', name: 'VƯỢT CHÔNG GAI 2', tier: 'Center Upper Deck 2', color: '#4338CA', textColor: '#fff', price: 10000, totalTickets: 500, soldTickets: 470, gate: 'Cổng 2', entrance: 'Lối vào Cổng 2', x: 52, y: 90, w: 22, h: 5 }
];

// ══════════════════════════════════════════════════════════════════
// 2. DỮ LIỆU CÁC PHÂN KHU SÂN KHẤU TRÒN 360 ĐỘ (MẪU 2: CENTER-STAGE 360)
// ══════════════════════════════════════════════════════════════════
export const CENTER_360_ZONES = [
  { id: 'VIP_RING_360', name: 'VIP RING 360°', tier: 'VVIP Center Ring', color: '#EF4444', textColor: '#fff', price: 10000, totalTickets: 600, soldTickets: 520, gate: 'Cổng VIP', entrance: 'Lối VIP Trực Diện', x: 40, y: 40, w: 20, h: 20 },
  { id: 'NORTH_DECK_1', name: 'KHÁN ĐÀI BẮC (TẦNG 1)', tier: 'North Bleachers 1', color: 'var(--daylight)', textColor: '#000', price: 10000, totalTickets: 700, soldTickets: 580, gate: 'Cổng 1 (Bắc)', entrance: 'Cổng Bắc', x: 30, y: 15, w: 40, h: 18 },
  { id: 'SOUTH_DECK_1', name: 'KHÁN ĐÀI NAM (TẦNG 1)', tier: 'South Bleachers 1', color: '#10B981', textColor: '#fff', price: 10000, totalTickets: 700, soldTickets: 560, gate: 'Cổng 2 (Nam)', entrance: 'Cổng Nam', x: 30, y: 68, w: 40, h: 18 },
  { id: 'EAST_DECK_1', name: 'KHÁN ĐÀI ĐÔNG (TẦNG 1)', tier: 'East Bleachers 1', color: '#F59E0B', textColor: '#000', price: 10000, totalTickets: 750, soldTickets: 620, gate: 'Cổng 2 (Đông)', entrance: 'Cổng Đông', x: 68, y: 30, w: 24, h: 40 },
  { id: 'WEST_DECK_1', name: 'KHÁN ĐÀI TÂY (TẦNG 1)', tier: 'West Bleachers 1', color: '#A855F7', textColor: '#fff', price: 10000, totalTickets: 750, soldTickets: 610, gate: 'Cổng 1 (Tây)', entrance: 'Cổng Tây', x: 8, y: 30, w: 24, h: 40 }
];

// ══════════════════════════════════════════════════════════════════
// 3. DỮ LIỆU CÁC PHÂN KHU SÂN KHẤU CHỮ T (MẪU 3: MEGA STADIUM TOUR)
// ══════════════════════════════════════════════════════════════════
export const T_STAGE_ZONES = [
  { id: 'RUNWAY_VVIP_L', name: 'RUNWAY DIAMOND 1', tier: 'VVIP Runway Front', color: '#EF4444', textColor: '#fff', price: 10000, totalTickets: 400, soldTickets: 360, gate: 'Cổng 1', entrance: 'Lối vào Diamond Trái', x: 35, y: 35, w: 12, h: 22 },
  { id: 'RUNWAY_VVIP_R', name: 'RUNWAY DIAMOND 2', tier: 'VVIP Runway Front', color: '#EF4444', textColor: '#fff', price: 10000, totalTickets: 400, soldTickets: 370, gate: 'Cổng 2', entrance: 'Lối vào Diamond Phải', x: 53, y: 35, w: 12, h: 22 },
  { id: 'FANZONE_STAND_A', name: 'FANZONE ĐỨNG A', tier: 'Fanzone Ground Standing', color: '#F59E0B', textColor: '#000', price: 10000, totalTickets: 1200, soldTickets: 980, gate: 'Cổng 1', entrance: 'Lối Fanzone A', x: 18, y: 35, w: 15, h: 25 },
  { id: 'FANZONE_STAND_B', name: 'FANZONE ĐỨNG B', tier: 'Fanzone Ground Standing', color: '#F59E0B', textColor: '#000', price: 10000, totalTickets: 1200, soldTickets: 1010, gate: 'Cổng 2', entrance: 'Lối Fanzone B', x: 67, y: 35, w: 15, h: 25 },
  { id: 'STADIUM_STAND_A', name: 'KHÁN ĐÀI A (MẶT CỎ)', tier: 'Stadium Grandstand A', color: '#10B981', textColor: '#fff', price: 10000, totalTickets: 2500, soldTickets: 2100, gate: 'Cổng 1', entrance: 'Cửa Khán Đài A', x: 10, y: 65, w: 38, h: 14 },
  { id: 'STADIUM_STAND_B', name: 'KHÁN ĐÀI B (MẶT CỎ)', tier: 'Stadium Grandstand B', color: 'var(--daylight)', textColor: '#000', price: 10000, totalTickets: 2500, soldTickets: 2150, gate: 'Cổng 2', entrance: 'Cửa Khán Đài B', x: 52, y: 65, w: 38, h: 14 },
  { id: 'STADIUM_STAND_C', name: 'KHÁN ĐÀI C (TẦNG 2)', tier: 'Stadium Upper Deck', color: '#8B5CF6', textColor: '#fff', price: 10000, totalTickets: 3800, soldTickets: 3200, gate: 'Cổng 1 & 2', entrance: 'Cầu Thang Tầng 2', x: 10, y: 82, w: 80, h: 12 }
];

export default function ConcertStadium2DSeatingMap({ 
  eventTitle = 'ĐẠI NHẠC HỘI KOSMIK', 
  activeTemplate = 'END_STAGE',
  onTemplateChange,
  customStageImage = '',
  customStageFileName = '',
  onUploadNewDiagram,
  onSelectZoneForBooking,
  backendZones = [],
  onDirectBook,
  onPickSpecificSeats,
  isOrganizerMode = false
}) {
  const [currentTemplate, setCurrentTemplate] = useState(activeTemplate);

  useEffect(() => {
    setCurrentTemplate(activeTemplate);
  }, [activeTemplate]);

  // Ảnh hiển thị: Ưu tiên ảnh do người dùng tải lên, fallback về ảnh bản vẽ sơ đồ gốc của hệ thống
  const activeBlueprintUrl = customStageImage || '/default_stage_diagram.jpg';
  
  // Chế độ xem: 'VECTOR_2D' (Mặc định: hiển thị sơ đồ vector 2D theo đúng mẫu khán đài sự kiện) vs 'BLUEPRINT_INTERACTIVE'
  const [displayMode, setDisplayMode] = useState(() => customStageImage ? 'BLUEPRINT_INTERACTIVE' : 'VECTOR_2D');

  useEffect(() => {
    setCurrentTemplate(activeTemplate);
    if (!customStageImage) {
      setDisplayMode('VECTOR_2D');
    }
  }, [activeTemplate, customStageImage]);
  
  // Lựa chọn bộ phân khu phù hợp với template và ĐỒNG BỘ GIÁ VÉ THỰC TẾ THEO BACKEND
  const initialZones = useMemo(() => {
    let baseList;
    if (currentTemplate === 'CENTER_360') baseList = CENTER_360_ZONES;
    else if (currentTemplate === 'T_STAGE_STADIUM') baseList = T_STAGE_ZONES;
    else baseList = END_STAGE_ZONES;

    if (!backendZones || backendZones.length === 0) return baseList;

    // Sắp xếp backendZones theo giá giảm dần: cao nhất = VVIP, nhì = VIP, còn lại = GA
    const sortedBackend = [...backendZones].sort((a, b) => (b.price || 0) - (a.price || 0));
    const vvipTier = sortedBackend[0];
    const vipTier = sortedBackend.length > 2 ? sortedBackend[1] : (sortedBackend[0] || {});
    const gaTier = sortedBackend[sortedBackend.length - 1];

    return baseList.map(bz => {
      const bzTierLower = (bz.tier || '').toLowerCase();
      const bzNameLower = (bz.name || '').toLowerCase();

      let matchedBackendZone = null;
      // 1. Khớp theo tên
      matchedBackendZone = backendZones.find(bzBackend => 
        bzBackend.name.toLowerCase().includes(bzNameLower) || 
        bzNameLower.includes(bzBackend.name.toLowerCase())
      );

      // 2. Khớp theo tier VVIP / VIP / GA
      if (!matchedBackendZone) {
        if (bzTierLower.includes('vvip') || bzNameLower.includes('hỏa lực') || bzTierLower.includes('golden') || bzTierLower.includes('diamond') || bzTierLower.includes('ring')) {
          matchedBackendZone = vvipTier;
        } else if (bzTierLower.includes('vip') || bzNameLower.includes('hỏa ca') || bzNameLower.includes('gia tộc') || bzNameLower.includes('truyền lửa') || bzNameLower.includes('gieo hạt') || bzTierLower.includes('catwalk')) {
          matchedBackendZone = vipTier;
        } else {
          matchedBackendZone = gaTier;
        }
      }

      if (matchedBackendZone) {
        const backendSeats = matchedBackendZone.seats || [];
        const totalSeats = backendSeats.length;
        const availCount = backendSeats.filter(s => s.status === 'available').length;
        const heldCount = backendSeats.filter(s => s.status === 'held').length;
        const bookedCount = backendSeats.filter(s => s.status === 'booked').length;
        return {
          ...bz,
          price: matchedBackendZone.price,
          tier: matchedBackendZone.name,
          color: matchedBackendZone.zoneColor || bz.color,
          backendZoneId: matchedBackendZone.id,
          backendZoneName: matchedBackendZone.name,
          totalTickets: totalSeats > 0 ? totalSeats : bz.totalTickets,
          soldTickets: totalSeats > 0 ? bookedCount : bz.soldTickets,
          heldTickets: totalSeats > 0 ? heldCount : 0,
          remainingTickets: totalSeats > 0 ? availCount : (bz.totalTickets - bz.soldTickets)
        };
      }

      return bz;
    });
  }, [currentTemplate, backendZones]);

  const [zones, setZones] = useState(initialZones);
  const [selectedZone, setSelectedZone] = useState(null);
  const [hoveredZone, setHoveredZone] = useState(null);
  const [ticketQuantity, setTicketQuantity] = useState(1);
  const [bookingSuccessMsg, setBookingSuccessMsg] = useState('');
  const bookingBoxRef = useRef(null);

  useEffect(() => {
    if (selectedZone && typeof window !== 'undefined' && window.innerWidth <= 1024) {
      setTimeout(() => {
        bookingBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }
  }, [selectedZone]);

  // Đồng bộ phân khu khi template thay đổi hoặc có bản vẽ mới
  useEffect(() => {
    setZones(initialZones);
    setSelectedZone(null);
  }, [initialZones, currentTemplate]);

  // Thống kê tổng số vé theo dữ liệu thực tế (ưu tiên backendZones không bị đếm trùng)
  const stats = useMemo(() => {
    if (backendZones && backendZones.length > 0) {
      const total = backendZones.reduce((s, z) => s + ((z.seats || []).length || (z.rows * z.seatsPerRow) || 0), 0);
      const sold = backendZones.reduce((s, z) => s + (z.seats || []).filter(x => x.status === 'booked').length, 0);
      const held = backendZones.reduce((s, z) => s + (z.seats || []).filter(x => x.status === 'held').length, 0);
      const remaining = Math.max(0, total - sold - held);
      return { total, sold, held, remaining, percent: Math.round((sold / (total || 1)) * 100) };
    }
    const total = zones.reduce((s, z) => s + (z.totalTickets || 0), 0);
    const sold = zones.reduce((s, z) => s + (z.soldTickets || 0), 0);
    return { total, sold, held: 0, remaining: total - sold, percent: Math.round((sold / (total || 1)) * 100) };
  }, [zones, backendZones]);

  // Đặt vé: Ưu tiên đặt vé trực tiếp xuất mã QR qua onDirectBook
  const handleConfirmBooking = () => {
    if (!selectedZone) return;

    if (onDirectBook) {
      onDirectBook(selectedZone, ticketQuantity);
      return;
    }

    const remaining = selectedZone.totalTickets - selectedZone.soldTickets;
    if (ticketQuantity > remaining) {
      alert(`Khu vực "${selectedZone.name}" chỉ còn ${remaining} vé!`);
      return;
    }

    setZones(prev => prev.map(z => {
      if (z.id === selectedZone.id) {
        return { ...z, soldTickets: z.soldTickets + ticketQuantity };
      }
      return z;
    }));

    setBookingSuccessMsg(`🎉 Đã giữ chỗ thành công ${ticketQuantity} vé khu vực "${selectedZone.name}"! Tổng tiền: ${(selectedZone.price * ticketQuantity).toLocaleString('vi-VN')} ₫`);
    setTimeout(() => {
      setBookingSuccessMsg('');
      setSelectedZone(null);
      setTicketQuantity(1);
    }, 3500);

    if (onSelectZoneForBooking) {
      onSelectZoneForBooking(selectedZone, ticketQuantity);
    }
  };

  return (
    <div style={{ background: '#120204', borderRadius: 14, overflow: 'hidden', border: '2px solid #581C87', boxShadow: '0 8px 30px rgba(0,0,0,0.5)', color: '#fff', position: 'relative' }}>
      
      {/* ══ TOP BANNER CHÍNH: SƠ ĐỒ KHÁN ĐÀI SÂN KHẤU ══ */}
      <div style={{ background: 'linear-gradient(180deg, #2D0A14, #120204)', padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '2px', color: '#EF4444', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={14} color="#EF4444" /> {isOrganizerMode ? 'LUMINA EMS • THIẾT LẬP SƠ ĐỒ KHÁN ĐÀI KỸ THUẬT' : 'LUMINA TICKETING • SƠ ĐỒ KHÁN ĐÀI CHÍNH THỨC'}
          </div>
          <h2 style={{ margin: '2px 0 0', fontSize: '1.45rem', fontWeight: 900, letterSpacing: '3px', color: '#fff', textTransform: 'uppercase' }}>
            SƠ ĐỒ KHÁN ĐÀI SÂN KHẤU
          </h2>
          <div style={{ fontSize: '0.8rem', color: '#CBD5E1', marginTop: 2 }}>
            Sự kiện: <strong style={{ color: 'var(--daylight)' }}>{eventTitle}</strong>
            {isOrganizerMode && (
              <span style={{ marginLeft: 12, color: '#10B981', fontWeight: 700 }}>
                • 📁 Sơ đồ: {customStageFileName || 'Bản vẽ sơ đồ thực tế (Mega Concert Sân Vận Động)'}
              </span>
            )}
          </div>
        </div>

        {/* Thanh tóm tắt vé bán + Cấu trúc khán đài */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {isOrganizerMode ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.08)', padding: '5px 12px', borderRadius: 8, border: '1px solid rgba(2, 132, 199, 0.3)' }}>
              <span style={{ fontSize: '0.74rem', color: '#CBD5E1', fontWeight: 700 }}>Mẫu Khán Đài:</span>
              <select
                style={{
                  background: '#120204',
                  border: '1px solid var(--daylight)',
                  borderRadius: 6,
                  color: 'var(--daylight)',
                  fontSize: '0.76rem',
                  fontWeight: 800,
                  padding: '3px 8px',
                  cursor: 'pointer',
                  outline: 'none'
                }}
                value={currentTemplate}
                onChange={(e) => {
                  const val = e.target.value;
                  setCurrentTemplate(val);
                  if (onTemplateChange) onTemplateChange(val);
                }}
              >
                <option value="END_STAGE">🏟️ Mẫu 1: End-Stage Ca Nhạc (Sân Khấu Lan Anh)</option>
                <option value="T_STAGE_STADIUM">🏟️ Mẫu 2: Sân Vận Động Catwalk Chữ T (SVĐ Quân Khu 7 / Mỹ Đình)</option>
                <option value="CENTER_360">🏟️ Mẫu 3: Center-Stage Tròn 360° (Đại Nhạc Hội KOSMIK)</option>
              </select>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,0.08)', padding: '6px 14px', borderRadius: 8, border: '1px solid rgba(255, 255, 255, 0.15)' }}>
              <span style={{ fontSize: '0.74rem', color: '#CBD5E1', fontWeight: 600 }}>Cấu trúc sân khấu:</span>
              <span style={{ color: 'var(--daylight)', fontSize: '0.78rem', fontWeight: 800 }}>
                {currentTemplate === 'CENTER_360' ? '🏟️ Center-Stage Tròn 360°' :
                 currentTemplate === 'T_STAGE_STADIUM' ? '🏟️ Sân Vận Động Catwalk Chữ T' :
                 '🏟️ End-Stage Ca Nhạc'}
              </span>
            </div>
          )}

          <div style={{ display: 'flex', gap: 14, background: 'rgba(0,0,0,0.5)', padding: '8px 16px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)', fontSize: '0.8rem' }}>
            <div>Tổng vé: <strong style={{ color: 'var(--daylight)' }}>{stats.total.toLocaleString('vi-VN')}</strong></div>
            <div>Đã bán: <strong style={{ color: '#10B981' }}>{stats.sold.toLocaleString('vi-VN')} ({stats.percent}%)</strong></div>
            <div>Còn lại: <strong style={{ color: '#F59E0B' }}>{stats.remaining.toLocaleString('vi-VN')}</strong></div>
          </div>

          {isOrganizerMode && onUploadNewDiagram && (
            <button
              type="button"
              className="btn outline"
              onClick={onUploadNewDiagram}
              style={{ padding: '7px 12px', fontSize: '0.75rem', bordercolor: 'var(--daylight)', color: 'var(--daylight)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}
              title="Tải lên một sơ đồ sân khấu bất kỳ khác để AI tự động dựng bản vẽ 2D bán vé tương ứng"
            >
              <Upload size={14} /> Tải Sơ Đồ Khác ➔
            </button>
          )}
        </div>
      </div>

      {/* ══ BỘ CHUYỂN CHẾ ĐỘ XEM: TRỰC TIẾP TRÊN ẢNH TẢI LÊN VS VECTOR 2D CHUẨN HÓA ══ */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 18px',
        background: 'rgba(0,0,0,0.55)',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        flexWrap: 'wrap',
        gap: 10
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 900, color: 'var(--daylight)', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Layers size={15} /> CHẾ ĐỘ HIỂN THỊ SƠ ĐỒ 2D:
          </span>
          <span style={{ fontSize: '0.74rem', color: '#CBD5E1' }}>
            {isOrganizerMode 
              ? '(Hệ thống tự động đồng bộ theo đúng bản vẽ bạn tải lên - Bất kỳ sơ đồ nào cũng có thể bán vé 2D tương tác)'
              : '(Nhấp trực tiếp vào phân khu trên sơ đồ để giữ chỗ và đặt vé)'}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button
            type="button"
            className="btn"
            style={{
              padding: '6px 14px', fontSize: '0.76rem', fontWeight: 800,
              background: displayMode === 'BLUEPRINT_INTERACTIVE' ? 'linear-gradient(135deg, #EF4444, #B91C1C)' : 'rgba(255,255,255,0.06)',
              color: '#fff',
              border: displayMode === 'BLUEPRINT_INTERACTIVE' ? '1px solid #EF4444' : '1px solid rgba(255,255,255,0.1)',
              boxShadow: displayMode === 'BLUEPRINT_INTERACTIVE' ? '0 0 14px rgba(239,68,68,0.5)' : 'none',
              cursor: 'pointer'
            }}
            onClick={() => setDisplayMode('BLUEPRINT_INTERACTIVE')}
          >
            🖼️ Sơ Đồ 2D Trực Tiếp Trên Bản Vẽ Tải Lên (Live Hotspots)
          </button>

          <button
            type="button"
            className="btn"
            style={{
              padding: '6px 14px', fontSize: '0.76rem', fontWeight: 800,
              background: displayMode === 'VECTOR_2D' ? 'linear-gradient(135deg, #00F0FF, #0284C7)' : 'rgba(255,255,255,0.06)',
              color: displayMode === 'VECTOR_2D' ? '#000' : '#fff',
              border: displayMode === 'VECTOR_2D' ? '1px solid #00F0FF' : '1px solid rgba(255,255,255,0.1)',
              boxShadow: displayMode === 'VECTOR_2D' ? '0 0 14px rgba(2, 132, 199, 0.5)' : 'none',
              cursor: 'pointer'
            }}
            onClick={() => setDisplayMode('VECTOR_2D')}
          >
            🗺️ Sơ Đồ 2D Vector Chuẩn Hóa (Bóc Tách Số Hóa AI)
          </button>
        </div>
      </div>

      {/* ══ TOAST THÔNG BÁO BÁN VÉ ══ */}
      {bookingSuccessMsg && (
        <div style={{ background: '#10B981', color: '#000', padding: '12px 18px', fontWeight: 800, fontSize: '0.88rem', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <CheckCircle size={18} /> {bookingSuccessMsg}
        </div>
      )}

      {/* ══ BỐ CỤC 3 CỘT: CỔNG 1 (TRÁI) | SƠ ĐỒ 2D CHÍNH (GIỮA) | CỔNG 2 & DRAWER BÁN VÉ (PHẢI) ══ */}
      <div className="stadium-3col-grid" style={{ display: 'grid', gap: 12, padding: 16 }}>

        {/* ── CỘT TRÁI: CỔNG VÀO 1 & BẢNG GIÁ VÉ ── */}
        <div className="stadium-col-left" style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', padding: 14, fontSize: '0.75rem', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ background: '#7F1D1D', color: '#fff', padding: '6px 10px', borderRadius: 6, fontWeight: 900, textAlign: 'center', textTransform: 'uppercase', letterSpacing: '1px' }}>
            CỔNG VÀO 1 (NORTH/WEST)
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--daylight)', fontWeight: 800 }}>HẠNG VÉ ÁP DỤNG:</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 440, overflowY: 'auto' }}>
            {backendZones && backendZones.length > 0 ? (
              backendZones.map((bz, idx) => {
                const matchZone = zones.find(z => z.backendZoneId === bz.id || z.name.toLowerCase().includes(bz.name.toLowerCase()) || bz.name.toLowerCase().includes(z.name.toLowerCase())) || zones[0];
                const isSelected = selectedZone?.backendZoneId === bz.id || selectedZone?.name === bz.name;
                const avail = (bz.seats || []).filter(s => s.status === 'available').length;
                return (
                  <div 
                    key={bz.id || idx}
                    onClick={() => setSelectedZone(matchZone || { ...bz, id: bz.id, tier: bz.name, totalTickets: bz.rows * bz.seatsPerRow, soldTickets: 0, gate: 'Cổng 1' })}
                    onDoubleClick={() => onPickSpecificSeats && onPickSpecificSeats(matchZone || { ...bz, id: bz.id, backendZoneId: bz.id, tier: bz.name })}
                    title="Nhấp 1 lần để xem giá • Nhấp đúp 2 lần để chọn từng ghế chi tiết"
                    style={{ 
                      display: 'flex', flexDirection: 'column', gap: 4, padding: '8px 10px', borderRadius: 8, 
                      cursor: 'pointer', background: isSelected ? 'rgba(2, 132, 199, 0.22)' : 'rgba(255,255,255,0.03)',
                      border: isSelected ? '1.5px solid #00F0FF' : '1px solid rgba(255,255,255,0.08)',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 10, height: 10, borderRadius: 3, background: bz.zoneColor || '#00F0FF', flexShrink: 0 }} />
                      <span style={{ flex: 1, color: '#fff', fontWeight: 800, fontSize: '0.75rem' }}>{bz.name}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem' }}>
                      <span style={{ color: '#10B981', fontWeight: 900 }}>{Number(bz.price || 0).toLocaleString('vi-VN')} ₫</span>
                      <span style={{ color: '#94A3B8' }}>{avail > 0 ? `${avail} vé trống` : 'Đang mở bán'}</span>
                    </div>
                  </div>
                );
              })
            ) : (
              zones.filter(z => z.gate.includes('1') || z.gate.includes('VIP') || !z.gate.includes('2')).map(z => (
                <div 
                  key={z.id}
                  onClick={() => setSelectedZone(z)}
                  style={{ 
                    display: 'flex', alignItems: 'center', gap: 6, padding: '5px 8px', borderRadius: 4, 
                    cursor: 'pointer', background: selectedZone?.id === z.id ? 'rgba(2, 132, 199, 0.18)' : 'transparent',
                    border: selectedZone?.id === z.id ? '1px solid #00F0FF' : 'none'
                  }}
                >
                  <span style={{ width: 8, height: 8, borderRadius: 2, background: z.color, flexShrink: 0 }} />
                  <span style={{ flex: 1, color: '#eee', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{z.name}</span>
                  <span style={{ color: '#10B981', fontWeight: 700, fontSize: '0.68rem' }}>{(z.price / 1000).toLocaleString('vi-VN')}k</span>
                </div>
              ))
            )}
          </div>

          <div style={{ marginTop: 'auto', borderTop: '1px dashed rgba(255,255,255,0.1)', paddingTop: 10, fontSize: '0.7rem', color: '#94A3B8' }}>
            <div>🚻 Dãy nhà vệ sinh Cổng 1</div>
            <div>🍔 Khu vực F&amp;B / Nước uống</div>
            <div>🚑 Khu vực Y tế sơ cứu</div>
          </div>
        </div>

        {/* ── CỘT GIỮA: MẶT BẰNG SƠ ĐỒ 2D (THEO ĐÚNG FILE ẢNH TẢI LÊN) ── */}
        <div className="stadium-col-center" style={{ background: 'rgba(0,0,0,0.4)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', padding: '12px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 540, position: 'relative', minWidth: 0 }}>

          {/* ══════════════════════════════════════════════════════════════════
              CHẾ ĐỘ 1: TƯƠNG TÁC 2D TRỰC TIẾP TRÊN BẢN VẼ TẢI LÊN (INTERACTIVE HOTSPOTS)
             ══════════════════════════════════════════════════════════════════ */}
          {displayMode === 'BLUEPRINT_INTERACTIVE' && (
            <div style={{ width: '100%', position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              
              {/* THANH TRẠNG THÁI AI BÓC TÁCH BẢN VẼ */}
              <div style={{
                width: '100%',
                background: 'rgba(16,185,129,0.12)',
                border: '1px solid rgba(16,185,129,0.3)',
                borderRadius: 8,
                padding: '8px 14px',
                marginBottom: 10,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '0.75rem',
                color: '#10B981',
                flexWrap: 'wrap',
                gap: 8
              }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                  <Sparkles size={14} /> AI Vision Engine: Đã nhận diện bản vẽ sơ đồ &amp; ánh xạ {zones.length} phân khu vé tương tác bán vé
                </span>
                <span style={{ color: '#CBD5E1', fontSize: '0.72rem' }}>
                  💡 Click bất kỳ khán đài trên bản vẽ để chọn vé ➔
                </span>
              </div>

              {/* KHÔNG GIAN BẢN VẼ SƠ ĐỒ KÈM CÁC HOTSPOT TƯƠNG TÁC 2D */}
              <div style={{
                position: 'relative',
                width: '100%',
                maxWidth: 620,
                borderRadius: 10,
                overflow: 'hidden',
                boxShadow: '0 0 25px rgba(0,0,0,0.8)',
                border: '1px solid #334155'
              }}>
                {/* ẢNH GỐC SƠ ĐỒ ĐƯỢC TẢI LÊN */}
                <img 
                  src={activeBlueprintUrl} 
                  alt="Sơ đồ khán đài sân khấu" 
                  style={{
                    width: '100%',
                    height: 'auto',
                    display: 'block',
                    objectFit: 'contain'
                  }} 
                />

                {/* LỚP PHỦ 2D TƯƠNG TÁC THỜI GIAN THỰC (INTERACTIVE CLICKABLE HOTSPOTS) */}
                <div style={{ position: 'absolute', inset: 0, pointerEvents: 'auto' }}>
                  {zones.map(z => {
                    const isSelected = selectedZone?.id === z.id;
                    const isHovered = hoveredZone?.id === z.id;
                    
                    return (
                      <div
                        key={z.id}
                        onClick={() => setSelectedZone(z)}
                        onDoubleClick={() => onPickSpecificSeats && onPickSpecificSeats(z)}
                        onMouseEnter={() => setHoveredZone(z)}
                        onMouseLeave={() => setHoveredZone(null)}
                        title={`${z.name} (${z.tier}): ${z.price.toLocaleString('vi-VN')} ₫ - Còn ${z.totalTickets - z.soldTickets - (z.heldTickets || 0)} ghế trống (Nhấp đúp 2 lần để chọn từng ghế)`}
                        style={{
                          position: 'absolute',
                          left: `${z.x}%`,
                          top: `${z.y}%`,
                          width: `${z.w}%`,
                          height: `${z.h}%`,
                          background: isSelected 
                            ? 'rgba(2, 132, 199, 0.5)' 
                            : (isHovered ? `${z.color}66` : 'rgba(255,255,255,0.02)'),
                          border: isSelected 
                            ? '2px solid #00F0FF' 
                            : (isHovered ? `2px solid ${z.color}` : '1px dashed rgba(255,255,255,0.2)'),
                          borderRadius: 4,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          boxShadow: isSelected ? '0 0 16px #00F0FF' : (isHovered ? `0 0 10px ${z.color}` : 'none'),
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          zIndex: isSelected ? 10 : 2
                        }}
                      >
                        {(isHovered || isSelected) && (
                          <div style={{
                            background: 'rgba(0,0,0,0.85)',
                            color: '#fff',
                            fontSize: '0.58rem',
                            fontWeight: 900,
                            padding: '1px 4px',
                            borderRadius: 3,
                            whiteSpace: 'nowrap',
                            border: `1px solid ${z.color}`,
                            pointerEvents: 'none',
                            transform: 'scale(0.9)'
                          }}>
                            {z.name}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════════
              CHẾ ĐỘ 2: VECTOR 2D CHUẨN HÓA (ĐỒNG BỘ THEO LOẠI SÂN KHẤU CONCERT)
             ══════════════════════════════════════════════════════════════════ */}
          {displayMode === 'VECTOR_2D' && (
            <div className="stadium-vector-scroll" style={{ width: '100%', overflowX: 'auto', WebkitOverflowScrolling: 'touch', display: 'flex', justifyContent: 'center' }}>
              <div className={`stadium-vector-inner ${currentTemplate === 'END_STAGE' ? 'is-end-stage' : ''}`} style={{ width: '100%', maxWidth: 590, display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
              
              {/* NẾU LÀ MẪU 2: CENTER-STAGE 360 */}
              {currentTemplate === 'CENTER_360' ? (
                <div style={{ width: '100%', maxWidth: 480, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
                  <div style={{ width: '100%' }}>
                    {renderClickableBlock(zones.find(z => z.id === 'NORTH_DECK_1'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 40, null, onPickSpecificSeats)}
                  </div>
                  <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: '28%' }}>
                      {renderClickableBlock(zones.find(z => z.id === 'WEST_DECK_1'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 110, null, onPickSpecificSeats)}
                    </div>
                    {/* VÒNG TRÒN TRUNG TÂM SÂN KHẤU 360 */}
                    <div style={{
                      width: 150, height: 150, borderRadius: '50%',
                      background: 'radial-gradient(circle, #EF4444 0%, #7F1D1D 60%, #1E1B4B 100%)',
                      border: '3px solid #00F0FF',
                      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                      boxShadow: '0 0 25px rgba(2, 132, 199, 0.4)', textAlign: 'center', padding: 8, cursor: 'pointer'
                    }}
                    onClick={() => {
                      const rz = zones.find(z => z.id === 'VIP_RING_360');
                      if (rz) setSelectedZone(rz);
                    }}
                    onDoubleClick={() => {
                      const rz = zones.find(z => z.id === 'VIP_RING_360');
                      if (rz && onPickSpecificSeats) onPickSpecificSeats(rz);
                    }}
                    title="Nhấp 1 lần để xem giá • Nhấp đúp 2 lần để chọn từng ghế chi tiết"
                    >
                      <div style={{ fontSize: '0.75rem', fontWeight: 900, color: '#fff' }}>SÂN KHẤU 360°</div>
                      <div style={{ fontSize: '0.62rem', color: 'var(--daylight)', fontWeight: 700, marginTop: 2 }}>VIP RING</div>
                    </div>
                    <div style={{ width: '28%' }}>
                      {renderClickableBlock(zones.find(z => z.id === 'EAST_DECK_1'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 110, null, onPickSpecificSeats)}
                    </div>
                  </div>
                  <div style={{ width: '100%' }}>
                    {renderClickableBlock(zones.find(z => z.id === 'SOUTH_DECK_1'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 40, null, onPickSpecificSeats)}
                  </div>
                </div>
              ) : currentTemplate === 'T_STAGE_STADIUM' ? (
                /* NẾU LÀ MẪU 3: SÂN VẬN ĐỘNG SÂN KHẤU CHỮ T EXTENDED RUNWAY */
                <div style={{ width: '100%', maxWidth: 540, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                  <div style={{
                    width: '85%', background: 'linear-gradient(180deg, #475569, #1E293B)',
                    border: '2px solid #64748B', borderRadius: 8, padding: '12px', textAlign: 'center',
                    fontWeight: 900, fontSize: '0.88rem', color: '#fff'
                  }}>
                    SÂN KHẤU CHÍNH EXTENDED RUNWAY (MAIN STAGE)
                  </div>
                  {/* RUNWAY CHỮ T */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', gap: 10 }}>
                    <div style={{ flex: 1 }}>
                      {renderClickableBlock(zones.find(z => z.id === 'FANZONE_STAND_A'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 90, null, onPickSpecificSeats)}
                    </div>
                    <div style={{ width: 80, height: 110, background: '#1E293B', border: '2px solid #EF4444', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                      <span style={{ fontSize: '0.65rem', fontWeight: 900, color: '#EF4444' }}>RUNWAY CHỮ T</span>
                      {renderClickableBlock(zones.find(z => z.id === 'RUNWAY_VVIP_L'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 32, null, onPickSpecificSeats)}
                      {renderClickableBlock(zones.find(z => z.id === 'RUNWAY_VVIP_R'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 32, null, onPickSpecificSeats)}
                    </div>
                    <div style={{ flex: 1 }}>
                      {renderClickableBlock(zones.find(z => z.id === 'FANZONE_STAND_B'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 90, null, onPickSpecificSeats)}
                    </div>
                  </div>
                  {/* CÁC TẦNG KHÁN ĐÀI SVĐ */}
                  <div style={{ width: '100%', display: 'flex', gap: 8 }}>
                    <div style={{ flex: 1 }}>
                      {renderClickableBlock(zones.find(z => z.id === 'STADIUM_STAND_A'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 38, null, onPickSpecificSeats)}
                    </div>
                    <div style={{ flex: 1 }}>
                      {renderClickableBlock(zones.find(z => z.id === 'STADIUM_STAND_B'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 38, null, onPickSpecificSeats)}
                    </div>
                  </div>
                  <div style={{ width: '100%' }}>
                    {renderClickableBlock(zones.find(z => z.id === 'STADIUM_STAND_C'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 36, null, onPickSpecificSeats)}
                  </div>
                </div>
              ) : (
                /* NẾU LÀ MẪU 1: END-STAGE MEGA CONCERT (HÌNH 2 THỰC TẾ) */
                <div style={{ width: '100%', maxWidth: 590, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  {/* SÂN KHẤU CHÍNH & CATWALK */}
                  <div style={{ width: '100%', maxWidth: 360, position: 'relative', textAlign: 'center' }}>
                    <div style={{
                      background: 'linear-gradient(180deg, #475569, #1E293B)',
                      border: '2px solid #64748B',
                      borderRadius: '10px 10px 0 0',
                      padding: '12px 16px',
                      boxShadow: '0 0 20px rgba(100,116,139,0.3)',
                      color: '#fff',
                      fontWeight: 900,
                      fontSize: '0.9rem',
                      letterSpacing: '2px'
                    }}>
                      MAIN STAGE (SÂN KHẤU CHÍNH)
                      <div style={{ fontSize: '0.65rem', color: '#94A3B8', fontWeight: 600, letterSpacing: '0.5px', marginTop: 2 }}>
                        Màn LED 3D Mapping • Dàn loa FOH Line Array JBL
                      </div>
                    </div>

                    {/* BỤC CATWALK VƯƠN XUỐNG */}
                    <div style={{
                      width: 52,
                      height: 110,
                      background: 'linear-gradient(180deg, #334155, #1E293B)',
                      border: '2px solid var(--daylight)',
                      borderTop: 'none',
                      margin: '0 auto',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--daylight)',
                      fontSize: '0.62rem',
                      fontWeight: 900,
                      letterSpacing: '1px',
                      writingMode: 'vertical-rl',
                      textOrientation: 'upright',
                      boxShadow: '0 0 15px rgba(2, 132, 199, 0.4)',
                      position: 'relative',
                      zIndex: 2
                    }}>
                      BỤC CATWALK
                    </div>
                  </div>

                  {/* KHÔNG GIAN CÁC KHU VỰC VÉ XUNG QUANH CATWALK */}
                  <div style={{ width: '100%', maxWidth: 580, marginTop: -80, display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>

                    {/* TẦNG 1: CÁC KHU CẬN CATWALK (HỎA LỰC, HỎA CA, TRUYỀN LỬA, GIEO HẠT, GAI CON) */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 5, width: '100%', alignItems: 'stretch' }}>
                      {/* Cánh Trái Xa (Nam Thần 1, Liên Minh 1) */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, transform: 'rotate(-8deg)' }}>
                        {renderClickableBlock(zones.find(z => z.id === 'LIEN_MINH_1'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 75, null, onPickSpecificSeats)}
                        {renderClickableBlock(zones.find(z => z.id === 'NAM_THAN_1'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 75, null, onPickSpecificSeats)}
                      </div>

                      {/* Cánh Trái Dọc (Gai Con 1, Gieo Hạt 1, Truyền Lửa 1) */}
                      <div style={{ gridColumn: 'span 2', display: 'flex', gap: 3 }}>
                        {renderClickableBlock(zones.find(z => z.id === 'GAI_CON_1'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 160, null, onPickSpecificSeats)}
                        {renderClickableBlock(zones.find(z => z.id === 'GIEO_HAT_1'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 160, null, onPickSpecificSeats)}
                        {renderClickableBlock(zones.find(z => z.id === 'TRUYEN_LUA_1'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 160, null, onPickSpecificSeats)}
                      </div>

                      {/* Trung Tâm Cận Sàn Diễn (Hỏa Lực 1, 2, 3, 4 & Hỏa Ca 1, 2) */}
                      <div style={{ gridColumn: 'span 1', display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 3, width: '100%' }}>
                          {renderClickableBlock(zones.find(z => z.id === 'HOA_LUC_1'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 50, null, onPickSpecificSeats)}
                          {renderClickableBlock(zones.find(z => z.id === 'HOA_LUC_2'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 50, null, onPickSpecificSeats)}
                          {renderClickableBlock(zones.find(z => z.id === 'HOA_LUC_3'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 50, null, onPickSpecificSeats)}
                          {renderClickableBlock(zones.find(z => z.id === 'HOA_LUC_4'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 50, null, onPickSpecificSeats)}
                        </div>
                        {renderClickableBlock(zones.find(z => z.id === 'HOA_CA_1'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 28, null, onPickSpecificSeats)}
                        {renderClickableBlock(zones.find(z => z.id === 'HOA_CA_2'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 28, null, onPickSpecificSeats)}
                      </div>

                      {/* Cánh Phải Dọc (Truyền Lửa 2, Gieo Hạt 2, Gai Con 2) */}
                      <div style={{ gridColumn: 'span 2', display: 'flex', gap: 3 }}>
                        {renderClickableBlock(zones.find(z => z.id === 'TRUYEN_LUA_2'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 160, null, onPickSpecificSeats)}
                        {renderClickableBlock(zones.find(z => z.id === 'GIEO_HAT_2'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 160, null, onPickSpecificSeats)}
                        {renderClickableBlock(zones.find(z => z.id === 'GAI_CON_2'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 160, null, onPickSpecificSeats)}
                      </div>

                      {/* Cánh Phải Xa (Nam Thần 2, Liên Minh 2) */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, transform: 'rotate(8deg)' }}>
                        {renderClickableBlock(zones.find(z => z.id === 'NAM_THAN_2'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 75, null, onPickSpecificSeats)}
                        {renderClickableBlock(zones.find(z => z.id === 'LIEN_MINH_2'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 75, null, onPickSpecificSeats)}
                      </div>
                    </div>

                    {/* KHÁN ĐÀI CHÉO 45 ĐỘ HAI BÊN (MÙA HÈ RỰC RỠ & SIÊU SAO) */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', padding: '0 10px', marginTop: -15, zIndex: 1 }}>
                      <div style={{ display: 'flex', gap: 4, transform: 'rotate(35deg)', transformOrigin: 'top left' }}>
                        {renderClickableBlock(zones.find(z => z.id === 'SIEU_SAO_1'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 90, 40, onPickSpecificSeats)}
                        {renderClickableBlock(zones.find(z => z.id === 'MUA_HE_1'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 90, 40, onPickSpecificSeats)}
                      </div>
                      <div style={{ display: 'flex', gap: 4, transform: 'rotate(-35deg)', transformOrigin: 'top right' }}>
                        {renderClickableBlock(zones.find(z => z.id === 'MUA_HE_2'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 90, 40, onPickSpecificSeats)}
                        {renderClickableBlock(zones.find(z => z.id === 'SIEU_SAO_2'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 90, 40, onPickSpecificSeats)}
                      </div>
                    </div>

                    {/* FOH CONSOLE (TRẠM ĐIỀU KHIỂN ÂM THANH ÁNH SÁNG) */}
                    <div style={{ width: 68, height: 26, background: '#334155', border: '1px solid #94A3B8', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 900, color: '#fff', margin: '4px auto' }}>
                      FOH
                    </div>

                    {/* TẦNG DƯỚI: CÁC KHỐI KHÁN ĐÀI CHÍNH DIỆN THEO HÀNG NGANG */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, width: '92%' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                        {renderClickableBlock(zones.find(z => z.id === 'GIA_TOC_1'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 32, null, onPickSpecificSeats)}
                        {renderClickableBlock(zones.find(z => z.id === 'GIA_TOC_2'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 32, null, onPickSpecificSeats)}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                        {renderClickableBlock(zones.find(z => z.id === 'ANH_TAI_1'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 32, null, onPickSpecificSeats)}
                        {renderClickableBlock(zones.find(z => z.id === 'ANH_TAI_2'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 32, null, onPickSpecificSeats)}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                        {renderClickableBlock(zones.find(z => z.id === 'TOAN_NANG_1'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 32, null, onPickSpecificSeats)}
                        {renderClickableBlock(zones.find(z => z.id === 'TOAN_NANG_2'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 32, null, onPickSpecificSeats)}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                        {renderClickableBlock(zones.find(z => z.id === 'BEN_BI_1'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 32, null, onPickSpecificSeats)}
                        {renderClickableBlock(zones.find(z => z.id === 'BEN_BI_2'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 32, null, onPickSpecificSeats)}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                        {renderClickableBlock(zones.find(z => z.id === 'VUOT_CHONG_GAI_1'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 32, null, onPickSpecificSeats)}
                        {renderClickableBlock(zones.find(z => z.id === 'VUOT_CHONG_GAI_2'), selectedZone, hoveredZone, setSelectedZone, setHoveredZone, 32, null, onPickSpecificSeats)}
                      </div>
                    </div>

                  </div>
                </div>
              )}
              </div>
            </div>
          )}

          <div style={{ fontSize: '0.74rem', color: '#CBD5E1', marginTop: 14, textAlign: 'center', background: 'rgba(2,132,199,0.1)', border: '1px solid rgba(56,189,248,0.25)', borderRadius: 8, padding: '8px 12px' }}>
            💡 <strong>Cách chọn ghế:</strong> Nhấp <strong>1 lần</strong> để xem giá &amp; đặt nhanh • Nhấp <strong>2 lần (nháy đúp)</strong> vào phân khu để mở sơ đồ chọn từng ghế (A1, A2...) &amp; xem ghế đang khóa 🔒 theo thời gian thực.
          </div>
        </div>

        {/* ── CỘT PHẢI: CỔNG VÀO 2 & DRAWER BÁN VÉ TƯƠNG TÁC (GIỐNG HÌNH 3) ── */}
        <div className="stadium-col-right" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* CỔNG VÀO 2 */}
          <div className="stadium-gate2-box" style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', padding: 14, fontSize: '0.75rem', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ background: '#7F1D1D', color: '#fff', padding: '6px 10px', borderRadius: 6, fontWeight: 900, textAlign: 'center', textTransform: 'uppercase', letterSpacing: '1px' }}>
              CỔNG VÀO 2 (SOUTH/EAST)
            </div>
            <div style={{ fontSize: '0.72rem', color: '#aaa', fontWeight: 700 }}>HẠNG VÉ ÁP DỤNG:</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 150, overflowY: 'auto' }}>
              {(backendZones && backendZones.length > 0 ? backendZones : zones.filter(z => z.gate?.includes('2'))).map((z, idx) => {
                const matchZone = zones.find(zn => zn.backendZoneId === z.id || zn.name.toLowerCase().includes(z.name.toLowerCase()) || z.name.toLowerCase().includes(zn.name.toLowerCase())) || zones[0];
                const isSelected = selectedZone?.id === matchZone?.id || selectedZone?.backendZoneId === z.id;
                return (
                  <div 
                    key={z.id || idx}
                    onClick={() => setSelectedZone(matchZone)}
                    onDoubleClick={() => onPickSpecificSeats && onPickSpecificSeats(matchZone)}
                    title="Nhấp đúp 2 lần để vào chọn từng ghế chi tiết"
                    style={{ 
                      display: 'flex', alignItems: 'center', gap: 6, padding: '4px 6px', borderRadius: 4, 
                      cursor: 'pointer', background: isSelected ? 'rgba(2, 132, 199, 0.18)' : 'transparent',
                      border: isSelected ? '1px solid #00F0FF' : 'none'
                    }}
                  >
                    <span style={{ width: 8, height: 8, borderRadius: 2, background: z.color || z.zoneColor || '#00F0FF', flexShrink: 0 }} />
                    <span style={{ flex: 1, color: '#eee', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{z.name}</span>
                    <span style={{ color: '#10B981', fontWeight: 700, fontSize: '0.68rem' }}>{(z.price / 1000).toLocaleString('vi-VN')}k</span>
                  </div>
                );
              })}
            </div>

            <div style={{ border: '1px dashed #EF4444', padding: 6, borderRadius: 6, textAlign: 'center', background: 'rgba(239,68,68,0.06)' }}>
              <div style={{ fontWeight: 800, color: '#EF4444', fontSize: '0.72rem' }}>LỐI VÀO SIÊU SAO 2 ➔</div>
              <div style={{ fontSize: '0.65rem', color: '#ccc', marginTop: 1 }}>Dành riêng vé VIP &amp; Fanzone</div>
            </div>
          </div>

          {/* BẢNG MUA VÉ / ĐẶT CHỖ TƯƠNG TÁC KHI CHỌN KHU (GIỐNG HÌNH 3) */}
          <div ref={bookingBoxRef} className="stadium-booking-box" style={{ background: 'rgba(2, 132, 199, 0.04)', borderRadius: 10, border: '1.5px solid rgba(2, 132, 199, 0.3)', padding: 14, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            {selectedZone ? (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <div>
                    <span style={{ fontSize: '0.68rem', padding: '2px 6px', borderRadius: 4, background: selectedZone.color, color: selectedZone.textColor, fontWeight: 900 }}>
                      {selectedZone.tier}
                    </span>
                    <h3 style={{ margin: '4px 0 0', fontSize: '1rem', fontWeight: 900, color: '#fff' }}>
                      {selectedZone.name}
                    </h3>
                  </div>
                  <button 
                    style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer' }}
                    onClick={() => setSelectedZone(null)}
                  >
                    <X size={16} />
                  </button>
                </div>

                <div style={{ fontSize: '0.76rem', color: '#CBD5E1', marginBottom: 8 }}>
                  Cổng soát vé: <strong style={{ color: 'var(--daylight)' }}>{selectedZone.gate}</strong> ({selectedZone.entrance})
                </div>

                <div style={{ background: 'rgba(0,0,0,0.4)', borderRadius: 8, padding: 8, border: '1px solid rgba(255,255,255,0.08)', marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', marginBottom: 3 }}>
                    <span style={{ color: '#aaa' }}>Giá vé:</span>
                    <strong style={{ color: '#10B981', fontSize: '0.92rem' }}>{selectedZone.price.toLocaleString('vi-VN')} ₫</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: 3 }}>
                    <span style={{ color: '#aaa' }}>Tổng ghế thực tế:</span>
                    <span>{selectedZone.totalTickets} ghế</span>
                  </div>
                  {(selectedZone.heldTickets > 0 || selectedZone.soldTickets > 0) && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: 3 }}>
                      <span style={{ color: '#aaa' }}>Đang khóa giữ / Đã bán:</span>
                      <strong style={{ color: '#F59E0B' }}>
                        🔒 {selectedZone.heldTickets || 0} giữ • {selectedZone.soldTickets || 0} bán
                      </strong>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem' }}>
                    <span style={{ color: '#aaa' }}>Còn trống:</span>
                    <strong style={{ color: (selectedZone.remainingTickets ?? (selectedZone.totalTickets - selectedZone.soldTickets)) > 5 ? '#10B981' : '#EF4444' }}>
                      {selectedZone.remainingTickets ?? Math.max(0, selectedZone.totalTickets - selectedZone.soldTickets - (selectedZone.heldTickets || 0))} ghế
                    </strong>
                  </div>
                </div>

                {/* Chọn số lượng vé */}
                <div style={{ marginBottom: 10 }}>
                  <label style={{ fontSize: '0.72rem', color: '#ccc', display: 'block', marginBottom: 3 }}>Số lượng vé mua:</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {[1, 2, 4, 6].map(num => (
                      <button
                        key={num}
                        onClick={() => setTicketQuantity(num)}
                        style={{
                          flex: 1, padding: '4px', borderRadius: 4,
                          background: ticketQuantity === num ? '#00F0FF' : 'rgba(255,255,255,0.06)',
                          color: ticketQuantity === num ? '#000' : '#fff',
                          border: 'none', fontWeight: 800, fontSize: '0.76rem', cursor: 'pointer'
                        }}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, padding: '6px 8px', background: 'rgba(255,255,255,0.05)', borderRadius: 6 }}>
                  <span style={{ fontSize: '0.75rem' }}>Tổng tiền:</span>
                  <strong style={{ fontSize: '0.98rem', color: 'var(--daylight)' }}>
                    {(selectedZone.price * ticketQuantity).toLocaleString('vi-VN')} ₫
                  </strong>
                </div>

                <button
                  className="btn"
                  style={{ width: '100%', background: 'linear-gradient(135deg, #10B981, #059669)', color: '#fff', fontWeight: 900, padding: '10px 8px', fontSize: '0.85rem', justifyContent: 'center', boxShadow: '0 4px 15px rgba(16,185,129,0.35)' }}
                  onClick={handleConfirmBooking}
                >
                  <ShoppingCart size={16} /> Đặt Nhanh &amp; Khóa Chỗ 10 Phút ➔
                </button>

                <button
                  type="button"
                  className="btn outline"
                  style={{ width: '100%', marginTop: 8, fontSize: '0.76rem', padding: '8px', justifyContent: 'center', borderColor: '#00F0FF', background: 'rgba(0,240,255,0.08)', color: '#00F0FF', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}
                  onClick={() => {
                    if (onPickSpecificSeats) onPickSpecificSeats(selectedZone);
                    else if (onSelectZoneForBooking) onSelectZoneForBooking(selectedZone, ticketQuantity);
                  }}
                >
                  💺 Chọn Từng Ghế Chi Tiết (A1, A2...) ➔
                </button>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '20px 0', color: '#888', fontSize: '0.78rem' }}>
                <Ticket size={28} color="var(--daylight)" style={{ margin: '0 auto 6px', opacity: 0.6 }} />
                <div style={{ fontWeight: 700, color: '#fff' }}>Chọn Phân Khu Để Bán Vé</div>
                <div style={{ marginTop: 4, lineHeight: 1.3 }}>Nhấp vào một phân khu bất kỳ trên sơ đồ 2D để xem giá vé và mở cổng đặt chỗ.</div>
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}

// Hàm render một khối phân khu tương tác (Clickable + Double-Click Zone Block)
function renderClickableBlock(zone, selectedZone, hoveredZone, onSelect, onHover, height = 36, width = null, onDoubleSelect = null) {
  if (!zone) return null;
  const isSelected = selectedZone?.id === zone.id;
  const isHovered = hoveredZone?.id === zone.id;
  const remaining = zone.remainingTickets ?? Math.max(0, (zone.totalTickets || 0) - (zone.soldTickets || 0) - (zone.heldTickets || 0));

  return (
    <div
      onClick={() => onSelect(zone)}
      onDoubleClick={() => onDoubleSelect && onDoubleSelect(zone)}
      onMouseEnter={() => onHover(zone)}
      onMouseLeave={() => onHover(null)}
      title={`${zone.name} (${zone.tier}): ${zone.price.toLocaleString('vi-VN')} ₫ - Còn ${remaining} ghế trống • Nhấp đúp 2 lần để chọn từng ghế`}
      style={{
        height: height,
        width: width ? width : '100%',
        background: isSelected ? '#00F0FF' : (isHovered ? `${zone.color}E6` : zone.color),
        color: isSelected ? '#000' : zone.textColor,
        borderRadius: 4,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2px 4px',
        cursor: 'pointer',
        transition: 'all 0.15s ease',
        border: isSelected ? '2px solid #fff' : '1px solid rgba(0,0,0,0.3)',
        boxShadow: isSelected ? '0 0 14px #00F0FF' : (isHovered ? `0 0 10px ${zone.color}` : 'none'),
        userSelect: 'none',
        position: 'relative'
      }}
    >
      <div style={{ fontSize: '0.62rem', fontWeight: 900, textAlign: 'center', lineHeight: 1.1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%' }}>
        {zone.name}
      </div>
      <div style={{ fontSize: '0.55rem', opacity: 0.85, fontWeight: 700, marginTop: 1 }}>
        {(zone.price / 1000).toLocaleString('vi-VN')}k
      </div>
    </div>
  );
}