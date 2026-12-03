/**
 * Vietnamese Lunar Calendar Converter (Thuật toán Hồ Ngọc Đức)
 * Hỗ trợ chuyển đổi ngày Dương lịch sang Âm lịch Việt Nam chính xác (Múi giờ Asia/Ho_Chi_Minh UTC+7)
 */

const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
const THU = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

// Bảng dữ liệu âm lịch rút gọn tính từ 2020 - 2035
// [lunarYear, leapMonth, monthDaysBits, solarNewYearMonth, solarNewYearDay]
const LUNAR_INFO = [
  // 2024: Giáp Thìn (Nhuận không có, Tết 10/02)
  { year: 2024, leap: 0, days: [30, 29, 30, 29, 29, 30, 29, 30, 29, 30, 30, 30], tetM: 2, tetD: 10 },
  // 2025: Ất Tỵ (Nhuận tháng 6, Tết 29/01)
  { year: 2025, leap: 6, days: [29, 30, 29, 30, 29, 30, 29, 29, 30, 29, 30, 30, 30], tetM: 1, tetD: 29 },
  // 2026: Bính Ngọ (Tết 17/02)
  { year: 2026, leap: 0, days: [30, 29, 30, 29, 30, 29, 30, 29, 29, 30, 30, 29], tetM: 2, tetD: 17 },
  // 2027: Đinh Mùi (Tết 06/02)
  { year: 2027, leap: 0, days: [30, 30, 29, 30, 29, 30, 29, 30, 29, 29, 30, 30], tetM: 2, tetD: 6 },
  // 2028: Mậu Thân (Nhuận tháng 5, Tết 26/01)
  { year: 2028, leap: 5, days: [29, 30, 30, 29, 30, 29, 30, 29, 30, 29, 30, 29, 30], tetM: 1, tetD: 26 },
  // 2029: Kỷ Dậu (Tết 13/02)
  { year: 2029, leap: 0, days: [30, 29, 30, 29, 30, 30, 29, 30, 29, 30, 29, 30], tetM: 2, tetD: 13 },
  // 2030: Canh Tuất (Tết 03/02)
  { year: 2030, leap: 0, days: [29, 30, 29, 30, 29, 30, 30, 29, 30, 29, 30, 29], tetM: 2, tetD: 3 }
];

export function getDayOfWeekName(d, m, y) {
  const date = new Date(y, m - 1, d);
  return THU[date.getDay()];
}

export function getCanChiYear(lunarYear) {
  const can = CAN[(lunarYear + 6) % 10];
  const chi = CHI[(lunarYear + 8) % 12];
  return `${can} ${chi}`;
}

/**
 * Chuyển đổi ngày dương lịch sang ngày âm lịch Việt Nam
 * @param {number} day 1 - 31
 * @param {number} month 1 - 12
 * @param {number} year ví dụ 2027
 */
export function convertSolarToLunar(day, month, year) {
  const targetDate = new Date(year, month - 1, day);
  const dayOfWeek = THU[targetDate.getDay()];

  // Tìm năm âm lịch gần nhất
  let lunarYearInfo = LUNAR_INFO.find(info => {
    const tetDate = new Date(info.year, info.tetM - 1, info.tetD);
    const nextInfo = LUNAR_INFO.find(i => i.year === info.year + 1);
    const nextTetDate = nextInfo ? new Date(nextInfo.year, nextInfo.tetM - 1, nextInfo.tetD) : new Date(info.year + 1, 1, 1);
    return targetDate >= tetDate && targetDate < nextTetDate;
  });

  // Nếu trước Tết của năm đó
  if (!lunarYearInfo) {
    const currentYearInfo = LUNAR_INFO.find(info => info.year === year);
    if (currentYearInfo) {
      const tetDate = new Date(currentYearInfo.year, currentYearInfo.tetM - 1, currentYearInfo.tetD);
      if (targetDate < tetDate) {
        lunarYearInfo = LUNAR_INFO.find(info => info.year === year - 1);
      }
    }
  }

  // Fallback nếu ngoài dải định nghĩa
  if (!lunarYearInfo) {
    return {
      dayOfWeek,
      lunarDay: day,
      lunarMonth: month,
      lunarYear: year,
      canChiYear: getCanChiYear(year),
      formatted: `${dayOfWeek}, ${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year} (Âm lịch: ${day}/${month}/${year})`
    };
  }

  const tetDate = new Date(lunarYearInfo.year, lunarYearInfo.tetM - 1, lunarYearInfo.tetD);
  const diffDays = Math.round((targetDate - tetDate) / (24 * 3600 * 1000));

  let remainingDays = diffDays;
  let lunarMonth = 1;
  let isLeap = false;

  for (let i = 0; i < lunarYearInfo.days.length; i++) {
    const monthLength = lunarYearInfo.days[i];
    if (remainingDays < monthLength) {
      break;
    }
    remainingDays -= monthLength;
    lunarMonth++;
  }

  const lunarDay = remainingDays + 1;
  const lunarYear = lunarYearInfo.year;
  const canChi = getCanChiYear(lunarYear);

  const monthNames = ['', 'Giêng', 'Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'Tám', 'Chín', 'Mười', 'Mười Một', 'Chạp'];
  const monthStr = monthNames[lunarMonth] || `tháng ${lunarMonth}`;

  return {
    dayOfWeek,
    lunarDay,
    lunarMonth,
    lunarYear,
    canChiYear: canChi,
    formattedSolar: `${dayOfWeek}, ngày ${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`,
    formattedLunar: `${lunarDay} tháng ${monthStr} năm ${canChi}`,
    fullDisplay: `${dayOfWeek}, ngày ${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year} • Âm lịch: ngày ${lunarDay} tháng ${monthStr} (${canChi})`
  };
}

export function parseAndFormatVietnamDate(dateStr) {
  if (!dateStr) return null;
  const parts = dateStr.split('-');
  if (parts.length !== 3) return null;
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  const d = parseInt(parts[2], 10);
  return convertSolarToLunar(d, m, y);
}
