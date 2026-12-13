// Cấu trúc nội dung bài đăng bán vé + bộ Trợ lý AI tự động điền nội dung dài + kiểm tra yêu cầu bắt buộc

export const AGE_LIMIT_OPTIONS = [
  'Mọi lứa tuổi',
  'Từ 6 tuổi trở lên (dưới 12 tuổi cần người lớn đi kèm)',
  'Từ 13 tuổi trở lên',
  'Từ 16 tuổi trở lên',
  'Từ 18 tuổi trở lên (kiểm tra CCCD)'
];

export const EVENT_GENRE_PRESETS = [
  'Đại nhạc hội Âm nhạc Trực tiếp',
  'Đêm nhạc Nghệ thuật & Acoustic Ballad',
  'EDM & Lễ hội âm nhạc điện tử',
  'Rap & Hip-Hop Live Concert',
  'Đại nhạc hội Thần tượng & Trình diễn Sân khấu'
];

// Ảnh poster sân khấu chuẩn HD theo dòng nhạc (dùng khi sự kiện chưa tải ảnh bìa riêng)
const DEFAULT_STAGE_COVERS = {
  edm: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1400&q=80',
  rap: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1400&q=80',
  acoustic: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1400&q=80',
  default: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1400&q=80'
};

export const EMPTY_POST_CONTENT = {
  summary: '',
  fullDescription: '',
  coverImg: '',
  gallery: [],
  highlights: [],
  lineup: [], // [{ name, role }]
  program: [], // [{ time, title }]
  doorsOpenTime: '',
  startTime: '',
  endTime: '',
  ageLimit: '',
  dressCode: '',
  maxTicketsPerOrder: 4,
  refundPolicy: '',
  transferPolicy: '',
  entryRules: '',
  prohibitedItems: '',
  parkingInfo: '',
  transportInfo: '',
  organizerName: '',
  hotline: '',
  supportEmail: '',
  sponsors: '',
  tags: '',
  termsAccepted: false
};

export function inferBriefFromEvent(event = {}) {
  const title = String(event?.title || 'Đại Nhạc Hội Âm Nhạc Lumina 2026');
  const lower = title.toLowerCase();

  let genre = EVENT_GENRE_PRESETS[0];
  if (/edm|rave|ultra|dj|electro/.test(lower)) genre = EVENT_GENRE_PRESETS[2];
  else if (/rap|hiphop|hip-hop|all-star/.test(lower)) genre = EVENT_GENRE_PRESETS[3];
  else if (/hà anh tuấn|acoustic|ballad|giao hưởng|chân trời|symphony|indie/.test(lower)) genre = EVENT_GENRE_PRESETS[1];
  else if (/k-pop|kpop|idol|fancon/.test(lower)) genre = EVENT_GENRE_PRESETS[4];

  let keyArtists = '';
  const parts = title.split(/[-–—]/).map(s => s.trim()).filter(Boolean);
  if (parts.length >= 2 && parts[parts.length - 1].length <= 36 && !/\d{4}/.test(parts[parts.length - 1])) {
    keyArtists = `${parts[parts.length - 1]}, Dàn nhạc Live Band`;
  } else if (/rap việt/i.test(title)) {
    keyArtists = 'Dàn Quán quân & All-Star Rap Việt, DJ Producer';
  } else if (/edm|ultra/i.test(title)) {
    keyArtists = 'Dàn DJ Headliner Quốc tế & Việt Nam';
  } else {
    keyArtists = 'Nghệ sĩ Headliner tâm điểm, Khách mời đặc biệt';
  }

  return {
    genre,
    keyArtists,
    coreNote: 'Sân khấu LED đa tầng, âm thanh Line Array chuẩn quốc tế & check-in vé QR nhanh',
    startTime: event?.startTime || '19:30'
  };
}

export function suggestTierBenefit(tierName = '', index = 0) {
  const lower = String(tierName || '').toLowerCase();
  if (/vvip|svip|president|centurion/.test(lower)) {
    return 'Vị trí trung tâm sát sân khấu, lối vào ưu tiên riêng, bộ quà tặng giới hạn & đồ uống chào mừng';
  }
  if (/vip|gold|platinum/.test(lower)) {
    return 'Khu vực tầm nhìn trực diện, lối soát vé nhanh ưu tiên & vòng tay phát sáng sự kiện';
  }
  if (/fan|standing|fanzone|ga/.test(lower)) {
    return 'Khu đứng sôi động gần sân khấu mở rộng & quà lưu niệm cổ vũ';
  }
  return index === 0
    ? 'Vị trí khán đài tiêu chuẩn tầm nhìn thoáng & vé điện tử QR vào cổng nhanh'
    : 'Khu ghế ngồi theo phân khu & vòng tay check-in sự kiện';
}

/**
 * Tự động dựng toàn bộ nội dung dài cho bài đăng bán vé từ vài ý chính ngắn gọn của nhân viên
 */
export function buildSmartTicketPostDraft(event = {}, brief = {}, existingCover = '') {
  const inferred = inferBriefFromEvent(event);
  const eventTitle = event?.title || 'Đại Nhạc Hội Âm Nhạc Lumina Live 2026';
  const location = event?.location || 'Trung tâm Hội nghị & Biểu diễn TP.HCM';
  const capacity = Number(event?.guestCount || event?.venueCapacity || 1500);
  const genre = brief.genre || inferred.genre;
  const keyArtistsRaw = (brief.keyArtists != null && String(brief.keyArtists).trim())
    ? String(brief.keyArtists).trim()
    : inferred.keyArtists;
  const coreNote = (brief.coreNote != null ? String(brief.coreNote).trim() : inferred.coreNote);
  const startTimeInput = brief.startTime || inferred.startTime || '19:30';

  const artistList = keyArtistsRaw
    .split(/[,;|\n]+/)
    .map(s => s.trim())
    .filter(Boolean);
  const safeArtists = artistList.length > 0 ? artistList : ['Nghệ sĩ Headliner tâm điểm', 'Khách mời đặc biệt'];

  const lineup = safeArtists.map((name, idx) => ({
    name,
    role: idx === 0 ? 'Nghệ sĩ tâm điểm (Headliner)' : idx === 1 ? 'Nghệ sĩ khách mời đặc biệt' : 'Nghệ sĩ biểu diễn'
  }));

  const [stH, stM] = String(startTimeInput).split(':').map(n => Number(n) || 0);
  const pad2 = (n) => String(((n % 24) + 24) % 24).padStart(2, '0');
  const doorsOpenTime = `${pad2(Math.max(6, stH - 2))}:${String(stM).padStart(2, '0')}`;
  const warmupTime = `${pad2(Math.max(7, stH - 1))}:${String((stM + 15) % 60).padStart(2, '0')}`;
  const startTime = `${pad2(stH)}:${String(stM).padStart(2, '0')}`;
  const peakTime = `${pad2(Math.min(23, stH + 1))}:${String((stM + 15) % 60).padStart(2, '0')}`;
  const endHour = Math.min(23, stH + 3);
  const endTime = `${pad2(endHour)}:${endHour === 23 ? '30' : String(stM).padStart(2, '0')}`;

  const artistText = safeArtists.slice(0, 3).join(', ');
  const lowerTitle = `${eventTitle} ${genre}`.toLowerCase();
  const fallbackCover = /edm|rave|điện tử/.test(lowerTitle)
    ? DEFAULT_STAGE_COVERS.edm
    : /rap|hip-hop/.test(lowerTitle)
      ? DEFAULT_STAGE_COVERS.rap
      : /acoustic|ballad|nghệ thuật|hà anh tuấn/.test(lowerTitle)
        ? DEFAULT_STAGE_COVERS.acoustic
        : DEFAULT_STAGE_COVERS.default;

  const summary = `${eventTitle} quy tụ ${artistText} tại ${location}, mang đến không gian ${genre.toLowerCase()} bùng nổ cảm xúc.${coreNote ? ' ' + coreNote : ''}`.slice(0, 218);

  const fullDescription = [
    `${eventTitle} là chương trình ${genre.toLowerCase()} quy mô ${capacity.toLocaleString('vi-VN')} khán giả được tổ chức tại ${location}. Đêm diễn quy tụ ${artistText}, hứa hẹn mang đến những màn trình diễn trực tiếp giàu cảm xúc và mãn nhãn.`,
    coreNote
      ? `Điểm nhấn nổi bật của chương trình: ${coreNote}. Toàn bộ thiết kế sân khấu, âm thanh Line Array và hệ thống ánh sáng Timecode được dàn dựng đồng bộ theo từng chương nghệ thuật.`
      : `Không gian sân khấu được đầu tư đồng bộ với hệ thống âm thanh Line Array công suất lớn, màn hình LED đa lớp độ phân giải cao và hiệu ứng ánh sáng Timecode hiện đại, tối ưu trải nghiệm nghe nhìn ở mọi phân khu ghế ngồi.`,
    `Khán giả đặt vé trên nền tảng Lumina EMS được giữ chỗ tự động 10 phút khi thanh toán, nhận ngay vé điện tử QR bảo mật và đi qua làn soát vé thông minh tại cổng sự kiện.`
  ].join('\n\n');

  return {
    ...EMPTY_POST_CONTENT,
    summary,
    fullDescription,
    coverImg: existingCover || event?.coverImg || fallbackCover,
    highlights: [
      `Sự góp mặt trình diễn trực tiếp của ${artistText}`,
      coreNote || 'Hệ thống sân khấu LED đa tầng, âm thanh Line Array & ánh sáng Timecode chuẩn quốc tế',
      `Không gian biểu diễn chuyên nghiệp tại ${location} với phân khu tầm nhìn rõ ràng`,
      'Phát hành vé điện tử QR chống giả mạo, soát vé một chạm nhanh chóng tại cổng'
    ],
    lineup,
    program: [
      { time: doorsOpenTime, title: 'Mở cổng soát vé QR điện tử, đón khách & trải nghiệm khu vực chụp ảnh check-in' },
      { time: warmupTime, title: 'Khởi động không khí sân khấu & hướng dẫn ổn định vị trí khán đài' },
      { time: startTime, title: `Khai mạc chính thức ${eventTitle} & chuỗi tiết mục mở màn` },
      { time: peakTime, title: `Màn trình diễn tâm điểm của ${safeArtists[0]} và các tiết mục kết hợp đặc biệt` },
      { time: endTime, title: 'Tiết mục kết màn, tri ân khán giả & điều phối ra về an toàn' }
    ],
    doorsOpenTime,
    startTime,
    endTime,
    ageLimit: /edm|rave|18\+/.test(lowerTitle) ? 'Từ 18 tuổi trở lên (kiểm tra CCCD)' : 'Từ 13 tuổi trở lên',
    dressCode: 'Trang phục lịch sự, thoải mái, khuyến khích giày thể thao hoặc giày đế thấp',
    maxTicketsPerOrder: 4,
    refundPolicy: 'Vé đã thanh toán thành công không hỗ trợ hoàn tiền theo yêu cầu cá nhân. Trường hợp sự kiện dời lịch hoặc hủy từ phía Ban Tổ Chức, hệ thống hoàn trả 100% giá trị vé trong vòng 7 ngày làm việc.',
    transferPolicy: 'Khán giả được phép chuyển nhượng vé điện tử 01 lần qua mục Tủ vé của tôi tối thiểu 24 giờ trước giờ mở cửa sự kiện.',
    entryRules: 'Xuất trình mã QR vé điện tử hợp lệ trên ứng dụng Lumina EMS tại cổng soát vé. Mỗi mã QR chỉ quét hiệu lực một lần duy nhất cho một khán giả; vui lòng đến trước giờ diễn 45–60 phút.',
    prohibitedItems: 'Vật sắc nhọn, vũ khí, pháo sáng, chất cháy nổ, chất kích thích, đồ ăn thức uống từ bên ngoài, gậy chụp hình dài quá 30cm và thiết bị bay flycam không phép.',
    parkingInfo: `Khu vực giữ xe máy và ô tô ngay tại khuôn viên ${location} theo biển chỉ dẫn của lực lượng điều phối.`,
    transportInfo: `Thuận tiện di chuyển bằng taxi công nghệ, xe buýt đến cổng chính ${location}; khuyến khích đi sớm để tránh ùn tắc.`,
    organizerName: 'Ban Tổ Chức Sự Kiện Lumina EMS',
    hotline: '0974174376',
    supportEmail: 'Lumina102.event@gmail.com',
    sponsors: 'Lumina Event Management, Đối tác Âm thanh Ánh sáng & Truyền thông',
    tags: [genre.split(' ')[0].toLowerCase(), 'concert', 'lumina', String(location).split(',')[0].trim().toLowerCase()].filter(Boolean).join(', ')
  };
}

export function parsePostContent(raw) {
  if (!raw) return null;
  try {
    const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!obj || typeof obj !== 'object') return null;
    return { ...EMPTY_POST_CONTENT, ...obj };
  } catch {
    return null;
  }
}

// Tìm nội dung bài đăng đã lưu cục bộ theo eventId (dự phòng khi backend chưa có)
export function getLocalPostContent(eventId) {
  try {
    const posts = JSON.parse(localStorage.getItem('lumina_ticket_posts') || '[]');
    const post = posts.find(p => p.eventId === eventId && p.content);
    return post ? { ...EMPTY_POST_CONTENT, ...post.content } : null;
  } catch {
    return null;
  }
}

const PHONE_RE = /^(0|\+84)(\d[\s.]?){8,10}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const IMAGE_SOURCE_RE = /^(https?:\/\/|data:image\/|\/uploads\/|\/assets\/)/i;

/**
 * Kiểm tra toàn bộ yêu cầu của một bài đăng.
 * @returns {Array<{key, group, label, ok, required}>}
 */
export function validatePost({ content, schedule, tiers, capacity, eventDate, changeReason, soldQuantity, isEdit }) {
  const c = content || EMPTY_POST_CONTENT;
  const totalTix = (tiers || []).reduce((s, t) => s + Number(t.quantity || 0), 0);
  const hasDeviation = (tiers || []).some(t => Number(t.price) !== Number(t.originalPrice) || Number(t.quantity) !== Number(t.originalQuantity));
  const pub = schedule?.publishDate ? new Date(schedule.publishDate) : null;
  const start = schedule?.saleStartDate ? new Date(schedule.saleStartDate) : null;
  const end = schedule?.saleEndDate ? new Date(schedule.saleEndDate) : null;
  const evDate = eventDate ? new Date(String(eventDate).slice(0, 10) + 'T23:59:59') : null;

  const checks = [
    // Nội dung
    { key: 'summary', group: 'Nội dung', label: 'Mô tả ngắn từ 50 ký tự', ok: c.summary.trim().length >= 50, required: true },
    { key: 'full', group: 'Nội dung', label: 'Giới thiệu chi tiết từ 200 ký tự', ok: c.fullDescription.trim().length >= 200, required: true },
    { key: 'cover', group: 'Nội dung', label: 'Ảnh bìa (đã tải lên tệp hoặc link)', ok: Boolean(c.coverImg && c.coverImg.trim().length > 0 && IMAGE_SOURCE_RE.test(c.coverImg.trim())), required: true },
    { key: 'highlights', group: 'Nội dung', label: 'Ít nhất 3 điểm nổi bật', ok: c.highlights.filter(h => h.trim()).length >= 3, required: true },
    { key: 'lineup', group: 'Nội dung', label: 'Ít nhất 1 nghệ sĩ / khách mời', ok: c.lineup.filter(l => l.name?.trim()).length >= 1, required: true },
    { key: 'program', group: 'Nội dung', label: 'Chương trình có ít nhất 3 mốc giờ', ok: c.program.filter(p => p.time && p.title?.trim()).length >= 3, required: true },
    // Thời gian
    { key: 'times', group: 'Thời gian', label: 'Giờ mở cửa < giờ bắt đầu < giờ kết thúc', ok: !!(c.doorsOpenTime && c.startTime && c.endTime && c.doorsOpenTime < c.startTime && c.startTime < c.endTime), required: true },
    { key: 'sched', group: 'Thời gian', label: 'Ngày đăng bài ≤ mở bán < đóng bán', ok: !!(pub && start && end && pub <= start && start < end), required: true },
    { key: 'beforeEvent', group: 'Thời gian', label: 'Đóng bán trước khi sự kiện kết thúc', ok: !!(end && (!evDate || end <= evDate)), required: true },
    // Vé
    { key: 'tiers', group: 'Hạng vé', label: 'Mọi hạng vé có giá > 0 và số lượng > 0', ok: (tiers || []).length > 0 && tiers.every(t => t.tierName?.trim() && Number(t.price) > 0 && Number(t.quantity) > 0), required: true },
    { key: 'capacity', group: 'Hạng vé', label: `Tổng vé (${totalTix.toLocaleString('vi-VN')}) không vượt sức chứa (${Number(capacity || 0).toLocaleString('vi-VN')})`, ok: totalTix > 0 && totalTix <= Number(capacity || 0), required: true },
    { key: 'maxPerOrder', group: 'Hạng vé', label: 'Giới hạn 1–10 vé mỗi đơn', ok: Number(c.maxTicketsPerOrder) >= 1 && Number(c.maxTicketsPerOrder) <= 10, required: true },
    // Chính sách
    { key: 'age', group: 'Chính sách', label: 'Chọn giới hạn độ tuổi', ok: !!c.ageLimit, required: true },
    { key: 'refund', group: 'Chính sách', label: 'Chính sách hoàn / hủy vé (từ 30 ký tự)', ok: c.refundPolicy.trim().length >= 30, required: true },
    { key: 'transfer', group: 'Chính sách', label: 'Chính sách chuyển nhượng vé', ok: c.transferPolicy.trim().length >= 10, required: true },
    { key: 'entry', group: 'Chính sách', label: 'Quy định vào cửa (từ 30 ký tự)', ok: c.entryRules.trim().length >= 30, required: true },
    { key: 'prohibited', group: 'Chính sách', label: 'Danh sách vật dụng bị cấm', ok: c.prohibitedItems.trim().length >= 10, required: true },
    // Liên hệ
    { key: 'organizer', group: 'Liên hệ', label: 'Tên đơn vị tổ chức', ok: c.organizerName.trim().length >= 3, required: true },
    { key: 'hotline', group: 'Liên hệ', label: 'Hotline hợp lệ (số Việt Nam)', ok: PHONE_RE.test(c.hotline.trim()), required: true },
    { key: 'email', group: 'Liên hệ', label: 'Email hỗ trợ hợp lệ', ok: EMAIL_RE.test(c.supportEmail.trim()), required: true },
    // Khuyến nghị (không bắt buộc)
    { key: 'gallery', group: 'Khuyến nghị', label: 'Thêm ảnh thư viện', ok: c.gallery.filter(g => IMAGE_SOURCE_RE.test(g.trim())).length >= 1, required: false },
    { key: 'parking', group: 'Khuyến nghị', label: 'Thông tin gửi xe / di chuyển', ok: !!(c.parkingInfo.trim() || c.transportInfo.trim()), required: false },
    { key: 'dress', group: 'Khuyến nghị', label: 'Trang phục khuyến nghị', ok: !!c.dressCode.trim(), required: false },
    // Kiểm soát
    { key: 'reason', group: 'Kiểm soát', label: 'Lý do khi đổi giá/số lượng so với kế hoạch' + (isEdit && soldQuantity > 0 ? ' hoặc khi sửa bài đã có người mua' : ''), ok: !(hasDeviation || (isEdit && soldQuantity > 0)) || (changeReason || '').trim().length >= 10, required: true },
    { key: 'terms', group: 'Kiểm soát', label: 'Xác nhận nội dung đúng kế hoạch đã duyệt', ok: !!c.termsAccepted, required: true }
  ];
  return checks;
}
