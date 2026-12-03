// Cấu trúc nội dung bài đăng bán vé + bộ kiểm tra yêu cầu bắt buộc trước khi đăng / lưu chỉnh sửa

export const AGE_LIMIT_OPTIONS = [
  'Mọi lứa tuổi',
  'Từ 6 tuổi trở lên (dưới 12 tuổi cần người lớn đi kèm)',
  'Từ 13 tuổi trở lên',
  'Từ 16 tuổi trở lên',
  'Từ 18 tuổi trở lên (kiểm tra CCCD)'
];

export const EMPTY_POST_CONTENT = {
  summary: '',
  fullDescription: '',
  coverImg: '',
  gallery: [],
  highlights: [],
  lineup: [],          // [{ name, role }]
  program: [],         // [{ time, title }]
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
const URL_RE = /^https?:\/\/\S+$/i;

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
