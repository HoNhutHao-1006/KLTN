/**
 * Lumina EMS - Backend NLP Event Parser Service
 * Chuẩn hóa ngày, tiền, khu vực, loại hình và kiểm tra hợp lệ theo múi giờ Asia/Ho_Chi_Minh
 */

// Bảng cấu hình sự kiện âm nhạc & bán vé do Lumina EMS quản lý
const EVENT_TYPE_CONFIGS = {
  MUSIC_FESTIVAL: {
    code: 'MUSIC_FESTIVAL',
    name: 'Đại Nhạc Hội (Music Festival)',
    leadDaysMin: 45,
    refPriceMin: 200000,
    refPriceMax: 600000,
    defaultSeating: 'STAND_SEAT'
  },
  CONCERT: {
    code: 'CONCERT',
    name: 'Concert / Arena Show',
    leadDaysMin: 30,
    refPriceMin: 300000,
    refPriceMax: 800000,
    defaultSeating: 'TIERED_SEATING'
  },
  LIVESHOW: {
    code: 'LIVESHOW',
    name: 'Liveshow / Nhà Hát Biểu Diễn',
    leadDaysMin: 21,
    refPriceMin: 250000,
    refPriceMax: 500000,
    defaultSeating: 'THEATER'
  },
  FAN_MEETING: {
    code: 'FAN_MEETING',
    name: 'Fan Meeting / Họp Mặt Nghệ Sĩ',
    leadDaysMin: 14,
    refPriceMin: 180000,
    refPriceMax: 350000,
    defaultSeating: 'THEATER'
  },
  TICKETING_OTHER: {
    code: 'TICKETING_OTHER',
    name: 'Sự Kiện Bán Vé Khác (EDM / Showcase)',
    leadDaysMin: 14,
    refPriceMin: 150000,
    refPriceMax: 400000,
    defaultSeating: 'STANDING'
  }
};

function normalizeMoney(text) {
  if (!text) return null;
  const clean = text.toLowerCase().replace(/,/g, '.');

  const tyMatch = clean.match(/(\d+(?:\.\d+)?)\s*(tỷ|ti|ty)/i);
  if (tyMatch) {
    const val = parseFloat(tyMatch[1]) * 1000000000;
    return { value: Math.round(val), source: tyMatch[0], confidence: 0.98 };
  }

  const trMatch = clean.match(/(\d+(?:\.\d+)?)\s*(triệu|trieu|tr)/i);
  if (trMatch) {
    const val = parseFloat(trMatch[1]) * 1000000;
    return { value: Math.round(val), source: trMatch[0], confidence: 0.98 };
  }

  const numMatch = clean.match(/(\d{1,3}(?:\.\d{3}){2,})/);
  if (numMatch) {
    const val = parseInt(numMatch[1].replace(/\./g, ''), 10);
    return { value: val, source: numMatch[0], confidence: 0.95 };
  }

  return null;
}

function normalizeDate(text, referenceDate = new Date()) {
  if (!text) return null;
  const clean = text.toLowerCase();

  const dmyMatch = clean.match(/(\b\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4}\b)/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10);
    const year = parseInt(dmyMatch[3], 10);
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12 && year >= 2020 && year <= 2040) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { isoDate: dateStr, day, month, year, source: dmyMatch[0], confidence: 0.99 };
    }
  }

  const textDateMatch = clean.match(/(?:ngày\s+)?(\d{1,2})\s+tháng\s+(\d{1,2})(?:\s+năm|\s*,)?\s*(\d{4})?/);
  if (textDateMatch) {
    const day = parseInt(textDateMatch[1], 10);
    const month = parseInt(textDateMatch[2], 10);
    const year = textDateMatch[3] ? parseInt(textDateMatch[3], 10) : referenceDate.getFullYear();
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { isoDate: dateStr, day, month, year, source: textDateMatch[0], confidence: 0.96 };
    }
  }

  if (clean.includes('tuần sau') || clean.includes('tuan sau')) {
    const now = new Date(referenceDate);
    let targetDayOfWeek = 6;
    let sourceMatch = 'tuần sau';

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

    return { isoDate: dateStr, day, month, year, source: sourceMatch, confidence: 0.90 };
  }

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
    return { isoDate: dateStr, day, month, year, source: endMonthMatch[0], confidence: 0.85 };
  }

  return null;
}

function normalizeDistrict(text) {
  if (!text) return null;
  const clean = text.toLowerCase();

  // Danh sách đầy đủ 24 quận huyện TP.HCM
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
    { pattern: /bình\s*tân|binh\s*tan/i, name: 'Bình Tân' },
    { pattern: /thủ\s*đức|thu\s*duc/i, name: 'Thủ Đức' },
    { pattern: /hóc\s*môn|hoc\s*mon/i, name: 'Hóc Môn' },
    { pattern: /bình\s*chánh|binh\s*chanh/i, name: 'Bình Chánh' },
    { pattern: /củ\s*chi|cu\s*chi/i, name: 'Củ Chi' },
    { pattern: /nhà\s*bè|nha\s*be/i, name: 'Nhà Bè' },
    { pattern: /cần\s*giờ|can\s*gio/i, name: 'Cần Giờ' }
  ];

  // 1. Ưu tiên cao nhất: Chỉ định rõ địa điểm/khu vực (VD: "Địa điểm tham khảo: quận 5", "Địa điểm: quận 5", "Khu vực: Quận 10", "Tại/ở: Quận 5")
  const explicitMatch = clean.match(/(?:địa\s*điểm|khu\s*vực|nơi\s*tổ\s*chức)\s*(?:tham\s*khảo|ưu\s*tiên|chính|dự\s*kiến)?\s*[:\-\=]?\s*([^,\.\n\r;]+)/i);
  if (explicitMatch && explicitMatch[1]) {
    const targetSegment = explicitMatch[1];
    for (const d of districtList) {
      const match = targetSegment.match(d.pattern);
      if (match) {
        return { name: d.name, source: explicitMatch[0], confidence: 0.99 };
      }
    }
  }

  // 2. Ưu tiên thứ hai: Câu chỉ định "ở / tại / quanh / thuộc + Quận..."
  const atMatch = clean.match(/(?:ở|tại|thuộc|quanh|khu\s*vực)\s+([a-zA-Z0-9\sà-ỹÀ-Ỹ]{1,25})/i);
  if (atMatch && atMatch[1]) {
    const targetSegment = atMatch[1];
    for (const d of districtList) {
      const match = targetSegment.match(d.pattern);
      if (match) {
        return { name: d.name, source: atMatch[0], confidence: 0.98 };
      }
    }
  }

  // 3. Quét toàn văn bản có loại trừ các cụm từ mô tả giao thông "kết nối sang", "hướng về"
  const cleanWithoutTraffic = clean.replace(/(?:kết\s*nối|giao\s*thông|thuận\s*tiện|hướng)\s+(?:sang|về|đến|tới)[^;\.\n\r]+/gi, '');
  for (const d of districtList) {
    const match = cleanWithoutTraffic.match(d.pattern);
    if (match) {
      return { name: d.name, source: match[0], confidence: 0.95 };
    }
  }

  // 4. Quét fallback nếu không có gì khác
  for (const d of districtList) {
    const match = clean.match(d.pattern);
    if (match) {
      return { name: d.name, source: match[0], confidence: 0.90 };
    }
  }

  if (clean.includes('secc')) return { name: 'Quận 7', source: 'SECC Q7', confidence: 0.99 };
  return null;
}

function parsePromptBackend(rawPrompt) {
  const text = (rawPrompt || '').trim();
  const lower = text.toLowerCase();
  const todayVN = new Date().toISOString().split('T')[0];

  const result = {
    eventType: { value: null, status: 'missing', source_text: '', confidence: 0 },
    guestCount: { value: null, status: 'missing', source_text: '', confidence: 0 },
    budget: { value: null, status: 'missing', source_text: '', confidence: 0 },
    expectedDate: { value: null, status: 'missing', source_text: '', confidence: 0 },
    locationDistrict: { value: null, status: 'missing', source_text: '', confidence: 0 },
    specialRequirements: { value: null, status: 'missing', source_text: '', confidence: 0 }
  };

  // 1. Loại hình (Chuyên biệt cho Âm nhạc & Bán vé)
  if (lower.includes('đại nhạc hội') || lower.includes('music festival') || lower.includes('festival ngoài trời') || lower.includes('lễ hội âm nhạc')) {
    result.eventType = { code: 'MUSIC_FESTIVAL', value: 'Đại Nhạc Hội (Music Festival)', status: 'understood', source_text: text.match(/đại nhạc hội|music festival|lễ hội âm nhạc/i)?.[0] || 'đại nhạc hội', confidence: 0.98 };
  } else if (lower.includes('concert') || lower.includes('arena show') || lower.includes('hòa nhạc')) {
    result.eventType = { code: 'CONCERT', value: 'Concert / Arena Show', status: 'understood', source_text: text.match(/concert|arena show|hòa nhạc/i)?.[0] || 'concert', confidence: 0.98 };
  } else if (lower.includes('liveshow') || lower.includes('live show') || lower.includes('minishow')) {
    result.eventType = { code: 'LIVESHOW', value: 'Liveshow / Nhà Hát Biểu Diễn', status: 'understood', source_text: text.match(/liveshow|live show|minishow/i)?.[0] || 'liveshow', confidence: 0.95 };
  } else if (lower.includes('fan meeting') || lower.includes('fan-meeting') || lower.includes('họp fan') || lower.includes('giao lưu')) {
    result.eventType = { code: 'FAN_MEETING', value: 'Fan Meeting / Họp Mặt Nghệ Sĩ', status: 'understood', source_text: text.match(/fan meeting|họp fan/i)?.[0] || 'fan meeting', confidence: 0.98 };
  } else if (lower.includes('bán vé') || lower.includes('showcase') || lower.includes('edm') || lower.includes('stand-up')) {
    result.eventType = { code: 'TICKETING_OTHER', value: 'Sự Kiện Bán Vé Khác (EDM / Showcase)', status: 'understood', source_text: text.match(/bán vé|showcase|edm/i)?.[0] || 'bán vé', confidence: 0.92 };
  } else if (lower.includes('nhạc') || lower.includes('music')) {
    result.eventType = { code: 'CONCERT', value: 'Concert / Arena Show', status: 'understood', source_text: 'nhạc', confidence: 0.85 };
  }

  // 2. Số khán giả / vé dự kiến
  const guestMatch = text.match(/(\d+[\.\d+]*)\s*(khán giả|vé|người xem|chỗ ngồi|seat|pax|khách)/i);
  if (guestMatch) {
    const rawNum = guestMatch[1].replace(/\./g, '');
    result.guestCount = { value: parseInt(rawNum, 10), status: 'understood', source_text: guestMatch[0], confidence: 0.99 };
  }

  // 3. Ngân sách
  const money = normalizeMoney(text);
  if (money) {
    result.budget = { value: money.value, status: 'understood', source_text: money.source, confidence: money.confidence };
  }

  // 4. Ngày tổ chức
  const dateNorm = normalizeDate(text);
  if (dateNorm) {
    const isPast = dateNorm.isoDate < todayVN;
    result.expectedDate = {
      value: dateNorm.isoDate,
      status: isPast ? 'conflict' : 'understood',
      source_text: dateNorm.source,
      confidence: dateNorm.confidence,
      errorMessage: isPast ? `Ngày ${dateNorm.day}/${dateNorm.month}/${dateNorm.year} đã ở trong quá khứ so với hôm nay (${todayVN})!` : null
    };
  }

  // 5. Khu vực
  const district = normalizeDistrict(text);
  if (district) {
    result.locationDistrict = { value: district.name, status: 'understood', source_text: district.source, confidence: district.confidence };
  }

  // 6. Nhu cầu thêm
  const tags = [];
  if (lower.includes('máy chiếu') || lower.includes('may chieu')) tags.push('Cần máy chiếu');
  if (lower.includes('mc')) tags.push('MC');
  if (lower.includes('ban nhạc') || lower.includes('acoustic')) tags.push('Ban nhạc');
  if (lower.includes('secc')) tags.push('SECC');
  if (tags.length > 0) {
    result.specialRequirements = { value: tags.join(', '), status: 'understood', source_text: tags.join(', '), confidence: 0.95 };
  }

  return result;
}

module.exports = {
  EVENT_TYPE_CONFIGS,
  normalizeMoney,
  normalizeDate,
  normalizeDistrict,
  parsePromptBackend
};
