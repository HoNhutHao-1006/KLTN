import React, { useState, useMemo } from 'react';
import { 
  Building2, Volume2, Sparkles, Check, CheckCircle2, DollarSign, 
  Users, MapPin, Star, ShieldCheck, ArrowRight, Zap, X, Filter,
  Clock, Award, Layers, HelpCircle
} from 'lucide-react';
import { LUMINA_BANK_CONFIG } from '../partner/partnerPricingEngine';

// Danh mục NCC Địa Điểm thực tế & Báo giá chào thầu
export const SUPPLIER_VENUES = [
  {
    id: 'V-01',
    name: 'Sân Vận Động Quân Khu 7 (Tân Bình)',
    supplier: 'Ban Quản Lý SVĐ Quân Khu 7 & Saigon Event Corp',
    category: 'Mặt bằng sân ngoài trời',
    capacity: 25000,
    costPrice: 100000000,
    sellingPrice: 118000000,
    marginRate: 18,
    rating: 4.8,
    reviewsCount: 38,
    status: 'AVAILABLE',
    specs: 'Mặt sân cỏ 105x68m, khán đài A-B có mái che, giàn cẩu âm thanh chịu tải 15 tấn, điện 3 pha 2.000kVA, bãi xe 1.200 ô tô',
    amenities: ['Nguồn điện 3 pha 2000kVA', 'Khán đài có mái che', 'Bãi đỗ 1.200 ô tô', 'Phòng nghệ sĩ VIP riêng', 'Bảo an vòng ngoài có sẵn'],
    setupHours: 24,
    bestFor: 'Đại nhạc hội, Concert quy mô lớn > 3.000 khách'
  },
  {
    id: 'V-02',
    name: 'Nhà Thi Đấu Thể Thao Phú Thọ (Q.11)',
    supplier: 'Trung Tâm Huấn Luyện TDTT Phú Thọ',
    category: 'Nhà thi đấu máy lạnh trong nhà',
    capacity: 8000,
    costPrice: 75000000,
    sellingPrice: 88500000,
    marginRate: 18,
    rating: 4.6,
    reviewsCount: 29,
    status: 'AVAILABLE',
    specs: 'Sàn thi đấu gỗ đa năng 40x70m, máy lạnh trung tâm toàn khán phòng, trần thép cao 18m, tải trọng treo loa 10 tấn, điện 1.500kVA',
    amenities: ['Máy lạnh toàn phần', 'Trần cao 18m treo loa an toàn', 'Phòng thay đồ VIP máy lạnh', 'Cửa bốc dỡ container thuận tiện'],
    setupHours: 16,
    bestFor: 'Fan meeting, Concert trong nhà, Lễ trao giải'
  },
  {
    id: 'V-03',
    name: 'Khu Đô Thị Sala - Công Viên Sala Park (Đại Lộ Mai Chí Thọ, Q.2)',
    supplier: 'Công Ty CP Đầu Tư Địa Ốc Đại Quang Minh',
    category: 'Quảng trường sự kiện ngoài trời ven sông',
    capacity: 10000,
    costPrice: 85000000,
    sellingPrice: 100300000,
    marginRate: 18,
    rating: 4.9,
    reviewsCount: 42,
    status: 'AVAILABLE',
    specs: 'Mặt bằng quảng trường đá hoa cương 12.000m², view Landmark 81 ven sông thoáng đãng, phân luồng khán giả dễ dàng, điện dự phòng 2 máy 500kVA',
    amenities: ['Cảnh quan mở ven sông thoáng mát', 'Điểm check-in biểu tượng', 'Hạ tầng giao thông đại lộ', 'Bãi đỗ xe không giới hạn'],
    setupHours: 20,
    bestFor: 'Lễ hội âm nhạc EDM, Countdown, Fan meeting ngoài trời'
  },
  {
    id: 'V-04',
    name: 'Trung Tâm Hội Chợ & Triển Lãm Sài Gòn (SECC - Q.7)',
    supplier: 'Công Ty CP Hội Chợ & Triển Lãm Sài Gòn (SECC)',
    category: 'Trung tâm triển lãm tiêu chuẩn quốc tế',
    capacity: 15000,
    costPrice: 80000000,
    sellingPrice: 94400000,
    marginRate: 18,
    rating: 4.7,
    reviewsCount: 51,
    status: 'AVAILABLE',
    specs: 'Sảnh triển lãm không cột Hall A+B diện tích 9.000m², nền chịu tải 5 tấn/m², điều hòa trung tâm công suất lớn, cách âm đạt chuẩn quốc tế',
    amenities: ['Sảnh không cột tầm nhìn thoáng', 'Cách âm tiêu chuẩn âm học', 'Hệ thống PCCC tự động', 'Hầm xe thông minh'],
    setupHours: 18,
    bestFor: 'Concert quốc tế, Hội nghị thượng đỉnh, Triển lãm âm nhạc'
  },
  {
    id: 'V-05',
    name: 'Sân Khấu Ca Nhạc Lan Anh (Cách Mạng Tháng 8, Q.10)',
    supplier: 'Trung Tâm Văn Hóa Thể Thao Lan Anh',
    category: 'Sân khấu biểu diễn ca nhạc',
    capacity: 3500,
    costPrice: 50000000,
    sellingPrice: 59000000,
    marginRate: 18,
    rating: 4.5,
    reviewsCount: 24,
    status: 'AVAILABLE',
    specs: 'Khán phòng hình bán nguyệt dốc thoải chuẩn acoustics, sân khấu cố định 16x12m, hệ thống ghế ngồi đánh số sẵn, âm thanh vòm sẵn có',
    amenities: ['Ghế ngồi dốc thoải khán giả', 'Sân khấu có sẵn không cần dựng', 'Vị trí đắc địa trung tâm', 'Phòng trang điểm nghệ sĩ'],
    setupHours: 12,
    bestFor: 'Liveshow ca sĩ, Minishow, Họp mặt fan quy mô vừa'
  },
  {
    id: 'V-06',
    name: 'GEM Center (Grand Ballroom - Nguyễn Bỉnh Khiêm, Q.1)',
    supplier: 'Tập Đoàn PQC Hospitality',
    category: 'Trung tâm sự kiện cao cấp 5 sao',
    capacity: 2000,
    costPrice: 120000000,
    sellingPrice: 141600000,
    marginRate: 18,
    rating: 4.9,
    reviewsCount: 65,
    status: 'AVAILABLE',
    specs: 'Grand Ballroom trần gỗ cao 9m, hệ thống móc treo chịu lực 140 tấn, âm thanh Bose/D&B tích hợp sẵn, F&B chuẩn nhà hàng 5 sao quốc tế',
    amenities: ['Dịch vụ 5 sao chuẩn quốc tế', 'Trần treo tải trọng lớn 140 tấn', 'Thang máy ô tô lên tận sảnh', 'Khu VIP Lounge sang trọng'],
    setupHours: 10,
    bestFor: 'Đêm tiệc tri ân VIP, Gala Dinner & Minishow cao cấp'
  }
];

// Danh mục NCC Thiết Bị & Kỹ Thuật AV
export const SUPPLIER_EQUIPMENTS = [
  // 1. Nhóm Âm thanh Line Array
  {
    id: 'EQ-SOUND-01',
    group: 'SOUND',
    groupName: 'Âm Thanh Line Array',
    name: 'Hệ thống Line Array JBL VTX A12 (16 Tops + 8 Subs kép + FOH Digico SD12)',
    supplier: 'Công Ty TNHH Âm Thanh Ánh Sáng Pro Sound Vietnam',
    costPrice: 65000000,
    sellingPrice: 76700000,
    rating: 4.9,
    specs: '16 module JBL VTX A12 kép 12 inch, 8 Sub kép G28, Bàn FOH Digico SD12 72 kênh, In-ear Shure PSM1000',
    includedCrew: '04 Kỹ sư âm thanh FOH/Monitor trực tiếp vận hành xuyên suốt',
    setupHours: 6
  },
  {
    id: 'EQ-SOUND-02',
    group: 'SOUND',
    groupName: 'Âm Thanh Line Array',
    name: 'Full Concert Rig D&B Audiotechnik J-Series (24 Tops + 12 Subs B22 + Yamaha RIVAGE PM7)',
    supplier: 'Tân Triều Audio Solutions Corp',
    costPrice: 85000000,
    sellingPrice: 100300000,
    rating: 4.95,
    specs: 'd&b J8/J12, Subwoofer B22 cardioid, Mixer Yamaha RIVAGE PM7, Micro Sennheiser Digital 6000',
    includedCrew: '05 Chuyên gia âm thanh Sound Designer & System Engineer',
    setupHours: 8
  },
  {
    id: 'EQ-SOUND-03',
    group: 'SOUND',
    groupName: 'Âm Thanh Line Array',
    name: 'Gói Line Array RCF TTL55-A (12 Tops + 6 Subs + Bàn Mixer Yamaha CL5)',
    supplier: 'Saigon Stage & Sound Services',
    costPrice: 45000000,
    sellingPrice: 53100000,
    rating: 4.6,
    specs: '12 Active Line Array RCF TTL55-A, 6 Sub TTS56-A, Mixer Yamaha CL5 + Rio3224-D, 8 monitor sàn d&b',
    includedCrew: '03 Kỹ thuật viên âm thanh hiện trường',
    setupHours: 5
  },

  // 2. Nhóm Màn hình LED & Visual
  {
    id: 'EQ-LED-01',
    group: 'LED',
    groupName: 'Màn Hình LED & Visual',
    name: 'Màn hình LED P2.5 Indoor Ultra HD 36m² (12m x 3m) + Bộ xử lý Novastar H9',
    supplier: 'Công Ty CP Công Nghệ Trình Chiếu VietShow LED',
    costPrice: 42000000,
    sellingPrice: 49560000,
    rating: 4.8,
    specs: 'Cabinet nhôm đúc siêu nhẹ, độ phân giải 4K, tần số quét 3.840Hz chống sọc khi ghi hình, Novastar H9',
    includedCrew: '02 Kỹ sư visual motion + 01 Kỹ thuật viên bảo trì LED',
    setupHours: 5
  },
  {
    id: 'EQ-LED-02',
    group: 'LED',
    groupName: 'Màn Hình LED & Visual',
    name: 'Màn LED P3 Outdoor Chống Nước IP65 48m² (16m x 3m) + Visual Mapping 3D',
    supplier: 'Dragon Visual Tech Vietnam',
    costPrice: 46000000,
    sellingPrice: 54280000,
    rating: 4.75,
    specs: 'Độ sáng 5.500 nits hiển thị rõ dưới trời nắng, chuẩn chống nước IP65, máy chủ Resolume Arena 7',
    includedCrew: '03 Nhân sự kỹ thuật thi công và điều khiển visual',
    setupHours: 6
  },
  {
    id: 'EQ-LED-03',
    group: 'LED',
    groupName: 'Màn Hình LED & Visual',
    name: 'Sân Khấu Màn LED Cong Panorama P2.0 Siêu Nét 64m² (18m x 3.5m) + Server Disguise d3',
    supplier: 'Apex Visual & Projection Media',
    costPrice: 72000000,
    sellingPrice: 84960000,
    rating: 4.9,
    specs: 'LED cong viền vô cực P2.0 công nghệ GOB chống va đập, Media server Disguise vx4 xử lý AR/xR realtime',
    includedCrew: '04 Chuyên viên Visual Designer & Media Operator',
    setupHours: 8
  },

  // 3. Nhóm Ánh sáng biểu diễn
  {
    id: 'EQ-LIGHT-01',
    group: 'LIGHT',
    groupName: 'Ánh Sáng Biểu Diễn',
    name: 'Gói Ánh Sáng 32 Moving Beam 450W + 24 Par LED RGBW + 4 Laser 10W + GrandMA2',
    supplier: 'Hào Quang Stage Lighting Co.',
    costPrice: 38000000,
    sellingPrice: 44840000,
    rating: 4.85,
    specs: '32 Đèn Beam 450W bóng Osram, 24 Par LED 54x3W, 8 Blinder COB, 4 Laser RGB 10W, Bàn GrandMA2',
    includedCrew: '01 Light Jockey (LJ) lập trình show + 02 Phụ tá kỹ thuật',
    setupHours: 6
  },
  {
    id: 'EQ-LIGHT-02',
    group: 'LIGHT',
    groupName: 'Ánh Sáng Biểu Diễn',
    name: 'Gói Ánh Sáng Mega Concert: 64 Moving Beam + 32 Profile Framing + 6 Laser 30W + Khói CO2',
    supplier: 'SmartStage Lighting International',
    costPrice: 62000000,
    sellingPrice: 73160000,
    rating: 4.95,
    specs: '64 Moving Beam Clay Paky, 32 Đèn Profile cắt tia, 6 Cột Laser 30W, 8 Phun khói CO2, Bàn GrandMA3',
    includedCrew: '02 Lighting Designer chuyên nghiệp + 04 Nhân sự vận hành',
    setupHours: 8
  },

  // 4. Nhóm Sân khấu & Khung Truss
  {
    id: 'EQ-STAGE-01',
    group: 'STAGE',
    groupName: 'Sân Khấu & Khung Truss',
    name: 'Khung Truss Nhôm Đúc Hợp Kim T6082 16x12m + Sân Khấu Kháng Nước Cao 1.5m',
    supplier: 'Công Ty Cổ Phần Giàn Không Gian Hưng Phát',
    costPrice: 35000000,
    sellingPrice: 41300000,
    rating: 4.8,
    specs: 'Khung nhôm đúc chịu tải trọng treo loa 12 tấn, mái bạt Tarpaulin chống mưa, sàn ván ép chống trượt',
    includedCrew: 'Đội thi công 10 thợ cơ khí lành nghề có chứng chỉ an toàn',
    setupHours: 10
  },
  {
    id: 'EQ-STAGE-02',
    group: 'STAGE',
    groupName: 'Sân Khấu & Khung Truss',
    name: 'Sân Khấu Biểu Diễn 3D Đa Tầng 20x14m + Catwalk Chữ T 12m + Hàng Rào Mojo Barricade',
    supplier: 'VietTruss Heavy Rigging Vietnam',
    costPrice: 52000000,
    sellingPrice: 61360000,
    rating: 4.9,
    specs: 'Sân khấu chính 20x14m cao 1.8m, catwalk chữ T 12m, 150m hàng rào Mojo Barricade chống tràn',
    includedCrew: 'Đội thi công rigging 15 nhân sự + Kỹ sư kết cấu giám sát',
    setupHours: 14
  }
];

export default function SupplierQuoteCompareModal({
  isOpen,
  onClose,
  activeProposal,
  currentPreliminaryPlan,
  currentQuotationPlans,
  onApplySelection
}) {
  const [activeTab, setActiveTab] = useState('VENUES'); // 'VENUES' | 'EQUIPMENTS' | 'MATRIX'
  
  // Lựa chọn hiện tại (mặc định chọn phương án phù hợp ban đầu)
  const [selectedVenueId, setSelectedVenueId] = useState(() => {
    const loc = (activeProposal?.expectedLocation || activeProposal?.location || '').toLowerCase();
    if (loc.includes('quân khu 7') || loc.includes('tân bình')) return 'V-01';
    if (loc.includes('phú thọ') || loc.includes('quận 11')) return 'V-02';
    if (loc.includes('sala') || loc.includes('quận 2')) return 'V-03';
    if (loc.includes('secc') || loc.includes('quận 7')) return 'V-04';
    if (loc.includes('lan anh') || loc.includes('quận 10')) return 'V-05';
    if (loc.includes('gem') || loc.includes('quận 1')) return 'V-06';
    return 'V-03'; // Mặc định Sala Park
  });

  const [selectedEquipments, setSelectedEquipments] = useState({
    SOUND: 'EQ-SOUND-01',
    LED: 'EQ-LED-01',
    LIGHT: 'EQ-LIGHT-01',
    STAGE: 'EQ-STAGE-01'
  });

  const formatMoney = (v) => Number(v || 0).toLocaleString('vi-VN') + ' ₫';

  // Thông tin đối tượng đang chọn
  const chosenVenue = useMemo(() => {
    return SUPPLIER_VENUES.find(v => v.id === selectedVenueId) || SUPPLIER_VENUES[0];
  }, [selectedVenueId]);

  const chosenSound = useMemo(() => {
    return SUPPLIER_EQUIPMENTS.find(e => e.id === selectedEquipments.SOUND) || SUPPLIER_EQUIPMENTS[0];
  }, [selectedEquipments.SOUND]);

  const chosenLED = useMemo(() => {
    return SUPPLIER_EQUIPMENTS.find(e => e.id === selectedEquipments.LED) || SUPPLIER_EQUIPMENTS[3];
  }, [selectedEquipments.LED]);

  const chosenLight = useMemo(() => {
    return SUPPLIER_EQUIPMENTS.find(e => e.id === selectedEquipments.LIGHT) || SUPPLIER_EQUIPMENTS[6];
  }, [selectedEquipments.LIGHT]);

  const chosenStage = useMemo(() => {
    return SUPPLIER_EQUIPMENTS.find(e => e.id === selectedEquipments.STAGE) || SUPPLIER_EQUIPMENTS[8];
  }, [selectedEquipments.STAGE]);

  // Tổng hợp chi phí lựa chọn
  const totalCostPrice = useMemo(() => {
    return chosenVenue.costPrice + chosenSound.costPrice + chosenLED.costPrice + chosenLight.costPrice + chosenStage.costPrice;
  }, [chosenVenue, chosenSound, chosenLED, chosenLight, chosenStage]);

  const totalSellingPrice = useMemo(() => {
    return chosenVenue.sellingPrice + chosenSound.sellingPrice + chosenLED.sellingPrice + chosenLight.sellingPrice + chosenStage.sellingPrice;
  }, [chosenVenue, chosenSound, chosenLED, chosenLight, chosenStage]);

  const eventTitle = 
    activeProposal?.title || 
    activeProposal?.name || 
    activeProposal?.eventName || 
    (activeProposal?.clientName ? `${activeProposal.eventType || 'Sự kiện'} - ${activeProposal.clientName}` : '') ||
    activeProposal?.eventType ||
    currentPreliminaryPlan?.title || 
    currentPreliminaryPlan?.eventTitle || 
    (currentPreliminaryPlan?.concept ? currentPreliminaryPlan.concept.replace(/^Kế hoạch sơ bộ tổ chức\s*/i, '').split(' quy mô')[0] : '') ||
    'Sự kiện đối tác Lumina';

  const partnerBudget = Number(activeProposal?.budget || activeProposal?.desiredBudget || currentQuotationPlans?.targetBudget || 350000000);
  const guestCount = Number(activeProposal?.guestCount || activeProposal?.expectedScale || currentPreliminaryPlan?.guestCount || 500);
  const eventDate = activeProposal?.expectedDate || activeProposal?.targetDate || activeProposal?.date || currentPreliminaryPlan?.targetDate || '2027-01-26';

  // Thực hiện áp dụng vào Kế hoạch sơ bộ & 3 Phương án báo giá
  const handleApplyToPlanAndQuotes = () => {
    // 1. Cập nhật Kế hoạch sơ bộ
    const updatedPlan = {
      ...(currentPreliminaryPlan || {}),
      location: chosenVenue.name,
      venueLayout: `${chosenVenue.name}. ${chosenVenue.specs}. Tiện ích: ${chosenVenue.amenities.join(', ')}. Đơn vị quản lý / NCC: ${chosenVenue.supplier}.`,
      technicalConfig: `Cấu hình AV & Kỹ thuật sân khấu chọn từ NCC:\n• Âm thanh: ${chosenSound.name} (NCC: ${chosenSound.supplier})\n• Màn hình LED: ${chosenLED.name} (NCC: ${chosenLED.supplier})\n• Ánh sáng: ${chosenLight.name} (NCC: ${chosenLight.supplier})\n• Sân khấu & Khung: ${chosenStage.name} (NCC: ${chosenStage.supplier})\nĐội ngũ kỹ sư NCC túc trực và vận hành kỹ thuật trực tiếp.`,
      targetDate: activeProposal?.expectedDate || currentPreliminaryPlan?.targetDate || '2027-01-26',
      guestCount: guestCount,
      eventType: activeProposal?.eventType || currentPreliminaryPlan?.eventType || 'PUBLIC'
    };

    // 2. Cập nhật bảng bóc tách 3 phương án báo giá
    // Gói Standard khớp đúng 100% các lựa chọn NCC
    // Gói Basic tối ưu bớt (-15% địa điểm, -25% cấu hình AV)
    // Gói Premium nâng cấp (+25% địa điểm thuê thêm ngày setup, +30% AV)
    const baseQuotation = currentQuotationPlans?.plans || {};

    const buildPlanItems = (multiplierVenue, multiplierAV, planName) => {
      const vPrice = Math.round((chosenVenue.sellingPrice * multiplierVenue) / 100000) * 100000;
      const soundPrice = Math.round((chosenSound.sellingPrice * multiplierAV) / 100000) * 100000;
      const ledPrice = Math.round((chosenLED.sellingPrice * multiplierAV) / 100000) * 100000;
      const lightPrice = Math.round((chosenLight.sellingPrice * multiplierAV) / 100000) * 100000;
      const stagePrice = Math.round((chosenStage.sellingPrice * multiplierAV) / 100000) * 100000;
      const secPrice = Math.round((20000000 * multiplierAV) / 100000) * 100000;
      const ticketPrice = guestCount * 30000;

      const items = [
        {
          category: 'Mặt Bằng & Địa Điểm',
          name: `Thuê ${chosenVenue.name} (${chosenVenue.category})`,
          unitPrice: vPrice,
          qty: 1,
          total: vPrice,
          desc: `Mặt bằng tiêu chuẩn cho ${guestCount} khách, bàn giao ${chosenVenue.setupHours}h trước sự kiện`
        },
        {
          category: 'Âm Thanh & Kỹ Thuật FOH',
          name: chosenSound.name,
          unitPrice: soundPrice,
          qty: 1,
          total: soundPrice,
          desc: chosenSound.specs
        },
        {
          category: 'Màn Hình LED & Visual',
          name: chosenLED.name,
          unitPrice: ledPrice,
          qty: 1,
          total: ledPrice,
          desc: chosenLED.specs
        },
        {
          category: 'Hệ Thống Ánh Sáng Biểu Diễn',
          name: chosenLight.name,
          unitPrice: lightPrice,
          qty: 1,
          total: lightPrice,
          desc: chosenLight.specs
        },
        {
          category: 'Sân Khấu & Khung Giàn Truss',
          name: chosenStage.name,
          unitPrice: stagePrice,
          qty: 1,
          total: stagePrice,
          desc: chosenStage.specs
        },
        {
          category: 'An Ninh & Phân Luồng Barricade',
          name: 'Hàng rào an ninh phân luồng khán giả + Đội bảo an cơ động',
          unitPrice: secPrice,
          qty: 1,
          total: secPrice,
          desc: 'Đảm bảo kiểm soát an ninh 3 lớp khu vực cổng và fanzone'
        },
        {
          category: 'Hạ Tầng Bán Vé & Kiểm Soát Cổng QR',
          name: 'Hệ thống soát vé mã QR tốc độ cao (0.5s/vé) + Cổng phân luồng',
          unitPrice: 30000,
          qty: guestCount,
          total: ticketPrice,
          desc: `Kiểm soát vé vào cửa tự động cho ${guestCount} khách`
        }
      ];

      const subtotal = items.reduce((acc, it) => acc + it.total, 0);
      const vatAmount = Math.round(subtotal * LUMINA_BANK_CONFIG.vatRate);
      const grandTotal = subtotal + vatAmount;

      return {
        items,
        total: subtotal,
        subtotal,
        vatAmount,
        grandTotal,
        diff: subtotal - partnerBudget
      };
    };

    const basicCalculated = buildPlanItems(0.85, 0.75, 'Cơ Bản');
    const standardCalculated = buildPlanItems(1.0, 1.0, 'Tiêu Chuẩn');
    const premiumCalculated = buildPlanItems(1.25, 1.35, 'Cao Cấp');

    const updatedQuotationPlans = {
      ...(currentQuotationPlans || {}),
      partnerBudget,
      eventTitle: activeProposal?.title || 'Sự kiện âm nhạc',
      expectedLocation: chosenVenue.name,
      guestCount,
      pricingMethod: 'SUPPLIER_COMPARISON_PRICING',
      preliminaryPlan: updatedPlan,
      plans: {
        BASIC: {
          ...(baseQuotation.BASIC || {}),
          ...basicCalculated,
          name: 'Phương Án 1: Cơ Bản (Tiết Kiệm)',
          tag: 'TỐI ƯU CHI PHÍ',
          color: '#0284C7',
          summary: `Tối ưu ngân sách tại ${chosenVenue.name}, hệ thống Line Array & Màn LED gọn gàng chuẩn âm nhạc.`
        },
        STANDARD: {
          ...(baseQuotation.STANDARD || {}),
          ...standardCalculated,
          name: 'Phương Án 2: Tiêu Chuẩn (Khuyên Dùng)',
          tag: 'CÂN BẰNG HIỆU QUẢ',
          color: '#D97706',
          summary: `Khớp đúng báo giá chọn lọc từ NCC ${chosenVenue.supplier} và hệ thống AV hàng đầu.`
        },
        PREMIUM: {
          ...(baseQuotation.PREMIUM || {}),
          ...premiumCalculated,
          name: 'Phương Án 3: Cao Cấp (VIP Experience)',
          tag: 'TRẢI NGHIỆM ĐỈNH CAO',
          color: '#7C3AED',
          summary: `Không gian VIP mở rộng tại ${chosenVenue.name}, full hiệu ứng laser công suất lớn và visual 3D.`
        }
      }
    };

    onApplySelection(chosenVenue, { sound: chosenSound, led: chosenLED, lighting: chosenLight, stage: chosenStage }, updatedPlan, updatedQuotationPlans);
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose} style={{ zIndex: 20000 }}>
      <div 
        className="modal-content" 
        onClick={e => e.stopPropagation()} 
        style={{ 
          maxWidth: 1050, 
          width: '95%', 
          maxHeight: '92vh', 
          overflowY: 'auto', 
          padding: 24,
          borderRadius: 16,
          background: 'var(--ground)',
          border: '1.5px solid var(--border-default)',
          color: 'var(--text-body)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)'
        }}
      >
        {/* Header Modal */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-subtle)', paddingBottom: 14, marginBottom: 16 }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--daylight)', fontSize: '0.8rem', fontWeight: 800, textTransform: 'uppercase', marginBottom: 4 }}>
              <Building2 size={16} /> Công Cụ Khảo Sát &amp; So Sánh Báo Giá NCC (Bước 3 Nghiệp Vụ)
            </div>
            <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 900, color: 'var(--text-headline)' }}>
              So Sánh Báo Giá Nhà Cung Cấp: Địa Điểm &amp; Thiết Bị Sự Kiện
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Đối soát giá vốn NCC, sức chứa và tiện ích để lựa chọn phương án tối ưu trước khi lập Kế hoạch sơ bộ &amp; phát hành 3 phương án báo giá cho đối tác.
            </p>
          </div>
          <button 
            type="button" 
            onClick={onClose} 
            style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', padding: 6 }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Thanh tóm tắt yêu cầu khách hàng */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, background: 'var(--raised)', padding: 12, borderRadius: 10, border: '1px solid var(--border-subtle)', marginBottom: 16, fontSize: '0.82rem' }}>
          <div>📌 Sự kiện: <strong style={{ color: 'var(--text-headline)' }}>{eventTitle}</strong></div>
          <div>👥 Quy mô: <strong style={{ color: 'var(--daylight)' }}>{guestCount.toLocaleString('vi-VN')} người</strong></div>
          <div>💰 Ngân sách mong đợi: <strong style={{ color: '#10B981' }}>{formatMoney(partnerBudget)}</strong></div>
          <div>📅 Ngày diễn: <strong style={{ color: 'var(--spotlight)' }}>{eventDate}</strong></div>
        </div>

        {/* Tabs chuyển đổi so sánh */}
        <div style={{ display: 'flex', gap: 10, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 10, marginBottom: 16 }}>
          <button
            type="button"
            className="btn"
            style={{
              padding: '8px 16px',
              fontSize: '0.85rem',
              fontWeight: 800,
              background: activeTab === 'VENUES' ? 'var(--daylight)' : 'transparent',
              color: activeTab === 'VENUES' ? '#FFFFFF' : 'var(--text-secondary)',
              border: activeTab === 'VENUES' ? 'none' : '1px solid var(--border-subtle)'
            }}
            onClick={() => setActiveTab('VENUES')}
          >
            🏛️ 1. So Sánh Báo Giá Địa Điểm ({SUPPLIER_VENUES.length} NCC)
          </button>
          <button
            type="button"
            className="btn"
            style={{
              padding: '8px 16px',
              fontSize: '0.85rem',
              fontWeight: 800,
              background: activeTab === 'EQUIPMENTS' ? 'var(--daylight)' : 'transparent',
              color: activeTab === 'EQUIPMENTS' ? '#FFFFFF' : 'var(--text-secondary)',
              border: activeTab === 'EQUIPMENTS' ? 'none' : '1px solid var(--border-subtle)'
            }}
            onClick={() => setActiveTab('EQUIPMENTS')}
          >
            🔊 2. So Sánh Báo Giá Thiết Bị &amp; AV ({SUPPLIER_EQUIPMENTS.length} Gói)
          </button>
          <button
            type="button"
            className="btn"
            style={{
              padding: '8px 16px',
              fontSize: '0.85rem',
              fontWeight: 800,
              background: activeTab === 'MATRIX' ? 'var(--daylight)' : 'transparent',
              color: activeTab === 'MATRIX' ? '#FFFFFF' : 'var(--text-secondary)',
              border: activeTab === 'MATRIX' ? 'none' : '1px solid var(--border-subtle)'
            }}
            onClick={() => setActiveTab('MATRIX')}
          >
            ⚡ 3. Ma Trận Đối Trọng Chi Phí &amp; Áp Dụng
          </button>
        </div>

        {/* ══ TAB 1: SO SÁNH BÁO GIÁ ĐỊA ĐIỂM (VENUES) ══ */}
        {activeTab === 'VENUES' && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 14 }}>
              {SUPPLIER_VENUES.map(v => {
                const isSelected = selectedVenueId === v.id;
                const isCapacitySufficient = v.capacity >= guestCount;
                return (
                  <div 
                    key={v.id}
                    style={{
                      padding: 16,
                      borderRadius: 12,
                      background: isSelected ? 'var(--daylight-soft)' : 'var(--raised)',
                      border: isSelected ? '2px solid var(--daylight)' : '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      position: 'relative'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                        <span className="badge outline" style={{ fontSize: '0.72rem', borderColor: 'var(--border-default)', color: 'var(--text-secondary)' }}>
                          {v.category}
                        </span>
                        {isSelected ? (
                          <span className="badge success" style={{ fontSize: '0.74rem', fontWeight: 800 }}>
                            <Check size={12} /> ĐÃ CHỌN
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.75rem', color: '#F59E0B', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 3 }}>
                            <Star size={13} fill="#F59E0B" /> {v.rating} ({v.reviewsCount})
                          </span>
                        )}
                      </div>

                      <h4 style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 800, color: 'var(--text-headline)' }}>
                        {v.name}
                      </h4>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 10 }}>
                        🏢 NCC / Đơn vị quản lý: <strong>{v.supplier}</strong>
                      </div>

                      {/* Thông số sức chứa & giá chào */}
                      <div style={{ background: 'var(--ground)', padding: 10, borderRadius: 8, border: '1px solid var(--border-subtle)', marginBottom: 10 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: '0.8rem' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>Sức chứa tối đa:</span>
                          <strong style={{ color: isCapacitySufficient ? '#10B981' : '#EF4444' }}>
                            {v.capacity.toLocaleString('vi-VN')} người {isCapacitySufficient ? '✓ Đạt' : '⚠️ Thiếu tải'}
                          </strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: '0.8rem' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>Giá vốn NCC chào:</span>
                          <strong style={{ color: 'var(--text-headline)' }}>{formatMoney(v.costPrice)}/ngày</strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', borderTop: '1px dashed var(--border-subtle)', paddingTop: 4, marginTop: 4 }}>
                          <span style={{ color: 'var(--spotlight)', fontWeight: 700 }}>Giá chào khách (+18%):</span>
                          <strong style={{ color: 'var(--spotlight)', fontSize: '0.95rem' }}>{formatMoney(v.sellingPrice)}</strong>
                        </div>
                      </div>

                      <div style={{ fontSize: '0.78rem', color: 'var(--text-body)', lineHeight: 1.45, marginBottom: 10 }}>
                        {v.specs}
                      </div>

                      {/* Tiện ích */}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 12 }}>
                        {v.amenities.map((a, i) => (
                          <span key={i} style={{ fontSize: '0.68rem', padding: '2px 6px', background: 'var(--ground)', borderRadius: 4, border: '1px solid var(--border-subtle)', color: 'var(--text-secondary)' }}>
                            ✓ {a}
                          </span>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn"
                      style={{
                        width: '100%',
                        fontSize: '0.82rem',
                        fontWeight: 800,
                        padding: '8px',
                        background: isSelected ? 'var(--daylight)' : 'var(--raised)',
                        color: isSelected ? '#FFFFFF' : 'var(--text-headline)',
                        border: isSelected ? 'none' : '1px solid var(--border-default)'
                      }}
                      onClick={() => setSelectedVenueId(v.id)}
                    >
                      {isSelected ? '✓ Đã Chọn Địa Điểm Này' : '👉 Chọn Địa Điểm Này'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ══ TAB 2: SO SÁNH BÁO GIÁ THIẾT BỊ & AV ══ */}
        {activeTab === 'EQUIPMENTS' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {['SOUND', 'LED', 'LIGHT', 'STAGE'].map(grpKey => {
              const grpItems = SUPPLIER_EQUIPMENTS.filter(e => e.group === grpKey);
              const groupTitle = grpItems[0]?.groupName || grpKey;
              return (
                <div key={grpKey} style={{ background: 'var(--raised)', padding: 16, borderRadius: 12, border: '1px solid var(--border-subtle)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                    <Volume2 size={16} color="var(--spotlight)" />
                    <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-headline)' }}>
                      Hạng Mục: {groupTitle} ({grpItems.length} Nhà Cung Cấp Chào Thầu)
                    </h3>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 12 }}>
                    {grpItems.map(item => {
                      const isSelected = selectedEquipments[grpKey] === item.id;
                      return (
                        <div 
                          key={item.id}
                          style={{
                            padding: 14,
                            borderRadius: 10,
                            background: isSelected ? 'var(--daylight-soft)' : 'var(--ground)',
                            border: isSelected ? '2px solid var(--daylight)' : '1px solid var(--border-subtle)',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between'
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                              <span style={{ fontSize: '0.72rem', color: '#F59E0B', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 3 }}>
                                <Star size={12} fill="#F59E0B" /> {item.rating}
                              </span>
                              {isSelected && (
                                <span className="badge success" style={{ fontSize: '0.72rem', fontWeight: 800 }}>
                                  <Check size={11} /> ĐÃ CHỌN
                                </span>
                              )}
                            </div>

                            <h5 style={{ margin: '0 0 4px', fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-headline)' }}>
                              {item.name}
                            </h5>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: 8 }}>
                              🏢 NCC: <strong>{item.supplier}</strong>
                            </div>

                            <div style={{ background: 'var(--raised)', padding: 8, borderRadius: 6, marginBottom: 8, fontSize: '0.78rem' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Giá vốn NCC:</span>
                                <strong style={{ color: 'var(--text-headline)' }}>{formatMoney(item.costPrice)}</strong>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--spotlight)', fontWeight: 700 }}>
                                <span>Giá chào khách (+18%):</span>
                                <strong>{formatMoney(item.sellingPrice)}</strong>
                              </div>
                            </div>

                            <div style={{ fontSize: '0.75rem', color: 'var(--text-body)', lineHeight: 1.4, marginBottom: 6 }}>
                              <strong>Kỹ thuật:</strong> {item.specs}
                            </div>
                            <div style={{ fontSize: '0.73rem', color: '#10B981', marginBottom: 10 }}>
                              ✓ {item.includedCrew}
                            </div>
                          </div>

                          <button
                            type="button"
                            className="btn"
                            style={{
                              width: '100%',
                              fontSize: '0.78rem',
                              fontWeight: 800,
                              padding: '6px',
                              background: isSelected ? 'var(--daylight)' : 'var(--raised)',
                              color: isSelected ? '#FFFFFF' : 'var(--text-headline)',
                              border: isSelected ? 'none' : '1px solid var(--border-default)'
                            }}
                            onClick={() => setSelectedEquipments({ ...selectedEquipments, [grpKey]: item.id })}
                          >
                            {isSelected ? '✓ Đã Chọn Gói Này' : '👉 Chọn Gói Này'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ══ TAB 3: MA TRẬN ĐỐI TRỌNG CHI PHÍ & ÁP DỤNG ══ */}
        {activeTab === 'MATRIX' && (
          <div>
            <div style={{ background: 'var(--raised)', padding: 18, borderRadius: 12, border: '1px solid var(--border-subtle)', marginBottom: 16 }}>
              <h3 style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 800, color: 'var(--text-headline)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Zap size={18} color="var(--spotlight)" /> Bảng Tổng Hợp Báo Giá NCC Đã Được Lựa Chọn
              </h3>

              <div style={{ overflowX: 'auto', marginBottom: 14 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
                  <thead>
                    <tr>
                      <th style={{ padding: 10, textAlign: 'left' }}>Hạng Mục</th>
                      <th style={{ padding: 10, textAlign: 'left' }}>Phương Án &amp; Nhà Cung Cấp Lựa Chọn</th>
                      <th style={{ padding: 10, textAlign: 'right' }}>Giá Vốn NCC (Internal)</th>
                      <th style={{ padding: 10, textAlign: 'right' }}>Giá Chào Khách (Margin 18%)</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td style={{ padding: 10, fontWeight: 700 }}>🏛️ Mặt Bằng / Địa Điểm</td>
                      <td style={{ padding: 10 }}>
                        <strong>{chosenVenue.name}</strong>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>NCC: {chosenVenue.supplier}</div>
                      </td>
                      <td style={{ padding: 10, textAlign: 'right' }}>{formatMoney(chosenVenue.costPrice)}</td>
                      <td style={{ padding: 10, textAlign: 'right', fontWeight: 800, color: 'var(--spotlight)' }}>{formatMoney(chosenVenue.sellingPrice)}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: 10, fontWeight: 700 }}>🔊 Âm Thanh Line Array</td>
                      <td style={{ padding: 10 }}>
                        <strong>{chosenSound.name}</strong>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>NCC: {chosenSound.supplier}</div>
                      </td>
                      <td style={{ padding: 10, textAlign: 'right' }}>{formatMoney(chosenSound.costPrice)}</td>
                      <td style={{ padding: 10, textAlign: 'right', fontWeight: 800, color: 'var(--spotlight)' }}>{formatMoney(chosenSound.sellingPrice)}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: 10, fontWeight: 700 }}>📺 Màn Hình LED &amp; Visual</td>
                      <td style={{ padding: 10 }}>
                        <strong>{chosenLED.name}</strong>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>NCC: {chosenLED.supplier}</div>
                      </td>
                      <td style={{ padding: 10, textAlign: 'right' }}>{formatMoney(chosenLED.costPrice)}</td>
                      <td style={{ padding: 10, textAlign: 'right', fontWeight: 800, color: 'var(--spotlight)' }}>{formatMoney(chosenLED.sellingPrice)}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: 10, fontWeight: 700 }}>💡 Ánh Sáng Biểu Diễn</td>
                      <td style={{ padding: 10 }}>
                        <strong>{chosenLight.name}</strong>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>NCC: {chosenLight.supplier}</div>
                      </td>
                      <td style={{ padding: 10, textAlign: 'right' }}>{formatMoney(chosenLight.costPrice)}</td>
                      <td style={{ padding: 10, textAlign: 'right', fontWeight: 800, color: 'var(--spotlight)' }}>{formatMoney(chosenLight.sellingPrice)}</td>
                    </tr>
                    <tr>
                      <td style={{ padding: 10, fontWeight: 700 }}>🎪 Sân Khấu &amp; Khung Truss</td>
                      <td style={{ padding: 10 }}>
                        <strong>{chosenStage.name}</strong>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>NCC: {chosenStage.supplier}</div>
                      </td>
                      <td style={{ padding: 10, textAlign: 'right' }}>{formatMoney(chosenStage.costPrice)}</td>
                      <td style={{ padding: 10, textAlign: 'right', fontWeight: 800, color: 'var(--spotlight)' }}>{formatMoney(chosenStage.sellingPrice)}</td>
                    </tr>
                    <tr style={{ background: 'var(--ground)', borderTop: '2px solid var(--border-default)' }}>
                      <td colSpan={2} style={{ padding: 10, fontWeight: 900, color: 'var(--text-headline)', fontSize: '0.9rem' }}>
                        TỔNG CỘNG ĐỊA ĐIỂM &amp; THIẾT BỊ NCC ĐÃ CHỌN (GÓI TIÊU CHUẨN):
                      </td>
                      <td style={{ padding: 10, textAlign: 'right', fontWeight: 800 }}>{formatMoney(totalCostPrice)}</td>
                      <td style={{ padding: 10, textAlign: 'right', fontWeight: 900, color: '#10B981', fontSize: '1.05rem' }}>
                        {formatMoney(totalSellingPrice)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* So sánh với ngân sách đối tác */}
              <div style={{ padding: 12, background: 'var(--ground)', borderRadius: 8, border: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Ngân sách mong đợi đối tác B2B:</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 900, color: 'var(--text-headline)' }}>{formatMoney(partnerBudget)}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Mức độ khả thi tài chính:</div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 800, color: totalSellingPrice <= partnerBudget ? '#10B981' : '#F59E0B' }}>
                    {totalSellingPrice <= partnerBudget ? '✓ Rất Khả Thi (Nằm trong ngân sách)' : `⚠️ Cần Tối Ưu (+${formatMoney(totalSellingPrice - partnerBudget)})`}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Biên lợi nhuận gộp Lumina:</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 900, color: 'var(--daylight)' }}>
                    {formatMoney(totalSellingPrice - totalCostPrice)} (18%)
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer Modal với Nút Áp Dụng */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--border-subtle)', paddingTop: 16, marginTop: 16, flexWrap: 'wrap', gap: 10 }}>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Đang chọn: <strong>{chosenVenue.name}</strong> • AV: <strong>{chosenSound.name.slice(0, 30)}...</strong>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn outline" onClick={onClose} style={{ fontSize: '0.85rem' }}>
              Đóng Lại
            </button>
            <button
              className="btn"
              style={{
                background: 'linear-gradient(135deg, #0284C7, #0369A1)',
                color: '#FFFFFF',
                fontWeight: 900,
                fontSize: '0.88rem',
                padding: '10px 22px',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                boxShadow: '0 4px 16px rgba(2, 132, 199, 0.35)'
              }}
              onClick={handleApplyToPlanAndQuotes}
            >
              <Sparkles size={16} /> 🚀 Áp Dụng Báo Giá NCC Này Vào Kế Hoạch Sơ Bộ &amp; 3 Báo Giá
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
