/**
 * Lumina EMS - Engine Đọc Hiểu Yêu Cầu Sự Kiện & Định Giá Bán Vé (Vietnamese NLP Event Parser)
 * Phạm vi: Chỉ Nhạc Hội & Sự Kiện Bán Vé
 * Tuân thủ múi giờ Asia/Ho_Chi_Minh
 */

import { convertSolarToLunar } from '../../utils/lunarDateUtils';

// ═══════════════════════════════════════════════════════════════
// 1. DỮ LIỆU CẤU HÌNH THEO 5 LOẠI SỰ KIỆN NHẠC HỘI & BÁN VÉ
// ═══════════════════════════════════════════════════════════════
export const EVENT_TYPE_CONFIGS = {
  MUSIC_FESTIVAL: {
    code: 'MUSIC_FESTIVAL',
    name: 'Đại Nhạc Hội (Music Festival)',
    leadDaysMin: 45,
    refPriceMin: 350000,
    refPriceMax: 1200000,
    defaultSeating: 'STAND_SEAT', // Đứng tự do khu Fanzone/GA kết hợp khán đài
    defaultTimeSlot: 'Chiều tối & Đêm (16:00 - 23:00)',
    defaultTechnicalNeeds: ['stage', 'sound', 'lighting', 'led', 'power', 'security', 'teardown'],
    checklistSample: [
      'Khảo sát mặt bằng sân vận động / ngoài trời, sơ đồ thoát hiểm & lối xe cứu hỏa',
      'Thiết kế kết cấu sân khấu đại nhạc hội 3D, giàn Truss nhôm chịu tải 15 tấn',
      'Hệ thống Line Array ngoài trời công suất cao, Delay Towers phủ đều âm thanh',
      'Hệ thống đèn Moving Beam, Laser show công suất lớn & máy khói lạnh, pháo sáng',
      'Lắp đặt hàng rào Mojo Barricade chống tràn, phân luồng khán giả VVIP / VIP / GA',
      'Cổng soát vé điện tử QR độc quyền Lumina, máy quét mã vạch và đội bảo an 24/24'
    ],
    specificFields: [
      { key: 'musicGenre', label: 'Dòng nhạc chủ đạo', type: 'select', options: ['EDM / Electronic Festival', 'Hip-hop / Rap Concert', 'Rock / Indie Band', 'Pop / Đa thể loại'] },
      { key: 'lineupScale', label: 'Quy mô Nghệ sĩ (Line-up)', type: 'select', options: ['Headliner Quốc Tế + Nghệ sĩ Hạng A', 'Nghệ sĩ Hạng A trong nước', 'Band nhạc & Nghệ sĩ trẻ Indie'] },
      { key: 'fanzoneRequired', label: 'Khu vực Fanzone đứng', type: 'select', options: ['Có khu Fanzone sát sân khấu', 'Toàn bộ ghế ngồi', 'Hỗn hợp Đứng + Khán đài'] }
    ]
  },

  CONCERT: {
    code: 'CONCERT',
    name: 'Concert / Đêm Nhạc',
    leadDaysMin: 30,
    refPriceMin: 300000,
    refPriceMax: 900000,
    defaultSeating: 'SEATED', // Khán phòng xếp ghế định danh
    defaultTimeSlot: 'Tối biểu diễn (19:30 - 22:30)',
    defaultTechnicalNeeds: ['stage', 'sound', 'lighting', 'led', 'security', 'teardown'],
    checklistSample: [
      'Chốt khán phòng / nhà thi đấu, phân vùng hạng vé VVIP, VIP, Standard',
      'Thiết lập sơ đồ chỗ ngồi thông minh (Smart Seating) và khóa ghế giữ chỗ 10 phút',
      'Dàn dựng sân khấu chữ T hoặc sàn catwalk kéo dài tương tác khán giả',
      'Màn hình LED P2.5 siêu nét trình chiếu Visual & Intro nghệ sĩ',
      'Hệ thống Monitor in-ear cho ban nhạc và ca sĩ chính, FOH mixing console',
      'Quầy bán Merchandise độc quyền và quầy đổi vòng tay / check-in E-ticket'
    ],
    specificFields: [
      { key: 'tourFormat', label: 'Quy cách Tour', type: 'select', options: ['National Tour (Đêm nhạc lưu diễn)', 'Solo Concert 1 Đêm Duy Nhất', 'Acoustic Theatre Concert'] },
      { key: 'visualMapping', label: 'Kỹ xảo Visual', type: 'select', options: ['Màn LED P2.5 + 3D Visual Mapping', 'Màn LED P3 phẳng độ nét cao', 'Màn LED tiêu chuẩn'] },
      { key: 'merchandiseBooth', label: 'Quầy bán Merchandise', type: 'select', options: ['Có quầy Merchandise chính thức', 'Không cần quầy'] }
    ]
  },

  LIVESHOW: {
    code: 'LIVESHOW',
    name: 'Liveshow Ca Sĩ / Band Nhạc',
    leadDaysMin: 20,
    refPriceMin: 250000,
    refPriceMax: 750000,
    defaultSeating: 'THEATER',
    defaultTimeSlot: 'Tối (19:00 - 22:00)',
    defaultTechnicalNeeds: ['stage', 'sound', 'lighting', 'led', 'teardown'],
    checklistSample: [
      'Khảo sát âm học nhà hát / trung tâm ca nhạc, bố trí ban nhạc mộc',
      'Sân khấu biểu diễn live có bục nâng nhạc công và dàn đèn follow spot',
      'Hệ thống âm thanh acoustic trung thực, micro biểu diễn Shure/Sennheiser cao cấp',
      'In ấn vé cứng lưu niệm kèm mã QR độc nhất đồng bộ cùng vé điện tử',
      'Tổng duyệt âm thanh (Soundcheck) 4 tiếng trước giờ mở cửa',
      'Kiểm soát vé vào cửa một chiều bằng máy quét QR'
    ],
    specificFields: [
      { key: 'bandType', label: 'Đội hình ban nhạc', type: 'select', options: ['Full Band (Trống, Bass, Guitar, Keyboard, Kèn)', 'Acoustic Band (Guitar, Cajon, Piano)', 'Nhạc nền Beats / DJ Playback'] },
      { key: 'stageFormat', label: 'Kiểu sân khấu', type: 'select', options: ['Sân khấu truyền thống có cánh gà', 'Sân khấu chữ T catwalk', 'Sân khấu 360 độ trung tâm'] }
    ]
  },

  FAN_MEETING: {
    code: 'FAN_MEETING',
    name: 'Fan Meeting / Họp Mặt Người Hâm Mộ',
    leadDaysMin: 14,
    refPriceMin: 200000,
    refPriceMax: 600000,
    defaultSeating: 'THEATER',
    defaultTimeSlot: 'Chiều (14:00 - 17:30) hoặc Tối (18:30 - 21:30)',
    defaultTechnicalNeeds: ['stage', 'sound', 'lighting', 'led', 'security'],
    checklistSample: [
      'Thiết lập khu vực xếp hàng check-in, phát quà Fandom Kit và lightstick',
      'Khu vực sân khấu giao lưu, ghế sofa trò chuyện & màn hình LED chơi Minigame',
      'Hệ thống micro không dây cho MC và khán giả tương tác hỏi đáp Q&A',
      'Khu vực phân luồng Hi-Touch (chạm tay) và Fansign có rào chắn bảo vệ',
      'Bảo an kiểm soát hành lý, máy quay chuyên dụng và quà tặng nghệ sĩ',
      'Vé điện tử phân quyền theo gói vé thường và vé VIP có quyền lợi Fansign'
    ],
    specificFields: [
      { key: 'fandomGift', label: 'Quà tặng Fandom Kit', type: 'select', options: ['Có phát quà tặng độc quyền tại cửa', 'Khách chỉ mua vé tham dự'] },
      { key: 'hiTouchSession', label: 'Giao lưu Hi-Touch / Fansign', type: 'select', options: ['Có phiên Hi-Touch sau chương trình', 'Có phiên Fansign ký tặng VIP', 'Chỉ giao lưu trên sân khấu'] }
    ]
  },

  TICKETING_OTHER: {
    code: 'TICKETING_OTHER',
    name: 'Sự Kiện Bán Vé Khác',
    leadDaysMin: 14,
    refPriceMin: 150000,
    refPriceMax: 500000,
    defaultSeating: 'FLEXIBLE',
    defaultTimeSlot: 'Linh hoạt theo phiên sự kiện',
    defaultTechnicalNeeds: ['stage', 'sound', 'lighting', 'security'],
    checklistSample: [
      'Cấu hình loại vé vào cửa: Vé ngày / Vé phiên / Vé trọn gói nhiều ngày',
      'Thiết lập cổng soát vé QR đa thiết bị, chống tái sử dụng mã vé',
      'Khu vực âm thanh & ánh sáng thông báo, chỉ dẫn khu vực',
      'Hệ thống camera kiểm đếm lưu lượng khán giả thời gian thực',
      'Báo cáo doanh số bán vé và tỷ lệ check-in trực tuyến'
    ],
    specificFields: [
      { key: 'ticketAccessType', label: 'Hình thức soát vé', type: 'select', options: ['Soát vé 1 lần vào cổng', 'Quét vé nhiều lần (In/Out có kiểm soát)', 'Vé theo khung giờ / Phiên'] }
    ]
  }
};

// ═══════════════════════════════════════════════════════════════
// 2. BẢNG GIÁ THIẾT BỊ & DỊCH VỤ KỸ THUẬT THẬT (LUMINA CATALOG)
// Nguồn: Bảng giá thiết bị & dịch vụ kỹ thuật Lumina EMS • Cập nhật: 01/2026
// Quy tắc tính toán: Đơn giá thực tế chia theo 3 mức sức chứa (<1.000 / 1.000-3.000 / >3.000)
// ═══════════════════════════════════════════════════════════════
export const TECHNICAL_PRICE_CATALOG = {
  meta: {
    source: 'Bảng giá thiết bị & dịch vụ kỹ thuật Lumina EMS',
    updatedAt: '01/2026',
    currency: 'VNĐ',
    vatRate: 0.1
  },
  items: {
    stage: {
      id: 'stage',
      name: 'Sân Khấu & Khung Truss Nhôm Chịu Lực',
      desc: 'Sân khấu module khung nhôm T6082 chống trượt, giàn truss treo đèn, bục nâng, lan can an toàn',
      prices: {
        small: 18000000,   // < 1.000 khách (Sân khấu 8x6m)
        medium: 35000000,  // 1.000 - 3.000 khách (Sân khấu 12x8m)
        large: 75000000    // > 3.000 khách (Sân khấu đại nhạc hội 18x12m)
      },
      specs: {
        small: 'Sân khấu 8m x 6m, cao 1.2m, khung truss đơn',
        medium: 'Sân khấu 12m x 8m, cao 1.5m, khung truss kép vòm 10m',
        large: 'Sân khấu đại nhạc hội 18m x 12m, cao 1.8m, truss vòm 14m tải trọng 15 tấn'
      }
    },

    sound: {
      id: 'sound',
      name: 'Hệ Thống Âm Thanh Line Array Biểu Diễn Chuyên Dụng',
      desc: 'Line array JBL VTX / L-Acoustics K2, sub-bass kép, monitor in-ear, mixer kỹ thuật số FOH',
      prices: {
        small: 15000000,   // Line array mini 8 top + 4 sub
        medium: 35000000,  // Line array 16 top + 8 sub kép
        large: 70000000    // Full concert rig 24 top + 16 sub kép + 2 tháp delay
      },
      specs: {
        small: 'Line array 8 top + 4 sub, Mixer Yamaha TF5 32ch, 4 mic Shure UHF',
        medium: 'Line array 16 top + 8 sub kép, Mixer Yamaha CL5, hệ thống Monitor sân khấu',
        large: 'Line Array full rig 24 tops + 16 sub kép, tháp Delay Tower, Digico SD12'
      }
    },

    lighting: {
      id: 'lighting',
      name: 'Hệ Thống Ánh Sáng Biểu Diễn & Laser Show',
      desc: 'Moving head beam 350W/450W, Profile LED, follow spot, máy khói lạnh, pháo sáng sparkular, DMX lập trình',
      prices: {
        small: 10000000,
        medium: 20000000,
        large: 45000000
      },
      specs: {
        small: '16 Moving Beam + 12 Par LED + 1 Follow Spot + Khói lạnh sân khấu',
        medium: '32 Moving Beam + 24 Par LED + 2 Follow Spot + 2 Laser full color 10W',
        large: '64 Moving Beam + 48 Par LED + 4 Laser 30W + 8 Cột pháo sáng Sparkular lạnh'
      }
    },

    led: {
      id: 'led',
      name: 'Màn Hình LED P2.5 / P3 Siêu Nét & Visual Mapping',
      desc: 'Cabinet đúc nhôm 3840Hz chống sọc máy quay, bộ xử lý hình ảnh 4K, visual graphic theo bài hát',
      prices: {
        small: 15000000,  // 18m2 LED P3
        medium: 28000000, // 32m2 LED P2.5
        large: 60000000   // 80m2 LED P2.5 cong + 2 cánh gà
      },
      specs: {
        small: 'Màn LED P3 phẳng 18m² (6m x 3m) + Bộ xử lý hình ảnh Full HD',
        medium: 'Màn LED P2.5 siêu nét 32m² (8m x 4m) + Visual graphic độc quyền',
        large: 'Màn LED P2.5 trung tâm 60m² + 2 cánh gà 24m² (Tổng 84m²) + 3D Visual Mapping'
      }
    },

    power: {
      id: 'power',
      name: 'Máy Phát Điện Dự Phòng & Tủ Hòa Đồng Bộ ATS',
      desc: 'Máy phát Cummins/Denyo cách âm tiêu chuẩn, tủ ATS tự động chuyển nguồn trong 0.2s không sập điện âm thanh',
      prices: {
        small: 8000000,
        medium: 16000000,
        large: 30000000
      },
      specs: {
        small: 'Máy phát 150kVA cách âm + Cáp điện 3 pha 50m + Kỹ thuật viên trực',
        medium: 'Máy phát 250kVA + Tủ ATS dự phòng 100% công suất âm thanh ánh sáng',
        large: '2 Máy phát 500kVA hòa đồng bộ song song, đảm bảo tải cho toàn bộ Mega Concert'
      }
    },

    security: {
      id: 'security',
      name: 'An Ninh, Hàng Rào Mojo Barricade & Cổng Soát Vé',
      desc: 'Hàng rào nhôm đúc chịu lực chống tràn Mojo Barricade, cửa từ an ninh rà kim loại, đội bảo an chuyên nghiệp',
      prices: {
        small: 10000000,
        medium: 22000000,
        large: 45000000
      },
      specs: {
        small: '10 Vệ sĩ cơ động + 30m rào chắn tiêu chuẩn + 2 máy rà kim loại',
        medium: '25 Vệ sĩ cơ động + 80m rào Mojo Barricade + 4 cổng từ an ninh',
        large: '60 Vệ sĩ cơ động + 200m hàng rào Mojo chống tràn + 8 làn cổng kiểm soát an ninh'
      }
    },

    teardown: {
      id: 'teardown',
      name: 'Nhân Công Dàn Dựng (Setup) & Tháo Dỡ Hoàn Trả (Tear-down)',
      desc: 'Đội rigger đu dây chuyên nghiệp, thợ cơ khí sân khấu, xe cẩu/xe nâng bốc dỡ và dọn dẹp vệ sinh mặt bằng',
      prices: {
        small: 8000000,
        medium: 18000000,
        large: 35000000
      },
      specs: {
        small: '8 Nhân sự kỹ thuật (24h dàn dựng + 12h tháo dỡ hoàn trả)',
        medium: '18 Nhân sự kỹ thuật & Rigger chuyên nghiệp (36h dàn dựng + 18h tháo dỡ)',
        large: '35 Nhân sự kỹ thuật, xe nâng hàng, xe cẩu cẩu giàn truss & dọn mặt bằng sân vận động'
      }
    }
  }
};

/**
 * Tính toán chi phí kỹ thuật từ bảng giá thật theo quy mô sức chứa
 */
export function calculateTechnicalCosts(capacity = 1000, selectedKeys = []) {
  const cap = Number(capacity) || 1000;
  const tier = cap > 3000 ? 'large' : cap >= 1000 ? 'medium' : 'small';

  const items = [];
  let total = 0;

  selectedKeys.forEach(key => {
    const itemDef = TECHNICAL_PRICE_CATALOG.items[key];
    if (itemDef) {
      const cost = itemDef.prices[tier];
      const spec = itemDef.specs[tier];
      total += cost;
      items.push({
        key,
        name: itemDef.name,
        cost,
        spec,
        tier
      });
    }
  });

  return {
    tier,
    total,
    items,
    catalogSource: TECHNICAL_PRICE_CATALOG.meta.source,
    updatedAt: TECHNICAL_PRICE_CATALOG.meta.updatedAt
  };
}

/**
 * Tính toán kinh tế học sự kiện bán vé: Doanh thu dự kiến, Chi phí nền tảng/phát hành, Điểm hòa vốn
 */
export function calculateTicketingEconomics({
  ticketTiers = [],
  desiredCapacity = 1000,
  ticketingModel = 'LUMINA_100', // LUMINA_100 | PARTNER_100 | HYBRID
  hybridLuminaPercent = 60,
  technicalCost = 0,
  venueCost = 0,
  miscBudget = 0
}) {
  const totalCapacity = Number(desiredCapacity) || 1000;

  // Tính tổng vé và doanh thu từ các hạng vé
  let totalTickets = 0;
  let expectedGrossRevenue = 0;

  (ticketTiers || []).forEach(tier => {
    const qty = Number(tier.quantity) || 0;
    const price = Number(tier.price) || 0;
    totalTickets += qty;
    expectedGrossRevenue += qty * price;
  });

  if (totalTickets === 0) {
    totalTickets = totalCapacity;
    const defaultPrice = 500000;
    expectedGrossRevenue = totalTickets * defaultPrice;
  }

  const avgTicketPrice = totalTickets > 0 ? Math.round(expectedGrossRevenue / totalTickets) : 500000;

  // Phân bổ theo hình thức bán vé
  let luminaTickets = 0;
  let partnerTickets = 0;

  if (ticketingModel === 'LUMINA_100') {
    luminaTickets = totalTickets;
    partnerTickets = 0;
  } else if (ticketingModel === 'PARTNER_100') {
    luminaTickets = 0;
    partnerTickets = totalTickets;
  } else {
    // HYBRID
    const luminaRatio = Math.min(100, Math.max(0, Number(hybridLuminaPercent) || 60)) / 100;
    luminaTickets = Math.round(totalTickets * luminaRatio);
    partnerTickets = totalTickets - luminaTickets;
  }

  // Doanh thu tương ứng từng kênh
  const luminaGross = Math.round(expectedGrossRevenue * (luminaTickets / Math.max(1, totalTickets)));
  const partnerGross = expectedGrossRevenue - luminaGross;

  // 1. Hoa hồng nền tảng Lumina (nếu Lumina bán): 6% trên doanh thu bán vé
  const luminaCommissionRate = 0.06;
  const luminaCommissionFee = Math.round(luminaGross * luminaCommissionRate);

  // 2. Phí phát hành vé điện tử QR độc quyền (nếu Đối tác bán): 10.000 ₫ / mã QR cấp
  const qrIssuanceUnitFee = 10000;
  const qrIssuanceFee = partnerTickets * qrIssuanceUnitFee;

  // Tổng chi phí ước tính cần trang trải (Kỹ thuật + Mặt bằng + Phí nền tảng/phát hành + Dự phòng)
  const platformFee = luminaCommissionFee + qrIssuanceFee;
  const totalEstimatedCost = technicalCost + venueCost + platformFee + miscBudget;

  // Tính số vé cần bán để hòa vốn (Break-even ticket count)
  const breakEvenTickets = avgTicketPrice > 0 ? Math.ceil(totalEstimatedCost / avgTicketPrice) : 0;
  const breakEvenRate = totalTickets > 0 ? Math.min(100, Math.round((breakEvenTickets / totalTickets) * 100)) : 0;

  // Lợi nhuận dự kiến khi bán hết vé (Sold-out)
  const estimatedProfit = Math.max(0, expectedGrossRevenue - totalEstimatedCost);

  return {
    totalTickets,
    totalCapacity,
    capacityExceeded: totalTickets > totalCapacity,
    expectedGrossRevenue,
    avgTicketPrice,
    ticketingModel,
    luminaTickets,
    partnerTickets,
    luminaGross,
    partnerGross,
    luminaCommissionRate: 6,
    luminaCommissionFee,
    qrIssuanceUnitFee,
    qrIssuanceFee,
    platformFee,
    totalEstimatedCost,
    breakEvenTickets,
    breakEvenRate,
    estimatedProfit
  };
}

// ═══════════════════════════════════════════════════════════════
// 3. DANH MỤC ĐỊA ĐIỂM CHUYÊN DỤNG NHẠC HỘI & SỰ KIỆN BÁN VÉ TP.HCM
// ═══════════════════════════════════════════════════════════════
export const VENUE_DATABASE = [
  // --- QUẬN 7 ---
  {
    id: 'v_secc_q7',
    name: 'Trung Tâm Hội Chợ & Triển Lãm Sài Gòn (SECC Phú Mỹ Hưng)',
    address: '799 Nguyễn Văn Linh, Tân Phú, Quận 7, TP.HCM',
    district: 'Quận 7',
    capacityMin: 2000,
    capacityMax: 15000,
    types: ['MUSIC_FESTIVAL', 'CONCERT', 'TICKETING_OTHER'],
    dailyRate: 250000000,
    pricePerGuest: 25000,
    logistics: { powerKW: '2000kW', ceilingHeight: '15m', loadingDocks: 6, parkingSpots: 800 },
    includedServices: 'Mặt bằng triển lãm không cột + Sân bãi ngoài trời 20.000m² + Cửa container tải nặng + Điện 3 pha công suất cao + Cụm phòng chức năng nghệ sĩ',
    notes: 'Địa điểm tổ chức đại nhạc hội và concert ngoài trời & nhà bạt quy mô lớn nhất TP.HCM.'
  },

  // --- TÂN BÌNH ---
  {
    id: 'v_qkhu7_tb',
    name: 'Sân Vận Động Quân Khu 7 (Sân Khấu Mega Concert)',
    address: '202 Hoàng Văn Thụ, Phường 2, Tân Bình, TP.HCM',
    district: 'Tân Bình',
    capacityMin: 5000,
    capacityMax: 25000,
    types: ['MUSIC_FESTIVAL', 'CONCERT'],
    dailyRate: 350000000,
    pricePerGuest: 20000,
    logistics: { powerKW: '3000kW', ceilingHeight: 'Trời mở', loadingDocks: 4, parkingSpots: 1200 },
    includedServices: 'Mặt cỏ sân vận động + Khán đài A-B-C-D 15.000 chỗ ngồi + Hệ thống an ninh hàng rào Barricade chuẩn quốc tế + Bãi đỗ xe lớn',
    notes: 'Địa điểm huyền thoại cho các siêu concert và đại nhạc hội EDM quốc tế hàng chục nghìn khán giả.'
  },
  {
    id: 'v_tbecc_tb',
    name: 'Trung Tâm Triển Lãm & Hội Chợ Tân Bình (TBECC)',
    address: '446 Hoàng Văn Thụ, Phường 4, Tân Bình, TP.HCM',
    district: 'Tân Bình',
    capacityMin: 1000,
    capacityMax: 6000,
    types: ['CONCERT', 'LIVESHOW', 'FAN_MEETING', 'TICKETING_OTHER'],
    dailyRate: 90000000,
    pricePerGuest: 35000,
    logistics: { powerKW: '800kW', ceilingHeight: '9m', loadingDocks: 3, parkingSpots: 350 },
    includedServices: 'Nhà thi đấu sàn phẳng + Hệ thống thông gió máy lạnh công nghiệp + Sảnh đón khách check-in riêng biệt',
    notes: 'Không gian trong nhà rộng rãi, phù hợp concert indie, rock show và fan meeting quy mô vừa.'
  },

  // --- QUẬN 11 ---
  {
    id: 'v_phutho_q11',
    name: 'Nhà Thi Đấu Phú Thọ (Phú Thọ Indoor Stadium)',
    address: '1 Lữ Gia, Phường 15, Quận 11, TP.HCM',
    district: 'Quận 11',
    capacityMin: 1500,
    capacityMax: 8000,
    types: ['CONCERT', 'MUSIC_FESTIVAL', 'LIVESHOW', 'FAN_MEETING'],
    dailyRate: 150000000,
    pricePerGuest: 30000,
    logistics: { powerKW: '1500kW', ceilingHeight: '18m', loadingDocks: 4, parkingSpots: 400 },
    includedServices: 'Khán đài vòm 4 phía 5.000 ghế + Sàn thi đấu trung tâm 3.000 chỗ đứng + Phòng thay đồ chuẩn VĐV/nghệ sĩ',
    notes: 'Nhà thi đấu trong nhà lớn nhất trung tâm TP.HCM, chuyên tổ chức concert Kpop và liveshow lớn.'
  },

  // --- QUẬN 1 ---
  {
    id: 'v_gem_q1',
    name: 'GEM Center - Grand Ballroom & Rooftop',
    address: '8 Nguyễn Bỉnh Khiêm, Đa Kao, Quận 1, TP.HCM',
    district: 'Quận 1',
    capacityMin: 500,
    capacityMax: 2500,
    types: ['CONCERT', 'FAN_MEETING', 'LIVESHOW'],
    dailyRate: 120000000,
    pricePerGuest: 80000,
    logistics: { powerKW: '800kW', ceilingHeight: '10m', loadingDocks: 2, parkingSpots: 150 },
    includedServices: 'Sảnh trần cao 10m không cột + Hệ thống âm thanh L-Acoustics + Màn LED P2 + Phòng VIP Lounge nghệ sĩ chuẩn 5 sao',
    notes: 'Không gian concert thính phòng cao cấp, VIP showcase và Fan meeting giới hạn số lượng.'
  },
  {
    id: 'v_nvhtn_q1',
    name: 'Nhà Văn Hóa Thanh Niên TP.HCM (Sân Khấu 4A & Hội Trường)',
    address: '4 Phạm Ngọc Thạch, Bến Nghé, Quận 1, TP.HCM',
    district: 'Quận 1',
    capacityMin: 500,
    capacityMax: 2500,
    types: ['LIVESHOW', 'FAN_MEETING', 'CONCERT', 'TICKETING_OTHER'],
    dailyRate: 40000000,
    pricePerGuest: 30000,
    logistics: { powerKW: '400kW', ceilingHeight: '7m', loadingDocks: 2, parkingSpots: 100 },
    includedServices: 'Sân khấu ngoài trời 4A + Hội trường rạp hát trong nhà + Vị trí trái tim Quận 1 ngay hồ Con Rùa',
    notes: 'Địa điểm quen thuộc của giới trẻ Sài Gòn cho các đêm nhạc acoustic, liveshow rap và họp mặt fan.'
  },
  {
    id: 'v_nhbenthanh_q1',
    name: 'Nhà Hát Bến Thành',
    address: '6 Mạc Đĩnh Chi, Bến Nghé, Quận 1, TP.HCM',
    district: 'Quận 1',
    capacityMin: 300,
    capacityMax: 1000,
    types: ['LIVESHOW', 'CONCERT', 'FAN_MEETING'],
    dailyRate: 35000000,
    pricePerGuest: 45000,
    logistics: { powerKW: '250kW', ceilingHeight: '12m', loadingDocks: 1, parkingSpots: 60 },
    includedServices: '1.000 ghế bọc nỉ tiêu chuẩn rạp hát + Thiết kế âm học chuẩn biểu diễn + Sân khấu có hố nhạc công',
    notes: 'Phù hợp đêm nhạc thính phòng, liveshow ca sĩ solo và fan meeting thân mật.'
  },

  // --- QUẬN 10 ---
  {
    id: 'v_lananh_q10',
    name: 'Sân Khấu Ca Nhạc Lan Anh',
    address: '291 Cách Mạng Tháng 8, Phường 12, Quận 10, TP.HCM',
    district: 'Quận 10',
    capacityMin: 800,
    capacityMax: 4000,
    types: ['CONCERT', 'LIVESHOW', 'FAN_MEETING', 'MUSIC_FESTIVAL'],
    dailyRate: 65000000,
    pricePerGuest: 35000,
    logistics: { powerKW: '600kW', ceilingHeight: '11m', loadingDocks: 2, parkingSpots: 200 },
    includedServices: 'Sân khấu bán nguyệt chuyên dụng ca nhạc + Khán đài bậc thang + Mái che bán lộ thiên + Hệ thống điện 3 pha',
    notes: 'Địa điểm biểu diễn ca nhạc danh tiếng, giao thông thuận tiện giáp ranh Q3, Q10, Tân Bình.'
  },

  // --- QUẬN 3 ---
  {
    id: 'v_cauvong_q3',
    name: 'Trung Tâm Ca Nhạc Cầu Vồng 126',
    address: '126 Cách Mạng Tháng 8, Phường 7, Quận 3, TP.HCM',
    district: 'Quận 3',
    capacityMin: 500,
    capacityMax: 2500,
    types: ['LIVESHOW', 'CONCERT', 'FAN_MEETING'],
    dailyRate: 45000000,
    pricePerGuest: 30000,
    logistics: { powerKW: '350kW', ceilingHeight: '9m', loadingDocks: 2, parkingSpots: 100 },
    includedServices: 'Sân khấu vòm ngoài trời có bạt che + Dàn đèn Moving cơ bản + Cổng soát vé mặt tiền CMT8',
    notes: 'Sân khấu biểu diễn ca nhạc trung tâm Quận 3 với bề dày hoạt động văn hóa nghệ thuật.'
  },

  // --- THỦ ĐỨC ---
  {
    id: 'v_whitepalace_td',
    name: 'White Palace Event & Exhibition Center Phạm Văn Đồng',
    address: '588 Phạm Văn Đồng, Hiệp Bình Chánh, Thủ Đức, TP.HCM',
    district: 'Thủ Đức',
    capacityMin: 1000,
    capacityMax: 3500,
    types: ['CONCERT', 'FAN_MEETING', 'LIVESHOW', 'TICKETING_OTHER'],
    dailyRate: 85000000,
    pricePerGuest: 45000,
    logistics: { powerKW: '700kW', ceilingHeight: '8.5m', loadingDocks: 3, parkingSpots: 300 },
    includedServices: 'Đại sảnh không cột kiến trúc vòm sang trọng + Hệ thống treo giàn truss trần tải trọng cao + Bãi xe ngầm',
    notes: 'Địa điểm đẳng cấp tại trục đại lộ Phạm Văn Đồng, thuận tiện kết nối Bình Thạnh, Gò Vấp, Thủ Đức.'
  },

  // --- QUẬN 12 ---
  {
    id: 'v_nvhq12',
    name: 'Trung Tâm Văn Hóa Thể Thao Quận 12 (Sân Khấu Ca Nhạc Ngoài Trời & Nhà Thi Đấu)',
    address: '9A Quốc Lộ 22, Phường Trung Mỹ Tây, Quận 12, TP.HCM',
    district: 'Quận 12',
    capacityMin: 500,
    capacityMax: 2500,
    types: ['CONCERT', 'LIVESHOW', 'MUSIC_FESTIVAL', 'TICKETING_OTHER'],
    dailyRate: 35000000,
    pricePerGuest: 25000,
    logistics: { powerKW: '300kW', ceilingHeight: '8m', loadingDocks: 2, parkingSpots: 400 },
    includedServices: 'Sân khấu ca nhạc ngoài trời + Nhà thi đấu đa năng + Bãi giữ xe rộng rãi + Khuôn viên thoáng đãng',
    notes: 'Địa điểm biểu diễn âm nhạc văn hóa cộng đồng lớn nhất Quận 12, kết nối Hóc Môn, Gò Vấp, Củ Chi.'
  },

  // --- QUẬN 2 (TP. THỦ ĐỨC) ---
  {
    id: 'v_thuthiem_q2',
    name: 'Khu Đô Thị Mới Thủ Thiêm - Quảng Trường Sông Sài Gòn (Thủ Thiêm River Park)',
    address: 'Đường Trần Bạch Đằng & Mai Chí Thọ, Phường An Khánh, Quận 2, TP.HCM',
    district: 'Quận 2',
    capacityMin: 3000,
    capacityMax: 25000,
    types: ['MUSIC_FESTIVAL', 'CONCERT', 'TICKETING_OTHER'],
    dailyRate: 180000000,
    pricePerGuest: 25000,
    logistics: { powerKW: '2500kW', ceilingHeight: 'Trời mở', loadingDocks: 6, parkingSpots: 1500 },
    includedServices: 'Mặt bằng quảng trường ven sông Sài Gòn 30.000m² view Landmark 81 + Đường nội bộ tải container 40 feet + Điện 3 pha trạm biến áp riêng + Không gian lễ hội countdown & đại nhạc hội ngoài trời',
    notes: 'Địa điểm tổ chức đại nhạc hội EDM, countdown và concert ngoài trời hot nhất TP.HCM, kết nối Quận 1 qua cầu Ba Son và hầm Thủ Thiêm.'
  },
  {
    id: 'v_globalcity_q2',
    name: 'The Global City - Kênh Dầu Khí Water Canal (Sân Khấu Nhạc Nước Ngoài Trời)',
    address: 'Đỗ Xuân Hợp, Phường An Phú, Quận 2, TP.HCM',
    district: 'Quận 2',
    capacityMin: 2000,
    capacityMax: 20000,
    types: ['MUSIC_FESTIVAL', 'CONCERT', 'LIVESHOW'],
    dailyRate: 160000000,
    pricePerGuest: 30000,
    logistics: { powerKW: '2000kW', ceilingHeight: 'Trời mở', loadingDocks: 5, parkingSpots: 1000 },
    includedServices: 'Quảng trường nhạc nước lớn nhất Đông Nam Á + Hệ thống phun nước & laser visual đồng bộ + Bãi đỗ xe hơn 1.000 ô tô + Trạm điện dự phòng công suất lớn',
    notes: 'Khu đô thị giải trí đỉnh cao, chuyên tổ chức các đại nhạc hội nước, lễ hội âm nhạc quốc tế quy mô hàng chục nghìn khán giả.'
  },
  {
    id: 'v_sala_q2',
    name: 'Khu Đô Thị Sala - Công Viên Sala Park (Đại Lộ Mai Chí Thọ)',
    address: '10 Mai Chí Thọ, Phường An Lợi Đông, Quận 2, TP.HCM',
    district: 'Quận 2',
    capacityMin: 1500,
    capacityMax: 10000,
    types: ['CONCERT', 'MUSIC_FESTIVAL', 'FAN_MEETING', 'LIVESHOW'],
    dailyRate: 120000000,
    pricePerGuest: 35000,
    logistics: { powerKW: '1200kW', ceilingHeight: 'Trời mở', loadingDocks: 3, parkingSpots: 600 },
    includedServices: 'Công viên sinh thái ven sông + Bãi cỏ rộng phẳng + Hạ tầng cảnh quan cây xanh hiện đại + Vị trí cửa ngõ đắc địa giáp ranh Quận 1',
    notes: 'Không gian mở trong lành, phù hợp cho Music Festival, đêm nhạc thể thao marathon và concert cộng đồng.'
  },
  {
    id: 'v_saigonoutcast_q2',
    name: 'Saigon Outcast & Không Gian Nghệ Thuật Biểu Diễn Thảo Điền',
    address: '188/1 Nguyễn Văn Hưởng, Phường Thảo Điền, Quận 2, TP.HCM',
    district: 'Quận 2',
    capacityMin: 300,
    capacityMax: 1500,
    types: ['LIVESHOW', 'CONCERT', 'FAN_MEETING'],
    dailyRate: 35000000,
    pricePerGuest: 40000,
    logistics: { powerKW: '300kW', ceilingHeight: '8m', loadingDocks: 1, parkingSpots: 80 },
    includedServices: 'Sân khấu biểu diễn ngoài trời đậm chất nghệ thuật Thảo Điền + Hệ thống âm thanh ánh sáng acoustic & rock show + Khu ẩm thực F&B',
    notes: 'Địa điểm biểu diễn âm nhạc indie, rock, rap battle và giao lưu văn hóa nghệ thuật quốc tế Thảo Điền.'
  }
];

// ═══════════════════════════════════════════════════════════════
// 4. KHOẢNG CÁCH GIỮA CÁC QUẬN HUYỆN (KM)
// ═══════════════════════════════════════════════════════════════
export const DISTRICT_DISTANCES = {
  'quận 1': { 'quận 3': 1.5, 'quận 4': 2.0, 'quận 5': 2.5, 'bình thạnh': 3.0, 'phú nhuận': 3.5, 'quận 10': 3.5, 'quận 7': 5.5, 'tân bình': 6.0, 'quận 12': 14.0, 'quận 2': 3.0 },
  'quận 2': { 'quận 1': 3.0, 'bình thạnh': 2.5, 'quận 7': 5.0, 'thủ đức': 4.0, 'quận 4': 3.5, 'quận 9': 4.5, 'quận 3': 4.5 },
  'quận 3': { 'quận 1': 1.5, 'quận 10': 2.0, 'phú nhuận': 2.5, 'quận 5': 2.5, 'tân bình': 3.5, 'bình thạnh': 3.5, 'quận 12': 11.5, 'quận 2': 4.5 },
  'quận 7': { 'quận 4': 3.5, 'quận 1': 5.5, 'quận 8': 4.5, 'quận 5': 6.0, 'nhà bè': 5.0, 'thủ đức': 9.0, 'quận 12': 18.0, 'quận 2': 5.0 },
  'tân bình': { 'phú nhuận': 2.5, 'gò vấp': 3.5, 'quận 10': 3.5, 'tân phú': 3.0, 'quận 3': 3.5, 'quận 12': 6.5, 'quận 1': 6.0 },
  'quận 10': { 'quận 3': 2.0, 'quận 5': 1.5, 'quận 11': 1.5, 'tân bình': 3.5, 'quận 1': 3.5, 'quận 12': 10.0 },
  'quận 11': { 'quận 10': 1.5, 'quận 5': 2.0, 'tân bình': 3.0, 'tân phú': 2.5, 'quận 6': 2.5, 'quận 12': 9.5 },
  'quận 12': { 'gò vấp': 3.5, 'tân bình': 6.5, 'hóc môn': 4.5, 'tân phú': 7.5, 'bình thạnh': 8.5, 'quận 1': 14.0, 'quận 7': 18.0 },
  'gò vấp': { 'quận 12': 3.5, 'phú nhuận': 3.5, 'bình thạnh': 4.0, 'tân bình': 3.5, 'thủ đức': 6.5, 'quận 1': 8.0 },
  'thủ đức': { 'bình thạnh': 3.5, 'gò vấp': 6.5, 'quận 1': 7.0, 'quận 7': 9.0, 'quận 12': 11.0, 'quận 2': 4.0 }
};

/**
 * Chuẩn hóa số tiền tiếng Việt
 */
export function normalizeMoneyVietnamese(text) {
  if (!text) return null;
  const clean = text.toLowerCase().replace(/,/g, '.');

  const billionMatch = clean.match(/(\d+(?:\.\d+)?)\s*(tỷ|ti|ty)/i);
  if (billionMatch) {
    const val = parseFloat(billionMatch[1]) * 1000000000;
    return { value: Math.round(val), source: billionMatch[0], confidence: 0.98 };
  }

  const millionMatch = clean.match(/(\d+(?:\.\d+)?)\s*(triệu|trieu|tr|chục triệu|tram trieu)/i);
  if (millionMatch) {
    const val = parseFloat(millionMatch[1]) * 1000000;
    return { value: Math.round(val), source: millionMatch[0], confidence: 0.98 };
  }

  const kMatch = clean.match(/(\d+(?:\.\d+)?)\s*(k|nghìn|ngan)/i);
  if (kMatch) {
    const val = parseFloat(kMatch[1]) * 1000;
    return { value: Math.round(val), source: kMatch[0], confidence: 0.92 };
  }

  const rawNumberMatch = clean.match(/\b(\d{7,11})\b/);
  if (rawNumberMatch) {
    const val = parseInt(rawNumberMatch[1], 10);
    return { value: val, source: rawNumberMatch[0], confidence: 0.90 };
  }

  return null;
}

/**
 * Chuẩn hóa ngày tiếng Việt
 */
export function normalizeDateVietnamese(text, referenceDate = new Date()) {
  if (!text) return null;
  const clean = text.toLowerCase().trim();

  // 1. Dạng d/m/y: 25/11/2026, 22-02-2027
  const dmyMatch = clean.match(/(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{4}))?/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10);
    const year = dmyMatch[3] ? parseInt(dmyMatch[3], 10) : referenceDate.getFullYear();

    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return {
        isoDate: dateStr,
        day, month, year,
        source: dmyMatch[0],
        confidence: 0.98
      };
    }
  }

  // 2. Dạng "ngày 25 tháng 11 năm 2026"
  const textDateMatch = clean.match(/ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})(?:\s+năm\s+(\d{4}))?/i);
  if (textDateMatch) {
    const day = parseInt(textDateMatch[1], 10);
    const month = parseInt(textDateMatch[2], 10);
    const year = textDateMatch[3] ? parseInt(textDateMatch[3], 10) : referenceDate.getFullYear();

    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return {
        isoDate: dateStr,
        day, month, year,
        source: textDateMatch[0],
        confidence: 0.96
      };
    }
  }

  // 3. Dạng tương đối: "thứ bảy tuần sau"
  if (clean.includes('tuần sau') || clean.includes('tuan sau')) {
    const now = new Date(referenceDate);
    let targetDayOfWeek = 6; // Thứ Bảy
    let sourceMatch = 'thứ bảy tuần sau';

    if (clean.includes('thứ hai') || clean.includes('thứ 2')) { targetDayOfWeek = 1; sourceMatch = 'thứ hai tuần sau'; }
    else if (clean.includes('thứ ba') || clean.includes('thứ 3')) { targetDayOfWeek = 2; sourceMatch = 'thứ ba tuần sau'; }
    else if (clean.includes('thứ tư') || clean.includes('thứ 4')) { targetDayOfWeek = 3; sourceMatch = 'thứ tư tuần sau'; }
    else if (clean.includes('thứ năm') || clean.includes('thứ 5')) { targetDayOfWeek = 4; sourceMatch = 'thứ năm tuần sau'; }
    else if (clean.includes('thứ sáu') || clean.includes('thứ 6')) { targetDayOfWeek = 5; sourceMatch = 'thứ sáu tuần sau'; }
    else if (clean.includes('thứ bảy') || clean.includes('thứ 7')) { targetDayOfWeek = 6; sourceMatch = 'thứ bảy tuần sau'; }
    else if (clean.includes('chủ nhật') || clean.includes('cn')) { targetDayOfWeek = 0; sourceMatch = 'chủ nhật tuần sau'; }

    const currentDay = now.getDay();
    let daysToAdd = (targetDayOfWeek - currentDay + 7) % 7 + 7;
    const targetDate = new Date(now.getTime() + daysToAdd * 24 * 60 * 60 * 1000);

    const year = targetDate.getFullYear();
    const month = targetDate.getMonth() + 1;
    const day = targetDate.getDate();
    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    return {
      isoDate: dateStr,
      day, month, year,
      source: sourceMatch,
      confidence: 0.90
    };
  }

  // 4. Dạng "cuối tháng 11"
  const endMonthMatch = clean.match(/(đầu|giữa|cuối)\s+tháng\s+(\d{1,2})/);
  if (endMonthMatch) {
    const period = endMonthMatch[1];
    const month = parseInt(endMonthMatch[2], 10);
    let year = referenceDate.getFullYear();
    if (month < referenceDate.getMonth() + 1) year += 1;

    let day = 28;
    if (period === 'đầu') day = 5;
    else if (period === 'giữa') day = 15;
    else if (period === 'cuối') day = new Date(year, month, 0).getDate();

    const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return {
      isoDate: dateStr,
      day, month, year,
      source: endMonthMatch[0],
      confidence: 0.85
    };
  }

  return null;
}

/**
 * Chuẩn hóa Khu vực / Quận huyện tại TP.HCM
 */
export function normalizeDistrictVietnamese(text) {
  if (!text) return null;
  const clean = text.toLowerCase();

  const districtList = [
    { pattern: /(?:quận|q\.?|quan)\s*12\b/i, name: 'Quận 12' },
    { pattern: /(?:quận|q\.?|quan)\s*11\b/i, name: 'Quận 11' },
    { pattern: /(?:quận|q\.?|quan)\s*10\b/i, name: 'Quận 10' },
    { pattern: /(?:quận|q\.?|quan)\s*0?9\b/i, name: 'Quận 9' },
    { pattern: /(?:quận|q\.?|quan)\s*0?8\b/i, name: 'Quận 8' },
    { pattern: /(?:quận|q\.?|quan)\s*0?7\b/i, name: 'Quận 7' },
    { pattern: /(?:quận|q\.?|quan)\s*0?6\b/i, name: 'Quận 6' },
    { pattern: /(?:quận|q\.?|quan)\s*0?5\b/i, name: 'Quận 5' },
    { pattern: /(?:quận|q\.?|quan)\s*0?4\b/i, name: 'Quận 4' },
    { pattern: /(?:quận|q\.?|quan)\s*0?3\b/i, name: 'Quận 3' },
    { pattern: /(?:quận|q\.?|quan)\s*0?2\b/i, name: 'Quận 2' },
    { pattern: /(?:quận|q\.?|quan)\s*0?1\b/i, name: 'Quận 1' },
    { pattern: /gò\s*vấp|go\s*vap/i, name: 'Gò Vấp' },
    { pattern: /phú\s*nhuận|phu\s*nhuan/i, name: 'Phú Nhuận' },
    { pattern: /bình\s*thạnh|binh\s*thanh/i, name: 'Bình Thạnh' },
    { pattern: /tân\s*bình|tan\s*binh/i, name: 'Tân Bình' },
    { pattern: /tân\s*phú|tan\s*phu/i, name: 'Tân Phú' },
    { pattern: /thủ\s*đức|thu\s*duc/i, name: 'Thủ Đức' },
    { pattern: /bình\s*tân|binh\s*tan/i, name: 'Bình Tân' },
    { pattern: /hóc\s*môn|hoc\s*mon/i, name: 'Hóc Môn' }
  ];

  // Khớp địa điểm nổi tiếng
  if (clean.includes('secc') || clean.includes('phú mỹ hưng')) {
    return { name: 'Quận 7', source: 'SECC Q7', confidence: 0.99, venueHint: 'Trung Tâm Hội Chợ & Triển Lãm Sài Gòn (SECC Phú Mỹ Hưng)' };
  }
  if (clean.includes('quân khu 7') || clean.includes('qk7')) {
    return { name: 'Tân Bình', source: 'Sân Vận Động Quân Khu 7', confidence: 0.99, venueHint: 'Sân Vận Động Quân Khu 7 (Sân Khấu Mega Concert)' };
  }
  if (clean.includes('phú thọ')) {
    return { name: 'Quận 11', source: 'Nhà Thi Đấu Phú Thọ', confidence: 0.99, venueHint: 'Nhà Thi Đấu Phú Thọ (Phú Thọ Indoor Stadium)' };
  }
  if (clean.includes('gem center')) {
    return { name: 'Quận 1', source: 'GEM Center', confidence: 0.99, venueHint: 'GEM Center - Grand Ballroom & Rooftop' };
  }
  if (clean.includes('lan anh')) {
    return { name: 'Quận 10', source: 'Sân Khấu Lan Anh', confidence: 0.99, venueHint: 'Sân Khấu Ca Nhạc Lan Anh' };
  }
  if (clean.includes('thanh niên') || clean.includes('nvh thanh niên')) {
    return { name: 'Quận 1', source: 'Nhà Văn Hóa Thanh Niên', confidence: 0.99, venueHint: 'Nhà Văn Hóa Thanh Niên TP.HCM (Sân Khấu 4A & Hội Trường)' };
  }
  if (clean.includes('cầu vồng') || clean.includes('126')) {
    return { name: 'Quận 3', source: 'Sân Khấu Cầu Vồng 126', confidence: 0.99, venueHint: 'Trung Tâm Ca Nhạc Cầu Vồng 126' };
  }
  if (clean.includes('thủ thiêm') || clean.includes('sông sài gòn')) {
    return { name: 'Quận 2', source: 'Khu Đô Thị Mới Thủ Thiêm', confidence: 0.99, venueHint: 'Khu Đô Thị Mới Thủ Thiêm - Quảng Trường Sông Sài Gòn (Thủ Thiêm River Park)' };
  }
  if (clean.includes('global city') || clean.includes('nhạc nước')) {
    return { name: 'Quận 2', source: 'The Global City', confidence: 0.99, venueHint: 'The Global City - Kênh Dầu Khí Water Canal (Sân Khấu Nhạc Nước Ngoài Trời)' };
  }
  if (clean.includes('sala')) {
    return { name: 'Quận 2', source: 'Khu Đô Thị Sala', confidence: 0.99, venueHint: 'Khu Đô Thị Sala - Công Viên Sala Park (Đại Lộ Mai Chí Thọ)' };
  }
  if (clean.includes('thảo điền') || clean.includes('saigon outcast') || clean.includes('outcast')) {
    return { name: 'Quận 2', source: 'Saigon Outcast Thảo Điền', confidence: 0.99, venueHint: 'Saigon Outcast & Không Gian Nghệ Thuật Biểu Diễn Thảo Điền' };
  }

  for (const d of districtList) {
    const match = clean.match(d.pattern);
    if (match) return { name: d.name, source: match[0], confidence: 0.90 };
  }

  return null;
}

// ═══════════════════════════════════════════════════════════════
// 5. BƯỚC ĐỌC HIỂU TỰ ĐỘNG BẰNG AI (NLP PIPELINE NHẠC HỘI)
// ═══════════════════════════════════════════════════════════════
export function parseNaturalLanguageRequest(rawPrompt, lockedFields = {}) {
  const text = (rawPrompt || '').trim();
  const lower = text.toLowerCase();
  const now = new Date();
  const todayVN = new Date().toISOString().split('T')[0];

  const extracted = {};

  // 1. LOẠI HÌNH SỰ KIỆN (Chỉ 5 loại Nhạc hội & Bán vé)
  if (lockedFields.eventType) {
    extracted.eventType = { ...lockedFields.eventType, status: 'locked' };
  } else {
    if (lower.includes('đại nhạc hội') || lower.includes('festival') || lower.includes('edm') || lower.includes('ngoài trời')) {
      extracted.eventType = {
        code: 'MUSIC_FESTIVAL',
        value: 'Đại Nhạc Hội (Music Festival)',
        status: 'understood',
        confidence: 0.98,
        source_text: text.match(/đại nhạc hội|festival|edm|ngoài trời/i)?.[0] || 'đại nhạc hội'
      };
    } else if (lower.includes('fan meeting') || lower.includes('fanmeet') || lower.includes('họp fan') || lower.includes('fansign')) {
      extracted.eventType = {
        code: 'FAN_MEETING',
        value: 'Fan Meeting / Họp Mặt Người Hâm Mộ',
        status: 'understood',
        confidence: 0.98,
        source_text: text.match(/fan meeting|fanmeet|họp fan|fansign/i)?.[0] || 'fan meeting'
      };
    } else if (lower.includes('liveshow') || lower.includes('acoustic') || lower.includes('band nhạc') || lower.includes('rock')) {
      extracted.eventType = {
        code: 'LIVESHOW',
        value: 'Liveshow Ca Sĩ / Band Nhạc',
        status: 'understood',
        confidence: 0.96,
        source_text: text.match(/liveshow|acoustic|band nhạc|rock/i)?.[0] || 'liveshow'
      };
    } else if (lower.includes('concert') || lower.includes('đêm nhạc') || lower.includes('hòa nhạc') || lower.includes('tour')) {
      extracted.eventType = {
        code: 'CONCERT',
        value: 'Concert / Đêm Nhạc',
        status: 'understood',
        confidence: 0.95,
        source_text: text.match(/concert|đêm nhạc|hòa nhạc|tour/i)?.[0] || 'concert'
      };
    } else {
      extracted.eventType = {
        code: 'CONCERT',
        value: 'Concert / Đêm Nhạc',
        status: 'assumed',
        confidence: 0.70,
        source_text: 'Mặc định concert bán vé'
      };
    }
  }

  const currentTypeConfig = EVENT_TYPE_CONFIGS[extracted.eventType.code] || EVENT_TYPE_CONFIGS.CONCERT;

  // 2. SỐ KHÁN GIẢ / VÉ PHÁT HÀNH
  if (lockedFields.guestCount) {
    extracted.guestCount = { ...lockedFields.guestCount, status: 'locked' };
  } else {
    const guestMatch = text.match(/(\d+(?:\.\d+)?)\s*(khách|vé|người|khán giả|pax|chỗ)/i);
    if (guestMatch) {
      let guests = parseInt(guestMatch[1].replace(/\./g, ''), 10);
      if (guests < 50 && guestMatch[1].includes('.')) {
        guests = Math.round(parseFloat(guestMatch[1]) * 1000);
      }
      extracted.guestCount = {
        value: guests,
        status: 'understood',
        confidence: 0.99,
        source_text: guestMatch[0]
      };
    } else {
      extracted.guestCount = {
        value: null,
        status: 'missing',
        confidence: 0,
        source_text: ''
      };
    }
  }

  // 3. NGÂN SÁCH / GIÁ VÉ DỰ KIẾN
  if (lockedFields.budget) {
    extracted.budget = { ...lockedFields.budget, status: 'locked' };
  } else {
    const moneyNorm = normalizeMoneyVietnamese(text);
    if (moneyNorm) {
      extracted.budget = {
        value: moneyNorm.value,
        status: 'understood',
        confidence: moneyNorm.confidence,
        source_text: moneyNorm.source
      };
    } else {
      extracted.budget = {
        value: null,
        status: 'missing',
        confidence: 0,
        source_text: ''
      };
    }
  }

  // 4. NGÀY TỔ CHỨC
  if (lockedFields.expectedDate) {
    extracted.expectedDate = { ...lockedFields.expectedDate, status: 'locked' };
  } else {
    const dateNorm = normalizeDateVietnamese(text, now);
    if (dateNorm) {
      const isPast = dateNorm.isoDate < todayVN;
      extracted.expectedDate = {
        value: dateNorm.isoDate,
        day: dateNorm.day,
        month: dateNorm.month,
        year: dateNorm.year,
        status: isPast ? 'conflict' : 'understood',
        confidence: dateNorm.confidence,
        source_text: dateNorm.source,
        errorMessage: isPast ? `Ngày ${dateNorm.day}/${dateNorm.month}/${dateNorm.year} đã ở trong quá khứ so với hôm nay (${todayVN})!` : null,
        lunarInfo: convertSolarToLunar(dateNorm.day, dateNorm.month, dateNorm.year)
      };
    } else {
      extracted.expectedDate = {
        value: null,
        status: 'missing',
        confidence: 0,
        source_text: ''
      };
    }
  }

  // 5. KHU VỰC & ĐỊA ĐIỂM
  if (lockedFields.locationDistrict) {
    extracted.locationDistrict = { ...lockedFields.locationDistrict, status: 'locked' };
  } else {
    const districtNorm = normalizeDistrictVietnamese(text);
    if (districtNorm) {
      extracted.locationDistrict = {
        value: districtNorm.name,
        status: 'understood',
        confidence: districtNorm.confidence,
        source_text: districtNorm.source
      };
      if (districtNorm.venueHint) {
        extracted.venueSpecific = {
          value: districtNorm.venueHint,
          status: 'understood',
          confidence: 0.99,
          source_text: districtNorm.source
        };
      }
    } else {
      extracted.locationDistrict = {
        value: null,
        status: 'missing',
        confidence: 0,
        source_text: ''
      };
    }
  }

  // 6. NHU CẦU KỸ THUẬT BỔ SUNG (Line Array, Laser, Màn LED, Máy phát...)
  const detectedTech = [];
  if (lower.includes('line array') || lower.includes('âm thanh')) detectedTech.push('sound');
  if (lower.includes('laser') || lower.includes('ánh sáng') || lower.includes('beam')) detectedTech.push('lighting');
  if (lower.includes('led') || lower.includes('màn hình')) detectedTech.push('led');
  if (lower.includes('máy phát') || lower.includes('điện')) detectedTech.push('power');
  if (lower.includes('an ninh') || lower.includes('bảo vệ') || lower.includes('mojo')) detectedTech.push('security');
  if (lower.includes('sân khấu') || lower.includes('truss')) detectedTech.push('stage');

  extracted.technicalRequirements = {
    keys: detectedTech.length > 0 ? detectedTech : currentTypeConfig.defaultTechnicalNeeds,
    status: detectedTech.length > 0 ? 'understood' : 'assumed',
    source_text: detectedTech.join(', ') || 'Theo gói kỹ thuật chuẩn loại hình'
  };

  // 7. HÌNH THỨC BÁN VÉ
  let detectedTicketingModel = 'LUMINA_100';
  if (lower.includes('tự bán') || lower.includes('kênh riêng') || lower.includes('đối tác bán')) {
    detectedTicketingModel = 'PARTNER_100';
  } else if (lower.includes('chia') || lower.includes('kết hợp') || lower.includes('hybrid')) {
    detectedTicketingModel = 'HYBRID';
  }
  extracted.ticketingModel = {
    value: detectedTicketingModel,
    status: 'understood',
    source_text: detectedTicketingModel === 'LUMINA_100' ? 'Lumina bán vé 100%' : detectedTicketingModel === 'PARTNER_100' ? 'Đối tác tự bán vé 100%' : 'Kết hợp chia kênh'
  };

  // TIÊU ĐỀ SỰ KIỆN TỰ ĐỘNG
  const typeLabel = extracted.eventType.value || 'Concert';
  const guestsLabel = extracted.guestCount.value ? `${extracted.guestCount.value.toLocaleString('vi-VN')} vé` : '';
  const districtLabel = extracted.locationDistrict.value || '';
  const dateLabel = extracted.expectedDate.value 
    ? `${String(extracted.expectedDate.day).padStart(2, '0')}/${String(extracted.expectedDate.month).padStart(2, '0')}/${extracted.expectedDate.year}` 
    : '';

  const autoGeneratedTitle = [typeLabel, guestsLabel, districtLabel, dateLabel].filter(Boolean).join(' - ');

  // CẢNH BÁO THỜI GIAN CHUẨN BỊ
  let leadDaysWarning = null;
  if (currentTypeConfig && extracted.expectedDate.value && extracted.expectedDate.status !== 'conflict') {
    const targetDateObj = new Date(extracted.expectedDate.value);
    const diffDays = Math.round((targetDateObj - now) / (24 * 3600 * 1000));
    if (diffDays < currentTypeConfig.leadDaysMin) {
      leadDaysWarning = {
        leadDaysDiff: diffDays,
        leadDaysMin: currentTypeConfig.leadDaysMin,
        message: `⚠️ Thời gian chuẩn bị khá gấp (${diffDays} ngày nữa diễn ra). Đối với "${currentTypeConfig.name}", thời gian xin giấy phép biểu diễn, dàn dựng sân khấu và mở bán vé tối thiểu là ${currentTypeConfig.leadDaysMin} ngày. Lumina sẽ kích hoạt quy trình ưu tiên khẩn cấp!`
      };
    }
  }

  // CÂU HỎI LÀM RÕ (TỐI ĐA 3 CÂU)
  const questionsToAsk = [];

  if (extracted.expectedDate.status === 'conflict') {
    questionsToAsk.push({
      field: 'expectedDate',
      question: `Ngày bạn nhập (${extracted.expectedDate.source_text}) đã ở trong quá khứ. Bạn muốn dời sang thời điểm nào?`,
      options: ['Tháng sau', 'Quý tới', 'Chọn ngày cụ thể trên lịch']
    });
  } else if (extracted.expectedDate.status === 'missing') {
    questionsToAsk.push({
      field: 'expectedDate',
      question: 'Bạn dự kiến tổ chức đêm nhạc vào ngày hoặc tháng nào?',
      options: ['Tháng 11/2026', 'Tháng 12/2026', 'Đầu năm 2027']
    });
  }

  if (extracted.locationDistrict.status === 'missing') {
    questionsToAsk.push({
      field: 'locationDistrict',
      question: 'Bạn ưu tiên tổ chức tại quận / khu vực nào tại TP.HCM?',
      options: ['Quận 7 (SECC)', 'Tân Bình (SVĐ QK7)', 'Quận 11 (Phú Thọ)', 'Quận 1 (Trung tâm)', 'Quận 10 (Lan Anh)']
    });
  }

  if (extracted.guestCount.status === 'missing') {
    questionsToAsk.push({
      field: 'guestCount',
      question: 'Quy mô số lượng khán giả / vé dự kiến phát hành là bao nhiêu?',
      options: ['800 vé (Acoustic / Nhà hát)', '2.000 - 3.500 vé (Liveshow)', '5.000+ vé (Đại nhạc hội ngoài trời)']
    });
  }

  return {
    rawPrompt: text,
    fields: extracted,
    autoTitle: autoGeneratedTitle,
    typeConfig: currentTypeConfig,
    leadDaysWarning,
    questionsToAsk: questionsToAsk.slice(0, 3)
  };
}

/**
 * Lọc địa điểm theo bản nháp Nhạc Hội: Sức chứa, loại hình biểu diễn, khu vực
 */
export function filterVenuesForDraft(draftFields, typeConfig) {
  const reqDistrict = (draftFields.locationDistrict?.value || '').toLowerCase().trim();
  const guestCount = draftFields.guestCount?.value || 1000;
  const eventCode = draftFields.eventType?.code || 'CONCERT';

  // 1. Tìm các địa điểm đúng quận
  const directMatches = VENUE_DATABASE.filter(v => {
    if (!v.types.includes(eventCode) && !v.types.includes('CONCERT')) return false;
    if (reqDistrict && !v.district.toLowerCase().includes(reqDistrict)) return false;
    return guestCount <= v.capacityMax && v.capacityMin <= guestCount * 1.5;
  }).map(v => ({
    ...v,
    isDirectDistrict: true,
    distanceKm: 0,
    reasons: [
      `✓ Khớp đúng khu vực ${v.district}`,
      `✓ Sức chứa tối đa ${v.capacityMax.toLocaleString('vi-VN')} khán giả (Đạt tải ${Math.round((guestCount / v.capacityMax) * 100)}%)`,
      `✓ Điện công suất ${v.logistics.powerKW}, trần ${v.logistics.ceilingHeight}, tải trọng xe ${v.logistics.loadingDocks} cửa bốc dỡ`
    ]
  }));

  if (directMatches.length > 0) {
    return {
      hasDirectMatches: true,
      message: `Tìm thấy ${directMatches.length} địa điểm đối tác chuyên dụng tại ${draftFields.locationDistrict?.value || 'khu vực yêu cầu'}:`,
      venues: directMatches.slice(0, 3)
    };
  }

  // 2. Tra cứu quận lân cận
  const reqKey = reqDistrict.toLowerCase().replace(/quận\s*/, 'quận ').trim();
  const neighborDistricts = DISTRICT_DISTANCES[reqKey] || { 'quận 1': 3.5, 'quận 3': 3.0, 'quận 10': 3.0, 'tân bình': 4.5, 'quận 7': 6.0 };

  const neighborMatches = [];

  for (const [neighborName, distKm] of Object.entries(neighborDistricts)) {
    const venuesInNeighbor = VENUE_DATABASE.filter(v => {
      if (!v.types.includes(eventCode) && !v.types.includes('CONCERT')) return false;
      return v.district.toLowerCase().includes(neighborName);
    });

    for (const v of venuesInNeighbor) {
      neighborMatches.push({
        ...v,
        isDirectDistrict: false,
        distanceKm: distKm,
        reasons: [
          `ℹ️ Khu vực lân cận ${v.district} (cách ${draftFields.locationDistrict?.value || 'nơi yêu cầu'} khoảng ${distKm} km)`,
          `✓ Sức chứa tối đa ${v.capacityMax.toLocaleString('vi-VN')} khán giả`,
          `✓ Cơ sở hạ tầng: ${v.logistics.powerKW}, ${v.logistics.loadingDocks} cửa container chuyên dụng`
        ]
      });
    }
  }

  neighborMatches.sort((a, b) => a.distanceKm - b.distanceKm);

  return {
    hasDirectMatches: false,
    message: reqDistrict 
      ? `Khu vực ${draftFields.locationDistrict?.value} chủ yếu là hội trường văn hóa. Gợi ý các sân khấu và nhà thi đấu nhạc hội lân cận đáp ứng chuẩn âm thanh & tải trọng:`
      : 'Gợi ý các địa điểm chuyên dụng cho sự kiện âm nhạc và bán vé:',
    venues: neighborMatches.slice(0, 3)
  };
}
