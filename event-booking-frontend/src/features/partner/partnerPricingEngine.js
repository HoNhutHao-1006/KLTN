/**
 * Lumina EMS - B2B Music Event Catalog Pricing Engine
 * 
 * NGUYÊN TẮC BẢO MẬT & KINH DOANH:
 * 1. Giá các phương án và bảng bóc tách ĐƯỢC TÍNH TỪ DANH MỤC DỊCH VỤ + BIÊN LÃI (MARGIN),
 *    TUYỆT ĐỐI KHÔNG nhân hệ số cố định với ngân sách (0.8 / 1.0 / 1.35 * budget)
 *    và KHÔNG chia tỷ lệ cố định theo ngân sách.
 * 2. Đổi ngân sách mục tiêu KHÔNG làm đổi đơn giá/thành tiền 3 gói, chỉ thay đổi độ lệch (diff).
 * 3. Đơn giá hiển thị nhân số lượng PHẢI BẰNG ĐÚNG thành tiền: Đơn giá x Số lượng = Thành tiền.
 * 4. Tổng các hạng mục khớp 100% với Tổng trước thuế.
 * 5. VAT được tính riêng rõ ràng: Tổng trước thuế + Thuế VAT (8%) = Tổng thanh toán đã gồm VAT.
 * 6. Đối tác B2B TUYỆT ĐỐI KHÔNG thấy tên nhà cung cấp, giá vốn NCC hay biên lãi nội bộ.
 */

export const LUMINA_BANK_CONFIG = {
  bankId: 'MB',
  bankName: 'Ngân hàng TMCP Quân Đội (MBBank)',
  bankShortName: 'MBBank',
  accountNumber: '0974174376',
  accountHolder: 'HO NHUT HAO',
  branch: 'Chi nhánh TP.HCM',
  swiftCode: 'MSCBVNVX',
  vatRate: 0.08, // 8% theo quy định
  defaultDepositRate: 30 // 30%
};

// Danh mục kỹ thuật & mặt bằng cơ sở (Đơn giá chuẩn nội bộ)
const VENDOR_BASE_CATALOG = {
  // 1. Mặt bằng địa điểm
  VENUE: {
    SECC: { name: 'Sân bãi & Sảnh chính: Trung Tâm Hội Chợ & Triển Lãm Sài Gòn (SECC - Q.7)', base: 80000000 },
    QK7: { name: 'Mặt bằng sân vận động: Sân Vận Động Quân Khu 7 (Tân Bình)', base: 100000000 },
    PHUTHO: { name: 'Nhà thi đấu thể thao: Nhà Thi Đấu Phú Thọ (Q.11)', base: 75000000 },
    DEFAULT: { name: 'Mặt bằng sân khấu nhạc hội tiêu chuẩn cao cấp', base: 85000000 }
  },
  // 2. Kỹ thuật âm thanh Line Array
  SOUND: {
    BASIC: { name: 'Gói Line Array 12 tops + 6 subs + Hệ thống Monitor in-ear tiêu chuẩn', base: 45000000, desc: 'Phủ âm đều cho 1.000 - 2.000 khán giả, FOH Digital' },
    STANDARD: { name: 'Hệ thống Line Array JBL VTX 16 tops + 8 subs kép FOH chuyên dụng', base: 70000000, desc: 'Chuẩn biểu diễn Concert chuyên nghiệp, độ méo tiếng cực thấp' },
    PREMIUM: { name: 'Full Concert Rig 24 tops + Tháp Delay Tower + Bàn mixer FOH Digico', base: 105000000, desc: 'Đẳng cấp đại nhạc hội Mega Concert ngoài trời > 5.000 khách' }
  },
  // 3. Ánh sáng, Laser & Hiệu ứng
  LIGHTING: {
    BASIC: { name: 'Màn hình LED P3 (24m²) + 24 Đèn Moving Beam + DMX lập trình', base: 36000000, desc: '24 Beam 380W + 36 Par LED Full Color' },
    STANDARD: { name: '32 Đèn Moving Beam 450W + 2 Laser 10W + 4 Cột pháo sáng lạnh', base: 48000000, desc: 'Hệ thống visual lập trình theo từng bài hát và cue nhạc' },
    PREMIUM: { name: '64 Moving Beam + 4 Laser 30W + Khói lạnh CO2 + Pháo sáng Sparkular', base: 72000000, desc: 'Hiệu ứng visual 3D sân khấu đỉnh cao chuẩn quốc tế' }
  },
  // 4. Sân khấu & Màn hình LED
  STAGE_LED: {
    BASIC: { name: 'Sân khấu 10x8m khung truss nhôm + Backdrop LED P3 phẳng 24m²', base: 38000000, desc: 'Khung truss nhôm đúc chịu lực cao, LED P3 indoor/outdoor' },
    STANDARD: { name: 'Sân khấu biểu diễn 14x10m + Màn LED P2.5 siêu nét 36m² (Visual 3D)', base: 52000000, desc: 'Thiết kế visual motion 3D theo kịch bản âm nhạc' },
    PREMIUM: { name: 'Sân khấu 3D 18x12m + Màn LED P2.5 cong 84m² (3D Visual Mapping)', base: 85000000, desc: 'LED cong panorama siêu rộng + Ekip Livestream 4K 5 máy' }
  },
  // 5. An ninh & Hàng rào phân luồng
  SECURITY: {
    BASIC: { name: 'Hàng rào an ninh phân luồng + Đội bảo an cơ động 15 nhân sự', base: 14000000, desc: 'Kiểm soát luồng vé và an ninh khán phòng' },
    STANDARD: { name: 'Hàng rào Mojo Barricade chống tràn + 25 Vệ sĩ cơ động kiểm soát', base: 22000000, desc: 'Hàng rào Mojo tiêu chuẩn quốc tế chống chèn ép khu vực Fanzone' },
    PREMIUM: { name: '2 Máy phát điện 500kVA hòa đồng bộ + 60 Vệ sĩ cơ động + Cổng từ an ninh', base: 42000000, desc: 'Hệ thống điện dự phòng kép và an ninh toàn diện' }
  },
  // 6. Cổng kiểm soát vé & Vận hành
  TICKETING_PER_TICKET: {
    BASIC: 25000,    // 25.000đ/vé
    STANDARD: 30000, // 30.000đ/vé
    PREMIUM: 35000   // 35.000đ/vé
  }
};

// Biên lãi gộp dịch vụ của Lumina EMS
const LUMINA_MARGINS = {
  BASIC: 0.16,    // 16% margin
  STANDARD: 0.18, // 18% margin
  PREMIUM: 0.20   // 20% margin
};

/**
 * Xây dựng báo giá 3 phương án chuẩn xác từ danh mục dịch vụ (Catalog-based)
 * @param {Object} proposal Yêu cầu sự kiện của đối tác (guestCount, location, eventType, budget, ...)
 * @returns {Object} 3 phương án báo giá chuẩn hóa
 */
export function calculateCatalogQuotationPlans(proposal = {}) {
  const guestCount = Math.max(100, Number(proposal.guestCount) || 2000);
  const targetBudget = Number(proposal.budget) || 350000000;
  const locationStr = (proposal.expectedLocation || proposal.location || '').toUpperCase();

  // Xác định địa điểm phù hợp trong danh mục
  let venueKey = 'DEFAULT';
  if (locationStr.includes('7') || locationStr.includes('SECC')) venueKey = 'SECC';
  else if (locationStr.includes('TÂN BÌNH') || locationStr.includes('QK7') || locationStr.includes('QUÂN KHU 7')) venueKey = 'QK7';
  else if (locationStr.includes('11') || locationStr.includes('PHÚ THỌ')) venueKey = 'PHUTHO';

  const venueBase = VENDOR_BASE_CATALOG.VENUE[venueKey] || VENDOR_BASE_CATALOG.VENUE.DEFAULT;

  // Tính toán chi tiết cho từng gói (BASIC / STANDARD / PREMIUM)
  const buildPlan = (planKey, planName, planTag, planColor, summary, aiExplanation) => {
    const margin = LUMINA_MARGINS[planKey];
    const soundItem = VENDOR_BASE_CATALOG.SOUND[planKey];
    const lightItem = VENDOR_BASE_CATALOG.LIGHTING[planKey];
    const stageItem = VENDOR_BASE_CATALOG.STAGE_LED[planKey];
    const secItem = VENDOR_BASE_CATALOG.SECURITY[planKey];
    const ticketRate = VENDOR_BASE_CATALOG.TICKETING_PER_TICKET[planKey];

    // Đơn giá bán = Đơn giá NCC x (1 + Biên lãi) (Làm tròn đến 100.000đ)
    const roundTo100k = (val) => Math.round((val * (1 + margin)) / 100000) * 100000;

    // Chi phí địa điểm theo gói (Basic thuê nửa ngày/chuẩn, Standard/Premium thuê trọn ngày setup)
    const venueMultiplier = planKey === 'BASIC' ? 0.85 : planKey === 'STANDARD' ? 1.0 : 1.25;
    const venuePrice = Math.round((venueBase.base * venueMultiplier * (1 + margin)) / 100000) * 100000;

    const soundPrice = roundTo100k(soundItem.base);
    const lightPrice = roundTo100k(lightItem.base);
    const stagePrice = roundTo100k(stageItem.base);
    const secPrice = roundTo100k(secItem.base);

    // Kênh bán vé & kiểm soát cửa QR (tính theo số lượng khách/vé)
    const ticketUnitPrice = ticketRate; // đơn giá cố định
    const ticketTotal = guestCount * ticketUnitPrice;

    const items = [
      {
        category: 'Mặt Bằng & Địa Điểm',
        name: `${venueBase.name} (Bàn giao hoàn thiện kỹ thuật)`,
        unitPrice: venuePrice,
        qty: 1,
        total: venuePrice
      },
      {
        category: 'Kỹ Thuật Sân Khấu & Âm Thanh',
        name: soundItem.name,
        unitPrice: soundPrice,
        qty: 1,
        total: soundPrice
      },
      {
        category: 'Ánh Sáng & Hiệu Ứng Sân Khấu',
        name: lightItem.name,
        unitPrice: lightPrice,
        qty: 1,
        total: lightPrice
      },
      {
        category: 'Màn Hình LED & Sân Khấu',
        name: stageItem.name,
        unitPrice: stagePrice,
        qty: 1,
        total: stagePrice
      },
      {
        category: 'An Ninh, Điện & Phân Luồng',
        name: secItem.name,
        unitPrice: secPrice,
        qty: 1,
        total: secPrice
      },
      {
        category: 'Hạ Tầng Vé & Soát Vé QR',
        name: `Kiểm soát vé QR bảo mật, cấp thẻ điện tử, nhân sự soát vé (${guestCount.toLocaleString('vi-VN')} vé)`,
        unitPrice: ticketUnitPrice,
        qty: guestCount,
        total: ticketTotal
      }
    ];

    // Tổng chi phí dịch vụ trước thuế
    const subtotal = items.reduce((sum, it) => sum + it.total, 0);
    // Thuế VAT 8%
    const vatAmount = Math.round(subtotal * LUMINA_BANK_CONFIG.vatRate);
    // Tổng thanh toán sau thuế
    const grandTotal = subtotal + vatAmount;

    // Chênh lệch so với ngân sách mục tiêu của khách
    const diff = subtotal - targetBudget;

    return {
      name: planName,
      tag: planTag,
      color: planColor,
      total: subtotal,          // Giá trước thuế (khớp với bảng bóc tách)
      subtotal: subtotal,       // Rõ ràng trước thuế
      vatRate: LUMINA_BANK_CONFIG.vatRate * 100, // 8%
      vatAmount: vatAmount,     // Tiền thuế VAT
      grandTotal: grandTotal,   // Tổng thanh toán đã gồm VAT
      diff: diff,               // Độ lệch so với ngân sách mục tiêu
      summary,
      aiExplanation,
      items
    };
  };

  const plans = {
    BASIC: buildPlan(
      'BASIC',
      'Phương Án 1: Cơ Bản (Tiết Kiệm)',
      'Tối ưu ngân sách kỹ thuật',
      '#10B981',
      `Phù hợp đêm nhạc acoustic, liveshow vừa phải. Cấu hình Line Array 12 tops tiêu chuẩn, màn LED P3 phẳng 24m², sân khấu 10x8m.`,
      `Phương án này tối ưu chi phí bằng cách sử dụng Line Array 12 tops + 6 subs, màn LED P3 và địa điểm vừa vặn với quy mô ${guestCount.toLocaleString('vi-VN')} khán giả.`
    ),
    STANDARD: buildPlan(
      'STANDARD',
      'Phương Án 2: Tiêu Chuẩn (Khuyên Dùng)',
      'Chuẩn Concert biểu diễn chuyên nghiệp',
      'var(--spotlight, #00F0FF)',
      `Hệ thống Line Array JBL VTX chuyên dụng, Màn LED P2.5 siêu nét 36m², 32 Moving Beam + Laser show, Hàng rào Mojo Barricade.`,
      `Phương án này nâng cấp lên Line Array JBL VTX 16 tops + 8 subs kép, Màn LED P2.5 siêu nét trình chiếu Visual 3D và hàng rào Mojo Barricade chống tràn an toàn tuyệt đối.`
    ),
    PREMIUM: buildPlan(
      'PREMIUM',
      'Phương Án 3: Cao Cấp (VIP Experience)',
      'Đại nhạc hội Mega Concert đỉnh cao',
      '#A855F7',
      `Full Concert Rig 24 tops + tháp Delay Tower, Màn LED cong P2.5 84m² visual 3D mapping, 4 Laser 30W, 2 máy phát 500kVA hòa đồng bộ.`,
      `Phương án đẳng cấp phục vụ Mega Concert quy mô lớn, hệ thống âm thanh phủ đều với tháp Delay Tower và hiệu ứng visual 3D mapping chuẩn tour quốc tế.`
    )
  };

  return {
    partnerBudget: targetBudget,
    eventTitle: proposal.title || 'SpaceSpeakers Live Concert 2026',
    expectedLocation: proposal.expectedLocation || proposal.location || 'Trung tâm sự kiện TP.HCM',
    guestCount,
    quotedAt: new Date().toISOString(),
    pricingMethod: 'CATALOG_MARGIN_PRICING', // Đánh dấu tính theo danh mục và biên lãi
    preliminaryPlan: buildDefaultPreliminaryPlan(proposal),
    plans
  };
}

/**
 * Xây dựng hồ sơ Kế hoạch sơ bộ chuẩn cho Bước 3 & Bước 4
 * @param {Object} proposal Yêu cầu sự kiện của đối tác
 * @returns {Object} Kế hoạch sơ bộ bao gồm Concept, Tiến độ, Mặt bằng, Kỹ thuật, Nhân sự, Rủi ro
 */
export function buildDefaultPreliminaryPlan(proposal = {}) {
  const guestCount = Number(proposal.guestCount) || 500;
  const location = proposal.expectedLocation || proposal.location || 'Khu Đô Thị Sala, TP.HCM';
  const targetDate = proposal.expectedDate || proposal.date || '2027-01-26';
  const title = proposal.title || 'Sự kiện âm nhạc Lumina';

  return {
    concept: proposal.description || `Kế hoạch sơ bộ tổ chức ${title} quy mô ${guestCount.toLocaleString('vi-VN')} người tại ${location}`,
    targetDate,
    location,
    guestCount,
    eventType: proposal.eventType || 'PUBLIC',
    milestones: [
      { phase: 'T-15 Ngày', task: 'Khảo sát thực địa, đo đạc mặt bằng, kiểm tra công suất điện 3 pha và chuẩn bị hồ sơ cấp phép biểu diễn.' },
      { phase: 'T-7 Ngày', task: 'Chốt layout mặt bằng chi tiết, duyệt thiết kế visual 3D sân khấu, cấu hình âm thanh Line Array & ánh sáng DMX.' },
      { phase: 'T-1 Ngày', task: 'Thi công lắp dựng khung giàn Truss nhôm, sân khấu chính, màn hình LED P3 và hệ thống âm thanh biểu diễn.' },
      { phase: 'Ngày D (09:00 - 13:00)', task: 'Tổng duyệt kỹ thuật (Soundcheck / Rehearsal), căn chỉnh độ trễ âm học và khớp kịch bản visual.' },
      { phase: 'Ngày D (16:30 - 18:30)', task: 'Mở cửa đón khách, vận hành luồng check-in mã QR tự động, hướng dẫn khán đài và bảo đảm an ninh trật tự.' },
      { phase: 'Ngày D (19:00 - 22:30)', task: 'Chương trình diễn chính thức theo Live Rundown kịch bản và giám sát an toàn hiện trường.' },
      { phase: 'Ngày D+1 (23:00 - 06:00)', task: 'Tháo dỡ thiết bị an toàn, vệ sinh môi trường và bàn giao hoàn trả nguyên trạng mặt bằng.' }
    ],
    venueLayout: `Mặt bằng quy mô tiếp đón ${guestCount.toLocaleString('vi-VN')} người. Bố trí 01 Sân khấu trung tâm (14x10m), khu kỹ thuật FOH cách 25m, 02 cổng soát vé QR và 02 lối thoát hiểm khẩn cấp độc lập.`,
    technicalConfig: 'Hệ thống âm thanh biểu diễn Line Array chuyên dụng, hệ thống đèn Moving Beam 450W + Profile DMX, màn hình LED P3 cabin nhôm đúc chịu gió.',
    staffingAllocation: {
      management: '01 Giám Đốc Sự Kiện (Event Director) + 02 Điều Phối Hiện Trường (Stage Manager)',
      technical: '08 Kỹ sư âm thanh, ánh sáng & visual (FOH Engineers)',
      security: `${Math.max(8, Math.round(guestCount / 100))} Nhân viên an ninh trật tự & bảo vệ hiện trường`,
      checkin: `${Math.max(4, Math.round(guestCount / 250))} Nhân sự lễ tân kiểm soát vé check-in QR`,
      medical: '01 Đội y tế lưu động túc trực + 02 Nhân sự an toàn PCCC'
    },
    contingencyPlan: 'Trang bị 01 Máy phát điện dự phòng 250kVA tự động đóng ngắt ATS trong 10 giây; phương án bạt dù cơ động chống mưa cho khu kỹ thuật FOH.'
  };
}
