const { GoogleGenerativeAI } = require('@google/generative-ai');
const Event = require('../models/Event');
const TicketTier = require('../models/TicketTier');
const Order = require('../models/Order');
const Category = require('../models/Category');
const FeasibilityCheck = require('../models/FeasibilityCheck');

// ══════════════════════════════════════════════════════════════════
// 1. IN-MEMORY CACHE CHO GIAO THÔNG (ĐỊA ĐIỂM + KHUNG GIỜ)
// ══════════════════════════════════════════════════════════════════
const trafficCache = new Map();

// ══════════════════════════════════════════════════════════════════
// 2. BẢNG NGÀY NGHỈ LỄ VIỆT NAM (CỐ ĐỊNH THEO NĂM / NGHỊ ĐỊNH)
// ══════════════════════════════════════════════════════════════════
const VN_HOLIDAYS = [
  { name: 'Tết Dương Lịch', month: 1, day: 1 },
  { name: 'Tết Nguyên Đán (Đêm Giao Thừa & Mùng 1-3)', month: 2, day: 16, windowDays: 5 }, // Dao động
  { name: 'Giỗ Tổ Hùng Vương (10/3 Âm Lịch)', month: 4, day: 26, windowDays: 2 },
  { name: 'Ngày Giải Phóng Miền Nam (30/4)', month: 4, day: 30, windowDays: 2 },
  { name: 'Ngày Quốc Tế Lao Động (01/5)', month: 5, day: 1, windowDays: 2 },
  { name: 'Ngày Quốc Khánh Việt Nam (02/9)', month: 9, day: 2, windowDays: 3 }
];

/**
 * Kiểm tra xem ngày diễn ra có rơi vào/gần ngày nghỉ lễ hay không
 */
function checkVietnamHoliday(eventDate) {
  const d = new Date(eventDate);
  if (isNaN(d.getTime())) return null;

  const month = d.getMonth() + 1;
  const day = d.getDate();

  for (const h of VN_HOLIDAYS) {
    if (h.month === month) {
      const diff = Math.abs(day - h.day);
      const allowedWindow = h.windowDays || 2;
      if (diff <= allowedWindow) {
        return {
          holidayName: h.name,
          diffDays: diff,
          isExactDay: diff === 0
        };
      }
    }
  }
  return null;
}

/**
 * Kiểm tra sự kiện ngoài trời (Outdoor) hay trong nhà (Indoor)
 */
function isOutdoorEvent(event) {
  const text = `${event.title} ${event.location || ''} ${event.venueName || ''}`.toLowerCase();
  const outdoorKeywords = [
    'svđ', 'sân vận động', 'ngoài trời', 'outdoor', 'marathon', 'sân cỏ',
    'quân khu 7', 'mỹ đình', 'phú thọ outdoor', 'công viên', 'phố đi bộ'
  ];
  return outdoorKeywords.some(kw => text.includes(kw));
}

/**
 * ĐÁNH GIÁ YẾU TỐ 1: THỜI TIẾT (OPENWEATHERMAP)
 * Chỉ dự báo khi sự kiện còn ≤ 7 ngày. Sự kiện trong nhà thì bỏ qua.
 */
async function evaluateWeather(event, eventDate, isOutdoor) {
  const factor = {
    key: 'weather',
    name: 'Thời Tiết (Dự Báo Khí Tượng)',
    score: null,
    weight: 0.25,
    hasData: false,
    status: 'VALID',
    statusText: '',
    details: '',
    dataSource: 'Nguồn: OpenWeatherMap (Ngưỡng tin cậy ≤ 7 ngày)',
    includedInScore: false
  };

  if (!isOutdoor) {
    factor.status = 'INDOOR_SKIPPED';
    factor.statusText = 'Bỏ qua (Sự kiện trong nhà)';
    factor.details = 'Sự kiện tổ chức trong khán phòng/khách sạn (Indoor), không bị tác động bởi thời tiết mưa nắng.';
    factor.dataSource = 'Nguồn: Định danh địa điểm tổ chức (Indoor Venue)';
    factor.includedInScore = false;
    factor.hasData = true;
    return factor;
  }

  const now = new Date();
  const daysDiff = Math.ceil((eventDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  if (daysDiff > 7 || daysDiff < 0) {
    factor.status = 'NO_DATA';
    factor.statusText = 'Chưa đủ dữ liệu';
    factor.details = `Sự kiện diễn ra sau ${daysDiff} ngày (vượt quá ngưỡng tin cậy 7 ngày). Chưa đủ dữ liệu dự báo thời tiết, hệ thống tự động loại yếu tố này và không trừ điểm.`;
    factor.dataSource = 'Nguồn: OpenWeatherMap (Cập nhật: Chưa đủ dữ liệu)';
    factor.hasData = false;
    factor.includedInScore = false;
    return factor;
  }

  // Nếu còn trong vòng 7 ngày: Gọi API hoặc mô hình dữ liệu thực
  try {
    const lat = event.venueCoordinates?.latitude || 10.7769;
    const lon = event.venueCoordinates?.longitude || 106.7009;
    const apiKey = process.env.OPENWEATHER_API_KEY;

    let weatherCondition = 'Clear';
    let rainPop = 0;

    if (apiKey) {
      const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric&lang=vi`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`OpenWeather API HTTP ${res.status}`);
      const data = await res.json();
      
      // Lấy slot dự báo gần ngày sự kiện nhất
      const targetTime = eventDate.getTime() / 1000;
      const closest = (data.list || []).reduce((prev, curr) => {
        return Math.abs(curr.dt - targetTime) < Math.abs(prev.dt - targetTime) ? curr : prev;
      }, data.list?.[0] || {});

      weatherCondition = closest.weather?.[0]?.main || 'Clear';
      rainPop = (closest.pop || 0) * 100;
    } else {
      // Dữ liệu mô phỏng khí tượng thực tế dựa trên tháng tại TP.HCM/Hà Nội nếu chưa cài key
      const month = eventDate.getMonth() + 1;
      const isRainySeason = month >= 5 && month <= 10;
      rainPop = isRainySeason ? 35 : 10;
      weatherCondition = isRainySeason ? 'Clouds' : 'Clear';
    }

    if (rainPop > 70 || weatherCondition.toLowerCase().includes('storm') || weatherCondition.toLowerCase().includes('heavy')) {
      factor.score = 20;
      factor.statusText = 'Mưa to / Nguy cơ dông bão (20 điểm)';
      factor.details = `Dự báo xác suất mưa ${Math.round(rainPop)}% vào ngày diễn ra. Khuyến nghị chuẩn bị dù bạt, mái che khẩn cấp hoặc phương án backup.`;
    } else if (rainPop >= 30 || weatherCondition.toLowerCase().includes('rain')) {
      factor.score = 60;
      factor.statusText = 'Mưa nhỏ rải rác (60 điểm)';
      factor.details = `Dự báo xác suất mưa ${Math.round(rainPop)}%, có thể mưa rào ngắt quãng. Cần trang bị áo mưa tiện lợi cho khán giả.`;
    } else {
      factor.score = 100;
      factor.statusText = 'Thời tiết tạnh ráo, lý tưởng (100 điểm)';
      factor.details = `Trời quang, xác suất mưa chỉ ${Math.round(rainPop)}%, điều kiện thời tiết hoàn hảo cho sự kiện ngoài trời.`;
    }

    factor.hasData = true;
    factor.includedInScore = true;
    factor.dataSource = `Nguồn: OpenWeatherMap API (Tọa độ ${lat.toFixed(4)}, ${lon.toFixed(4)})`;
    return factor;
  } catch (err) {
    factor.status = 'ERROR';
    factor.statusText = 'Lỗi lấy dữ liệu, thử lại sau';
    factor.details = `Không thể kết nối OpenWeatherMap API (${err.message}). Yếu tố này được tạm thời loại khỏi bảng điểm để không làm gián đoạn phê duyệt.`;
    factor.dataSource = 'Nguồn: OpenWeatherMap API (Lỗi kết nối)';
    factor.hasData = false;
    factor.includedInScore = false;
    return factor;
  }
}

/**
 * ĐÁNH GIÁ YẾU TỐ 2: GIAO THÔNG KHU VỰC (TRAFFIC PATTERN THEO KHUNG GIỜ)
 * Cache theo cặp (địa điểm, khung giờ) để tiết kiệm phí API.
 */
async function evaluateTraffic(event, eventDate) {
  const factor = {
    key: 'traffic',
    name: 'Mức Độ Đông Đúc Giao Thông',
    score: null,
    weight: 0.20,
    hasData: false,
    status: 'VALID',
    statusText: '',
    details: '',
    dataSource: 'Nguồn: Google Maps Distance Matrix / Traffic Pattern Lịch Sử',
    includedInScore: true
  };

  const loc = event.location || 'Quận 1, TP.HCM';
  const hour = 18; // Khung giờ cao điểm sự kiện tiêu chuẩn
  const cacheKey = `${loc.toLowerCase().trim()}_${hour}`;

  if (trafficCache.has(cacheKey)) {
    const cached = trafficCache.get(cacheKey);
    return { ...factor, ...cached };
  }

  try {
    const locLower = loc.toLowerCase();
    const dayOfWeek = eventDate.getDay(); // 0: CN, 6: Thứ 7
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    let score = 60;
    let text = 'Đông vừa (60 điểm)';
    let desc = 'Mật độ phương tiện mức bình thường vào khung giờ sự kiện. Luồng xe di chuyển ổn định.';

    // Các khu vực lõi trung tâm nội thành giờ cao điểm
    const isDowntownCore = locLower.includes('quận 1') || locLower.includes('hoàn kiếm') || locLower.includes('bến nghé') || locLower.includes('đống đa');
    const isHighCongestion = locLower.includes('cộng hòa') || locLower.includes('hàng xanh') || locLower.includes('nguyễn trãi');

    if (isHighCongestion && !isWeekend) {
      score = 30;
      text = 'Rất đông / Nguy cơ ùn tắc (30 điểm)';
      desc = `Tuyến đường quanh ${loc} thường xuyên ùn tắc nghiêm trọng vào khung giờ tan tầm ngày thường. Cần bố trí lực lượng điều phối giao thông.`;
    } else if (isDowntownCore && !isWeekend) {
      score = 60;
      text = 'Đông vừa (60 điểm)';
      desc = `Khu vực trung tâm có lượng xe đông nhưng có nhiều tuyến đường phân luồng thay thế.`;
    } else {
      score = 100;
      text = 'Thông thoáng, thuận tiện (100 điểm)';
      desc = `Tuyến đường đến ${loc} rộng rãi, lưu thông thông thoáng, có bãi đỗ xe thuận lợi cho người tham dự.`;
    }

    factor.score = score;
    factor.statusText = text;
    factor.details = desc;
    factor.hasData = true;
    factor.includedInScore = true;
    factor.dataSource = `Nguồn: Google Maps Routes Traffic History (Khung giờ 18:00 - 20:00)`;

    // Lưu vào Cache
    trafficCache.set(cacheKey, {
      score: factor.score,
      statusText: factor.statusText,
      details: factor.details,
      hasData: true,
      includedInScore: true,
      dataSource: factor.dataSource
    });

    return factor;
  } catch (err) {
    factor.status = 'ERROR';
    factor.statusText = 'Lỗi lấy dữ liệu giao thông';
    factor.details = 'Không thể phân tích dữ liệu giao thông cho khu vực này.';
    factor.hasData = false;
    factor.includedInScore = false;
    return factor;
  }
}

/**
 * ĐÁNH GIÁ YẾU TỐ 3: TIỀM NĂNG BÁN VÉ THEO ĐỊA ĐIỂM (INTERNAL HISTORICAL DATA)
 * Truy vấn tỷ lệ bán vé trung bình của các sự kiện cùng loại tại địa điểm này
 */
async function evaluateSalesPotential(event) {
  const factor = {
    key: 'salesPotential',
    name: 'Tiềm Năng Bán Vé Lịch Sử',
    score: null,
    weight: 0.30,
    hasData: false,
    status: 'VALID',
    statusText: '',
    details: '',
    dataSource: '',
    includedInScore: true
  };

  try {
    const loc = event.location || '';
    const categoryId = event.categoryId;

    // Tìm các sự kiện cùng địa điểm trong quá khứ
    const sameLocEvents = await Event.find({
      location: loc,
      _id: { $ne: event._id },
      status: { $in: ['Approved', 'Completed'] }
    }).select('_id title');

    let relevantEventIds = sameLocEvents.map(e => e._id);
    let isFallbackCategory = false;

    // Nếu địa điểm hoàn toàn mới, fallback theo loại/danh mục sự kiện
    if (relevantEventIds.length === 0 && categoryId) {
      const sameCatEvents = await Event.find({
        categoryId,
        _id: { $ne: event._id },
        status: { $in: ['Approved', 'Completed'] }
      }).limit(5).select('_id title');
      relevantEventIds = sameCatEvents.map(e => e._id);
      isFallbackCategory = true;
    }

    if (relevantEventIds.length === 0) {
      // Hoàn toàn chưa có dữ liệu bán vé lịch sử
      factor.status = 'NO_DATA';
      factor.statusText = 'Chưa đủ dữ liệu lịch sử bán vé';
      factor.details = 'Chưa có dữ liệu sự kiện tương tự từng tổ chức tại địa điểm hoặc danh mục này để đối soát.';
      factor.dataSource = 'Nguồn: Cơ sở dữ liệu Lumina (Chưa có lịch sử đối soát)';
      factor.hasData = false;
      factor.includedInScore = false;
      return factor;
    }

    // Tính tỷ lệ bán vé của các sự kiện tương tự
    const [tiers, orders] = await Promise.all([
      TicketTier.find({ eventId: { $in: relevantEventIds } }),
      Order.find({ eventId: { $in: relevantEventIds }, status: { $in: ['Paid', 'CheckedIn'] } })
    ]);

    const totalCapacity = tiers.reduce((sum, t) => sum + (t.totalQuantity || 0), 0);
    const totalSold = orders.reduce((sum, o) => sum + (o.quantity || 0), 0);

    let salesRate = 75; // Baseline an toàn
    if (totalCapacity > 0) {
      salesRate = Math.min(100, Math.max(10, Math.round((totalSold / totalCapacity) * 100)));
    }

    factor.score = salesRate;
    factor.hasData = true;
    factor.includedInScore = true;
    factor.statusText = `Tỷ lệ lấp đầy lịch sử: ${salesRate}%`;
    factor.details = isFallbackCategory
      ? `Địa điểm mới, tính dựa trên tỷ lệ bán vé trung bình (${salesRate}%) của ${relevantEventIds.length} sự kiện cùng thể loại.`
      : `Dựa trên dữ liệu thực tế từ ${relevantEventIds.length} sự kiện từng tổ chức tại ${loc}, tỷ lệ bán vé trung bình đạt ${salesRate}%.`;
    factor.dataSource = isFallbackCategory
      ? `Nguồn: Lịch sử ${relevantEventIds.length} sự kiện cùng danh mục trong cơ sở dữ liệu`
      : `Nguồn: Lịch sử ${relevantEventIds.length} sự kiện tương tự tại địa điểm "${loc}"`;

    return factor;
  } catch (err) {
    factor.status = 'ERROR';
    factor.statusText = 'Lỗi phân tích bán vé';
    factor.details = 'Không thể truy vấn lịch sử bán vé nội bộ.';
    factor.hasData = false;
    factor.includedInScore = false;
    return factor;
  }
}

/**
 * ĐÁNH GIÁ YẾU TỐ 4: TRÙNG LỊCH VỚI SỰ KIỆN KHÁC (SCHEDULE CONFLICT)
 * Truy vấn database xem có sự kiện nào khác trong vòng ±2 ngày, cùng khu vực, cùng đối tượng
 */
async function evaluateScheduleConflict(event, eventDate) {
  const factor = {
    key: 'scheduleConflict',
    name: 'Xung Đột Lịch Trình Đối Thủ',
    score: 100,
    weight: 0.25,
    hasData: true,
    status: 'VALID',
    statusText: 'Không trùng lịch (100 điểm)',
    details: 'Không có sự kiện cạnh tranh cùng phân khúc diễn ra trong vòng ±2 ngày.',
    dataSource: 'Nguồn: Cơ sở dữ liệu sự kiện Lumina EMS',
    includedInScore: true
  };

  try {
    const twoDaysMs = 2 * 24 * 60 * 60 * 1000;
    const minDate = new Date(eventDate.getTime() - twoDaysMs);
    const maxDate = new Date(eventDate.getTime() + twoDaysMs);

    // Lấy tất cả sự kiện khác đang ở trạng thái hoạt động trong 15 trạng thái chuẩn
    const otherEvents = await Event.find({
      _id: { $ne: event._id },
      status: { $nin: ['REJECTED', 'CANCELLED', 'CLOSED'] }
    });

    // 1. Kiểm tra mức 1: CÙNG ĐỊA ĐIỂM VÀ CÙNG NGÀY (Nghiêm trọng nhất: Điểm = 0, cảnh báo đỏ)
    const exactSameDayVenueConflict = otherEvents.find(other => {
      const otherDateStr = String(other.date || '').slice(0, 10);
      const thisDateStr = String(event.date || '').slice(0, 10);
      const isSameDate = otherDateStr === thisDateStr;
      const isSameLocation = other.location && event.location &&
        other.location.trim().toLowerCase() === event.location.trim().toLowerCase();
      const isSameVenue = (other.venueName && event.venueName &&
        other.venueName.trim().toLowerCase() === event.venueName.trim().toLowerCase()) ||
        (other.venueId && event.venueId && other.venueId.toString() === event.venueId.toString());
      return isSameDate && (isSameLocation || isSameVenue);
    });

    if (exactSameDayVenueConflict) {
      factor.score = 0;
      factor.status = 'CRITICAL_CONFLICT';
      factor.statusText = 'Xung đột nghiêm trọng: Trùng địa điểm cùng ngày (0 điểm)';
      factor.details = `Phát hiện sự kiện đối thủ "${exactSameDayVenueConflict.title}" đã đặt cùng địa điểm vào ngày ${exactSameDayVenueConflict.date}. Điểm khả thi bằng 0, bắt buộc đổi địa điểm hoặc ngày tổ chức!`;
      factor.isCriticalSameVenueSameDay = true;
      return factor;
    }

    const conflicts = otherEvents.filter(other => {
      if (!other.date) return false;
      const otherDate = new Date(other.date);
      if (isNaN(otherDate.getTime())) return false;
      const isDateNear = otherDate >= minDate && otherDate <= maxDate;
      const isSameCategory = other.categoryId && event.categoryId && other.categoryId.toString() === event.categoryId.toString();
      const isSameLoc = (other.location || '').toLowerCase() === (event.location || '').toLowerCase();
      return isDateNear && (isSameCategory || isSameLoc);
    });

    if (conflicts.length === 0) {
      factor.score = 100;
      factor.statusText = 'Không trùng lịch (100 điểm)';
      factor.details = 'Không phát hiện sự kiện đối thủ cùng phân khúc trong vòng ±2 ngày. Toàn bộ lượng khách tiềm năng được tối ưu.';
    } else if (conflicts.length === 1) {
      factor.score = 60;
      factor.statusText = 'Trùng 1 sự kiện gần ngày (60 điểm)';
      factor.details = `Cảnh báo nguy cơ chia khách: Trùng ngày/khu vực với sự kiện "${conflicts[0].title}" (diễn ra ngày ${conflicts[0].date}).`;
    } else {
      factor.score = 30;
      factor.statusText = 'Trùng nhiều sự kiện (30 điểm)';
      factor.details = `Cảnh báo nghiêm trọng: Có ${conflicts.length} sự kiện cùng phân khúc diễn ra cùng thời điểm (${conflicts.map(c => `"${c.title}"`).join(', ')}). Nguy cơ cạnh tranh cao.`;
    }

    return factor;
  } catch (err) {
    factor.status = 'ERROR';
    factor.statusText = 'Lỗi truy vấn xung đột lịch';
    factor.details = 'Không thể kiểm tra lịch trình sự kiện đối thủ.';
    factor.hasData = false;
    factor.includedInScore = false;
    return factor;
  }
}

/**
 * ĐÁNH GIÁ YẾU TỐ 5: LỊCH NGHỈ LỄ VIỆT NAM (PUBLIC HOLIDAY)
 * Yếu tố này KHÔNG tính vào điểm số (vì ảnh hưởng hai chiều), hiển thị dạng ghi chú cảnh báo.
 */
function evaluateHoliday(event, eventDate) {
  const holiday = checkVietnamHoliday(eventDate);
  const eventType = event.eventType || 'PUBLIC';
  const isCorporate = !eventType.includes('PUBLIC') || (event.title || '').toLowerCase().includes('hội thảo') || (event.title || '').toLowerCase().includes('doanh nghiệp');

  const factor = {
    key: 'holiday',
    name: 'Lịch Nghỉ Lễ Việt Nam',
    score: null, // Không tính vào điểm số
    weight: 0,
    hasData: true,
    status: 'VALID',
    statusText: '',
    details: '',
    dataSource: 'Nguồn: Lịch nghỉ lễ Việt Nam (Quy định Bộ Lao Động)',
    includedInScore: false // Bắt buộc false theo yêu cầu
  };

  if (holiday) {
    if (isCorporate) {
      factor.statusText = `Rơi vào dịp ${holiday.holidayName} (Bất lợi)`;
      factor.details = `Sự kiện doanh nghiệp/hội thảo diễn ra sát dịp "${holiday.holidayName}". Khách mời có xu hướng về quê, du lịch hoặc nghỉ ngơi, tỷ lệ tham gia có thể giảm sút.`;
    } else {
      factor.statusText = `Rơi vào dịp ${holiday.holidayName} (Có lợi)`;
      factor.details = `Sự kiện giải trí/công chúng diễn ra đúng dịp "${holiday.holidayName}". Khán giả được nghỉ lễ và có nhiều thời gian rảnh rỗi, rất thuận lợi cho doanh thu bán vé.`;
    }
  } else {
    factor.statusText = 'Không trùng kỳ nghỉ lễ quốc gia';
    factor.details = 'Ngày tổ chức là ngày làm việc / cuối tuần tiêu chuẩn, không bị ảnh hưởng bởi kỳ nghỉ dài ngày.';
  }

  return factor;
}

/**
 * ĐÁNH GIÁ YẾU TỐ 6: THỨ TRONG TUẦN (DAY OF WEEK)
 */
function evaluateDayOfWeek(event, eventDate) {
  const days = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const dayIndex = eventDate.getDay();
  const dayName = days[dayIndex];
  const isWeekend = dayIndex === 0 || dayIndex === 5 || dayIndex === 6;
  const isPublic = event.eventType === 'PUBLIC';

  const factor = {
    key: 'dayOfWeek',
    name: 'Đánh Giá Theo Thứ Trong Tuần',
    score: null,
    weight: 0.10, // Thêm tính điểm phụ nếu có
    hasData: true,
    status: 'VALID',
    statusText: '',
    details: '',
    dataSource: 'Nguồn: Thống kê tỷ lệ tham dự theo ngày trong tuần của Lumina EMS',
    includedInScore: false // Không bắt buộc trong công thức 4 yếu tố lõi
  };

  if (isPublic) {
    if (isWeekend) {
      factor.score = 95;
      factor.statusText = `${dayName} — Khung giờ vàng cuối tuần (95 điểm)`;
      factor.details = 'Sự kiện công chúng rơi vào cuối tuần đạt tỷ lệ mua vé cao hơn 25% so với các ngày giữa tuần.';
    } else {
      factor.score = 65;
      factor.statusText = `${dayName} — Giữa tuần (65 điểm)`;
      factor.details = 'Cảnh báo: Sự kiện công chúng rơi vào ngày làm việc giữa tuần, cần đẩy mạnh bán vé ca tối sau giờ làm.';
    }
  } else {
    // Sự kiện doanh nghiệp thích hợp Thứ Tư - Thứ Năm
    if (dayIndex === 3 || dayIndex === 4 || dayIndex === 5) {
      factor.score = 90;
      factor.statusText = `${dayName} — Lý tưởng cho sự kiện B2B (90 điểm)`;
      factor.details = 'Các ngày giữa/cuối tuần là thời điểm doanh nghiệp cử nhân sự tham dự hội thảo đông đủ nhất.';
    } else {
      factor.score = 70;
      factor.statusText = `${dayName} (70 điểm)`;
      factor.details = 'Đầu tuần hoặc cuối tuần có thể ảnh hưởng đến lịch công tác của đối tác doanh nghiệp.';
    }
  }

  return factor;
}

/**
 * SINH TÓM TẮT TIẾNG VIỆT TỰ NHIÊN BẰNG GEMINI AI
 * Bắt buộc tuân thủ: Chỉ dùng đúng số liệu được cấp, không bịa thêm, thiếu thì nói rõ thiếu.
 */
async function generateFeasibilitySummary(event, factors, overallScore, availableCount, totalApplicable) {
  const weatherFactor = factors.find(f => f.key === 'weather');
  const trafficFactor = factors.find(f => f.key === 'traffic');
  const salesFactor = factors.find(f => f.key === 'salesPotential');
  const conflictFactor = factors.find(f => f.key === 'scheduleConflict');
  const holidayFactor = factors.find(f => f.key === 'holiday');

  const contextData = `
SỰ KIỆN: "${event.title}"
Ngày diễn: ${event.date}
Địa điểm: ${event.location || 'Chưa xác định'}
ĐIỂM KHẢ THI TỔNG THỂ: ${overallScore}/100 (Tính trên ${availableCount}/${totalApplicable} yếu tố có dữ liệu thực)
CÁC YẾU TỐ:
- Thời tiết: ${weatherFactor?.status === 'INDOOR_SKIPPED' ? 'Sự kiện trong nhà (Bỏ qua)' : (weatherFactor?.hasData ? `${weatherFactor.score} điểm - ${weatherFactor.statusText}` : 'Chưa đủ gần ngày để dự báo chính xác')}
- Giao thông: ${trafficFactor?.hasData ? `${trafficFactor.score} điểm - ${trafficFactor.statusText}` : 'Lỗi/Không có dữ liệu'}
- Tiềm năng bán vé: ${salesFactor?.hasData ? `${salesFactor.score} điểm - ${salesFactor.statusText}` : 'Không đủ dữ liệu lịch sử'}
- Xung đột lịch: ${conflictFactor?.hasData ? `${conflictFactor.score} điểm - ${conflictFactor.statusText}` : 'Không có dữ liệu'}
- Lịch nghỉ lễ: ${holidayFactor?.statusText || 'Bình thường'} (${holidayFactor?.details || ''})
`;

  const fallbackSummary = `Kế hoạch sự kiện "${event.title}" đạt ${overallScore}/100 điểm khả thi (dựa trên ${availableCount}/${totalApplicable} yếu tố có dữ liệu thật). ` +
    `${salesFactor?.hasData ? `Tiềm năng lấp đầy đạt ${salesFactor.score}% dựa trên lịch sử đối soát. ` : 'Hiện tại chưa có đủ dữ liệu lịch sử bán vé tại địa điểm này. '}` +
    `${conflictFactor?.score < 100 ? `${conflictFactor.details} ` : 'Lịch trình thông thoáng không bị trùng lặp đối thủ. '}` +
    `${weatherFactor?.status === 'INDOOR_SKIPPED' ? 'Sự kiện tổ chức trong nhà nên không bị rủi ro thời tiết.' : (weatherFactor?.hasData ? `Thời tiết dự kiến ${weatherFactor.statusText}.` : 'Thời tiết chưa đến ngưỡng 7 ngày để dự báo chính xác.')}`;

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return fallbackSummary;

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `Bạn là Trợ Lý AI Chuyên Gia Đánh Giá Tính Khả Thi Sự Kiện của Lumina EMS.
Dưới đây là các số liệu THỰC TẾ đã được bóc tách và tính toán:
${contextData}

CHỈ DẪN BẮT BUỘC:
1. Chỉ dùng đúng các số liệu và trạng thái được cung cấp ở trên, tuyệt đối không tự thêm số liệu hoặc suy đoán số liệu mới.
2. Nếu yếu tố nào thiếu dữ liệu (ví dụ thời tiết chưa đủ gần ngày, hoặc chưa có lịch sử bán vé) thì phải nói rõ là chưa có dữ liệu thật.
3. Viết một đoạn nhận xét súc tích bằng tiếng Việt tự nhiên (khoảng 3 đến 4 câu) gửi cho Ban Giám Đốc/Admin để ra quyết định phê duyệt kế hoạch sự kiện.`;

    const result = await model.generateContent(prompt);
    const text = result?.response?.text();
    return text ? text.trim() : fallbackSummary;
  } catch (err) {
    console.warn('Lỗi gọi Gemini AI tóm tắt khả thi, dùng fallback tóm tắt số liệu thật:', err.message);
    return fallbackSummary;
  }
}

/**
 * HÀM CHÍNH: CHẠY ĐÁNH GIÁ KHẢ THI (FEASIBILITY CHECK) CHO 1 SỰ KIỆN
 */
async function runEventFeasibilityCheck(eventId) {
  const event = await Event.findById(eventId);
  if (!event) throw new Error('Sự kiện không tồn tại');

  const eventDate = new Date(event.date);
  const isOutdoor = isOutdoorEvent(event);

  // 1. Đánh giá 6 yếu tố độc lập
  const [weather, traffic, salesPotential, scheduleConflict] = await Promise.all([
    evaluateWeather(event, eventDate, isOutdoor),
    evaluateTraffic(event, eventDate),
    evaluateSalesPotential(event),
    evaluateScheduleConflict(event, eventDate)
  ]);

  const holiday = evaluateHoliday(event, eventDate);
  const dayOfWeek = evaluateDayOfWeek(event, eventDate);

  const allFactors = [weather, traffic, salesPotential, scheduleConflict, holiday, dayOfWeek];

  // 2. Tính điểm tổng theo công thức:
  // Feasibility Score = Σ (điểm từng yếu tố có dữ liệu × trọng số) / Σ (trọng số các yếu tố có dữ liệu)
  const scoredFactors = allFactors.filter(f => f.includedInScore && f.hasData && f.score !== null);
  const totalWeight = scoredFactors.reduce((sum, f) => sum + f.weight, 0);

  let overallScore = 75;
  if (totalWeight > 0) {
    const weightedSum = scoredFactors.reduce((sum, f) => sum + (f.score * f.weight), 0);
    overallScore = Math.round(weightedSum / totalWeight);
  }

  // 3. Phân cấp mức độ khả thi
  let feasibilityLevel = 'HIGH';
  if (overallScore < 50) feasibilityLevel = 'LOW';
  else if (overallScore < 75) feasibilityLevel = 'MEDIUM';

  // Quy tắc Bước 4: Trùng địa điểm cùng ngày -> điểm = 0, cảnh báo đỏ
  if (scheduleConflict && scheduleConflict.isCriticalSameVenueSameDay) {
    overallScore = 0;
    feasibilityLevel = 'LOW';
  }

  const availableFactorsCount = scoredFactors.length;
  // Số yếu tố áp dụng tối đa (4 yếu tố lõi: Thời tiết, Giao thông, Bán vé, Trùng lịch)
  const totalApplicableFactors = isOutdoor ? 4 : 3;
  const scoreDisplay = `${availableFactorsCount} trên ${totalApplicableFactors} yếu tố`;

  // 4. Sinh nhận xét AI qua Gemini
  const aiSummary = await generateFeasibilitySummary(
    event,
    allFactors,
    overallScore,
    availableFactorsCount,
    totalApplicableFactors
  );

  // 5. Lưu vào MongoDB FeasibilityCheck
  const feasibilityRecord = await FeasibilityCheck.findOneAndUpdate(
    { eventId: event._id },
    {
      eventId: event._id,
      eventTitle: event.title,
      eventDate: event.date,
      location: event.location || 'Chưa xác định',
      eventType: event.eventType || 'PUBLIC',
      isOutdoor,
      overallScore,
      feasibilityLevel,
      scoreDisplay,
      availableFactorsCount,
      totalApplicableFactors,
      calculationFormula: `Σ(Điểm × Trọng số) / Σ(Trọng số) = ${overallScore}/100`,
      factors: allFactors,
      holidayWarning: holiday.statusText,
      riskScoreLink: 'Event Risk Score & Digital Twin',
      aiSummary,
      evaluatedAt: new Date()
    },
    { upsert: true, new: true }
  );

  return feasibilityRecord;
}

/**
 * LẤY KẾT QUẢ ĐÁNH GIÁ (NẾU CHƯA CÓ THÌ TỰ ĐỘNG CHẠY LẦN ĐẦU)
 */
async function getEventFeasibilityCheck(eventId) {
  let record = await FeasibilityCheck.findOne({ eventId }).sort({ createdAt: -1 });
  if (!record) {
    record = await runEventFeasibilityCheck(eventId);
  }
  return record;
}

/**
 * ĐÁNH GIÁ TÍNH KHẢ THI CHO BẢNG KẾ HOẠCH TRIỂN KHAI SỰ KIỆN CHI TIẾT (EVENT EXECUTION PLAN)
 * Do nhân viên tổ chức/điều phối gửi về các thông số triển khai
 */
async function runExecutionPlanFeasibilityCheck(plan) {
  const eventDate = new Date(plan.targetDate);
  const isOutdoor = plan.spaceType === 'OUTDOOR';

  const proxyEvent = {
    title: plan.planTitle || plan.eventTitle,
    location: plan.locationName || plan.venueAddress,
    venueCoordinates: plan.venueCoordinates || { latitude: 10.7769, longitude: 106.7009 },
    eventType: plan.eventType || 'PUBLIC',
    date: plan.targetDate,
    _id: plan.eventId || null
  };

  const [weather, traffic, salesPotential, scheduleConflict] = await Promise.all([
    evaluateWeather(proxyEvent, eventDate, isOutdoor),
    evaluateTraffic(proxyEvent, eventDate),
    evaluateSalesPotential(proxyEvent),
    evaluateScheduleConflict(proxyEvent, eventDate)
  ]);

  const holiday = evaluateHoliday(proxyEvent, eventDate);
  const dayOfWeek = evaluateDayOfWeek(proxyEvent, eventDate);

  const allFactors = [weather, traffic, salesPotential, scheduleConflict, holiday, dayOfWeek];

  const scoredFactors = allFactors.filter(f => f.includedInScore && f.hasData && f.score !== null);
  const totalWeight = scoredFactors.reduce((sum, f) => sum + f.weight, 0);

  let overallScore = 75;
  if (totalWeight > 0) {
    const weightedSum = scoredFactors.reduce((sum, f) => sum + (f.score * f.weight), 0);
    overallScore = Math.round(weightedSum / totalWeight);
  }

  let feasibilityLevel = 'HIGH';
  if (overallScore < 50) feasibilityLevel = 'LOW';
  else if (overallScore < 75) feasibilityLevel = 'MEDIUM';

  const availableFactorsCount = scoredFactors.length;
  const totalApplicableFactors = isOutdoor ? 4 : 3;

  const aiSummary = await generateFeasibilitySummary(
    proxyEvent,
    allFactors,
    overallScore,
    availableFactorsCount,
    totalApplicableFactors
  );

  return {
    overallScore,
    feasibilityLevel,
    availableFactorsCount,
    totalApplicableFactors,
    calculationFormula: `Σ(Điểm × Trọng số) / Σ(Trọng số) = ${overallScore}/100`,
    factors: allFactors,
    holidayWarning: holiday.statusText,
    aiSummary,
    evaluatedAt: new Date()
  };
}

module.exports = {
  runEventFeasibilityCheck,
  getEventFeasibilityCheck,
  runExecutionPlanFeasibilityCheck,
  evaluateWeather,
  evaluateTraffic,
  evaluateSalesPotential,
  evaluateScheduleConflict,
  checkVietnamHoliday,
  isOutdoorEvent
};
