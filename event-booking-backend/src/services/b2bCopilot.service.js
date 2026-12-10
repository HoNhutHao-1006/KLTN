/**
 * b2bCopilot.service.js
 * Bộ điều phối vòng lặp hội thoại gọi công cụ (Function Calling) với Gemini cho Trợ Lý Đối Tác Lumina.
 *
 * BƯỚC 1: Kiểm tra eventId sự kiện đang chọn thuộc về đối tác đăng nhập rồi truyền xuống mọi công cụ;
 *         tách bạch "tài khoản chưa có sự kiện nào" và "chưa chọn sự kiện".
 * BƯỚC 2: Trạng thái "không có công cụ phù hợp" (noMatchingTool) cho câu hỏi về thời tiết, thuế, pháp lý
 *         hoặc ngoài danh mục công cụ — KHÔNG gọi công cụ lạ, KHÔNG báo nhầm "Chưa đủ dữ liệu".
 * BƯỚC 3: Hỗ trợ getEventInfo kèm nút "Chỉ đường" mở Google Maps và ghi chú rõ chưa có dữ liệu giao thông thời gian thực.
 */

const mongoose = require('mongoose');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const AuditLog = require('../models/AuditLog');
const {
  TOOL_LABELS_VI,
  GEMINI_FUNCTION_DECLARATIONS,
  executeCopilotTool,
  verifyEventAccess
} = require('./b2bCopilotTools.service');

const MAX_TOOL_CALLS_PER_TURN = 5;
const DEFAULT_STEP_TIMEOUT_MS = 10000;
const DEFAULT_TOTAL_TIMEOUT_MS = 22000;

const TRAFFIC_DISCLAIMER_VI =
  'Hệ thống chưa có dữ liệu giao thông theo thời gian thực; bạn mở bản đồ để xem tuyến đường giờ đó.';

const SYSTEM_INSTRUCTION_VI = `Bạn là Trợ Lý Đối Tác Lumina của hệ thống quản lý sự kiện Lumina EMS.

NGUYÊN TẮC BẮT BUỘC (KHÔNG ĐƯỢC VI PHẠM):
1. Toàn bộ câu trả lời viết bằng TIẾNG VIỆT thuần túy, lịch sự, ngắn gọn. Không chèn tên hàm tiếng Anh hay thuật ngữ kỹ thuật.
2. CHỈ GỌI CÔNG CỤ KHI MÔ TẢ CÔNG CỤ KHỚP CÂU HỎI: Nếu không có công cụ nào phù hợp (ví dụ câu hỏi về thời tiết, tin tức bên ngoài, tư vấn thuế, pháp lý...), TUYỆT ĐỐI KHÔNG gọi công cụ không liên quan; hãy trả lời ngắn bằng tiếng Việt rằng hệ thống chưa có loại dữ liệu đó và gợi ý việc đối tác có thể làm. KHÔNG dùng cụm "Chưa đủ dữ liệu" cho trường hợp không có công cụ phù hợp.
3. MÃ TÍNH SỐ, BẠN CHỈ GIẢI THÍCH: Chỉ dùng đúng con số có trong kết quả JSON của công cụ đã gọi, ghi rõ nguồn công cụ và thời điểm tính toán.
4. Khi câu hỏi về tuyến đường, đường đi, giao thông giờ diễn, địa điểm hoặc giờ mở cổng: hãy gọi công cụ getEventInfo, nêu địa điểm/địa chỉ/giờ diễn thực tế và BẮT BUỘC ghi rõ câu: "${TRAFFIC_DISCLAIMER_VI}" nếu người dùng hỏi về tuyến đường hoặc giao thông.
5. Chỉ khi công cụ phù hợp đã chạy nhưng trả về "enough": false (sự kiện thiếu số liệu đầu vào) thì mới trả lời "Chưa đủ dữ liệu" kèm lý do công cụ nêu.
6. Công cụ chỉ đọc và mô phỏng; không khẳng định hệ thống đã tự thay đổi dữ liệu thật.`;

function formatVND(n) {
  return `${Math.round(Number(n) || 0).toLocaleString('vi-VN')} ₫`;
}

function formatNowVN() {
  return new Date().toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function withTimeout(promise, ms, label = 'Gemini API') {
  let timer = null;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const err = new Error(`Quá thời gian chờ (${ms}ms) khi gọi ${label}`);
      err.code = 'TIMEOUT';
      reject(err);
    }, ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

function isTrafficOrRouteQuestion(question = '') {
  const q = String(question || '').toLowerCase();
  return /tuyến\s*đường|đường\s*đi|chỉ\s*đường|đi\s*đường\s*nào|lộ\s*trình\s*di\s*chuyển|giao\s*thông|kẹt\s*xe|ùn\s*tắc|tắc\s*đường|di\s*chuyển\s*đến|đường\s*tới\s*sự\s*kiện/.test(q);
}

function isVenueOrScheduleInfoQuestion(question = '') {
  const q = String(question || '').toLowerCase();
  return /địa\s*điểm|địa\s*chỉ|ở\s*đâu|sân\s*nào|nhà\s*thi\s*đấu|mở\s*cổng|mấy\s*giờ\s*diễn|giờ\s*diễn|giờ\s*bắt\s*đầu|giờ\s*mở\s*cửa|giờ\s*kết\s*thúc|bản\s*đồ/.test(q);
}

/**
 * BƯỚC 2: Phân loại các câu hỏi thuộc miền dữ liệu hệ thống không có công cụ (thời tiết, thuế, pháp lý)
 * Trả lời ngắn bằng tiếng Việt, KHÔNG gọi công cụ lạ, KHÔNG dùng chữ "Chưa đủ dữ liệu".
 */
function classifyUnsupportedQuestion(question = '') {
  const q = String(question || '').toLowerCase().trim();

  // 1. Thời tiết / Khí tượng
  const weatherPatterns = [
    /thời\s*tiết/,
    /dự\s*báo\s*mưa/,
    /trời\s*(?:có\s*)?(?:mưa|nắng|giông|bão)/,
    /có\s*mưa\s*không/,
    /nhiệt\s*độ\s*(?:hôm|ngày)/,
    /khí\s*tượng/
  ];
  if (weatherPatterns.some(re => re.test(q))) {
    return {
      matched: true,
      code: 'NO_TOOL_WEATHER',
      reply:
        'Hệ thống hiện chưa có dữ liệu thời tiết cho ngày diễn ra sự kiện. ' +
        'Anh/chị có thể tra cứu địa điểm, giờ mở cổng của sự kiện tại đây hoặc trao đổi phương án mái che / dự phòng hiện trường cùng **Nhân viên tổ chức phụ trách**.',
      actions: [
        {
          label: 'Mở màn hình Gửi yêu cầu cho Nhân viên tổ chức',
          actionType: 'OPEN_SCREEN',
          targetView: 'change-requests'
        }
      ]
    };
  }

  // 2. Tư vấn thuế & Pháp lý chuyên sâu
  const taxLegalPatterns = [
    /tư\s*vấn\s*thuế/,
    /luật\s*thuế/,
    /thuế\s*thu\s*nhập\s*doanh\s*nghiệp/,
    /thuế\s*tndn\b/,
    /thuế\s*tncn\b/,
    /thuế\s*nhà\s*thầu/,
    /khấu\s*trừ\s*thuế/,
    /hoàn\s*thuế/,
    /lách\s*thuế/,
    /trốn\s*thuế/,
    /tối\s*ưu\s*thuế/,
    /kê\s*khai\s*thuế/,
    /quyết\s*toán\s*thuế/,
    /tư\s*vấn\s*pháp\s*lý/,
    /tư\s*vấn\s*luật/,
    /khởi\s*kiện/,
    /kiện\s*ra\s*tòa/,
    /tranh\s*chấp\s*tòa\s*án/,
    /bộ\s*luật\s*dân\s*sự/,
    /luật\s*thương\s*mại/
  ];
  if (taxLegalPatterns.some(re => re.test(q))) {
    return {
      matched: true,
      code: 'OUT_OF_SCOPE_TAX_LEGAL',
      reply:
        'Nội dung tư vấn chuyên sâu về thuế và pháp lý nằm ngoài phạm vi dữ liệu của Trợ Lý Đối Tác Lumina. ' +
        'Anh/chị vui lòng liên hệ trực tiếp **Nhân viên tổ chức phụ trách sự kiện** để được bộ phận chuyên môn hướng dẫn chính xác.',
      actions: [
        {
          label: 'Mở màn hình Gửi yêu cầu cho Nhân viên tổ chức',
          actionType: 'OPEN_SCREEN',
          targetView: 'change-requests'
        }
      ]
    };
  }

  return { matched: false };
}

function extractMentionedObjectId(question = '') {
  const match = String(question || '').match(/\b([a-f0-9]{24})\b/i);
  return match ? match[1] : null;
}

function extractScenarioParamsFromQuestion(question = '') {
  const q = String(question || '').toLowerCase();
  let discountPct = 0;
  let extraAttendees = 0;
  let salesRateChangePct = 0;

  const discountMatch = q.match(/giảm\s*(?:giá\s*(?:vé\s*)?)?(\d+(?:[.,]\d+)?)\s*%/);
  const increasePriceMatch = q.match(/tăng\s*giá\s*(?:vé\s*)?(\d+(?:[.,]\d+)?)\s*%/);
  if (discountMatch) {
    discountPct = parseFloat(discountMatch[1].replace(',', '.'));
  } else if (increasePriceMatch) {
    discountPct = -parseFloat(increasePriceMatch[1].replace(',', '.'));
  }

  const extraGuestMatch = q.match(/(?:thêm|tăng\s*thêm)\s*(\d+(?:[.,]\d+)?)\s*(?:vé|khách|người|khán\s*giả)/);
  const reduceGuestMatch = q.match(/(?:bớt|giảm)\s*(\d+(?:[.,]\d+)?)\s*(?:vé|khách|người|khán\s*giả)/);
  if (extraGuestMatch) {
    extraAttendees = parseInt(extraGuestMatch[1].replace(/[.,]/g, ''), 10) || 0;
  } else if (reduceGuestMatch) {
    extraAttendees = -(parseInt(reduceGuestMatch[1].replace(/[.,]/g, ''), 10) || 0);
  }

  const salesRateUpMatch = q.match(/(?:tốc\s*độ\s*bán|sản\s*lượng(?:\s*bán)?|lượng\s*vé)\s*tăng\s*(\d+(?:[.,]\d+)?)\s*%/);
  const salesRateDownMatch = q.match(/(?:tốc\s*độ\s*bán|sản\s*lượng(?:\s*bán)?|lượng\s*vé)\s*giảm\s*(\d+(?:[.,]\d+)?)\s*%/);
  if (salesRateUpMatch) {
    salesRateChangePct = parseFloat(salesRateUpMatch[1].replace(',', '.'));
  } else if (salesRateDownMatch) {
    salesRateChangePct = -parseFloat(salesRateDownMatch[1].replace(',', '.'));
  }

  return { discountPct, extraAttendees, salesRateChangePct };
}

/**
 * Bộ chọn công cụ khớp mô tả (KHÔNG BAO GIỜ ép gọi công cụ mặc định nếu câu hỏi không khớp!)
 */
function planFallbackToolCalls(question = '', targetEventId = null) {
  const q = String(question || '').toLowerCase();
  const mentionedId = extractMentionedObjectId(question);
  const effectiveEventId = mentionedId || targetEventId || undefined;
  const planned = [];

  const pushUnique = (name, args = {}) => {
    if (planned.length >= MAX_TOOL_CALLS_PER_TURN) return;
    if (!planned.some(p => p.name === name && JSON.stringify(p.args) === JSON.stringify(args))) {
      planned.push({ name, args });
    }
  };

  // 1. Tuyến đường / Đường đi / Giao thông / Địa điểm / Giờ mở cổng -> getEventInfo (BƯỚC 3)
  if (isTrafficOrRouteQuestion(q) || isVenueOrScheduleInfoQuestion(q)) {
    pushUnique('getEventInfo', { eventId: effectiveEventId });
  }

  // 2. Câu hỏi phức hợp về khả năng hòa vốn & giải pháp
  const isComplexBreakEvenAdvisory =
    (q.includes('kịp hòa vốn') || (q.includes('hòa vốn') && (q.includes('làm gì') || q.includes('kịp') || q.includes('giải pháp') || q.includes('phương án'))));

  if (isComplexBreakEvenAdvisory) {
    pushUnique('getBreakEven', { eventId: effectiveEventId });
    pushUnique('getSalesProgress', { eventId: effectiveEventId });
    pushUnique('forecastSales', { eventId: effectiveEventId });
    pushUnique('getRiskScore', { eventId: effectiveEventId });
    pushUnique('simulateScenario', { eventId: effectiveEventId, discountPct: 10, salesRateChangePct: 15, extraAttendees: 0 });
    return planned;
  }

  if (q.includes('giảm giá') || q.includes('tăng giá') || q.includes('mô phỏng') || q.includes('kịch bản') || q.includes('nếu thêm') || q.includes('giả sử')) {
    const scParams = extractScenarioParamsFromQuestion(question);
    pushUnique('simulateScenario', { eventId: effectiveEventId, ...scParams });
  }

  if (q.includes('hòa vốn')) {
    pushUnique('getBreakEven', { eventId: effectiveEventId });
  }

  if (q.includes('khu vực') || q.includes('hạng vé') || q.includes('khán đài') || q.includes('từng hạng')) {
    pushUnique('getSalesBySection', { eventId: effectiveEventId });
  }

  if (q.includes('dự báo') || q.includes('xu hướng') || q.includes('trung bình trượt') || q.includes('sắp tới bán')) {
    pushUnique('forecastSales', { eventId: effectiveEventId });
  }

  if (q.includes('đối soát') || q.includes('quyết toán') || q.includes('thực nhận') || q.includes('hoa hồng') || q.includes('mô hình a') || q.includes('mô hình b')) {
    pushUnique('getSettlementPreview', { eventId: effectiveEventId });
  }

  if (q.includes('so sánh phương án') || q.includes('các phương án') || q.includes('phiên bản kế hoạch') || q.includes('so sánh gói')) {
    pushUnique('getPlans' in { getPlans: false } ? 'comparePlans' : 'comparePlans', { eventId: effectiveEventId });
  }

  if (q.includes('sự kiện trước') || q.includes('lịch sử sự kiện') || q.includes('các kỳ trước') || q.includes('quá khứ')) {
    const askOtherPartner = q.includes('đối tác khác') && mentionedId ? mentionedId : undefined;
    pushUnique('compareWithPastEvents', askOtherPartner ? { partnerId: askOtherPartner } : {});
  }

  if (q.includes('trạng thái quy trình') || q.includes('quy trình') || q.includes('việc cần làm') || q.includes('bước tiếp') || q.includes('ai phụ trách') || q.includes('chịu trách nhiệm')) {
    pushUnique('getWorkflowStatus', { eventId: effectiveEventId });
  }

  if (q.includes('lịch thanh toán') || q.includes('đặt cọc') || q.includes('hợp đồng') || q.includes('đợt thanh toán') || q.includes('còn nợ')) {
    pushUnique('getPaymentSchedule', { eventId: effectiveEventId });
  }

  if (q.includes('rủi ro') || q.includes('nguy cơ') || q.includes('cảnh báo')) {
    pushUnique('getRiskScore', { eventId: effectiveEventId });
  }

  if (q.includes('độ lệch') || q.includes('vượt dự toán') || q.includes('chênh lệch chi phí') || q.includes('dự toán') || q.includes('ngân sách thực tế')) {
    pushUnique('getCostVariance', { eventId: effectiveEventId });
  }

  if (q.includes('tiến độ bán') || q.includes('bán vé') || q.includes('bán được bao nhiêu') || q.includes('doanh thu vé') || q.includes('lấp đầy') || q.includes('số vé')) {
    pushUnique('getSalesProgress', { eventId: effectiveEventId });
  }

  // BƯỚC 2: TUYỆT ĐỐI KHÔNG tự ý gọi getWorkflowStatus / getSalesProgress khi không có công cụ nào khớp câu hỏi!
  return planned.slice(0, MAX_TOOL_CALLS_PER_TURN);
}

function buildNoMatchingToolResponse() {
  return (
    'Hệ thống hiện chưa có loại dữ liệu hoặc công cụ phù hợp với câu hỏi này. ' +
    'Anh/chị có thể hỏi em về các nội dung của sự kiện đang chọn gồm:\n' +
    '• **Địa điểm, giờ mở cổng & chỉ đường bản đồ**\n' +
    '• **Tiến độ bán vé, doanh số theo khu vực & dự báo bán vé**\n' +
    '• **Điểm hòa vốn, mô phỏng giảm giá & tạm tính đối soát A/B/C**\n' +
    '• **Trạng thái quy trình, lịch thanh toán hợp đồng, điểm rủi ro & độ lệch chi phí**'
  );
}

/**
 * Xây dựng Thẻ số liệu (cards), Biểu đồ nhỏ (chart), Dòng nguồn (sources) và Nút hành động (actions)
 */
function buildStructuredUiArtifacts(executedTools = []) {
  const sources = [];
  const cards = [];
  let chart = null;
  const actionsMap = new Map();

  const addAction = (key, actionObj) => {
    if (!actionsMap.has(key) && actionsMap.size < 3) {
      actionsMap.set(key, actionObj);
    }
  };

  for (const item of executedTools) {
    const res = item.result || {};
    sources.push({
      toolName: item.name,
      toolLabel: res.toolLabel || TOOL_LABELS_VI[item.name] || item.name,
      eventTitle: res.eventTitle || null,
      calculatedAt: res.calculatedAt || item.calledAt,
      calculatedAtVN: res.calculatedAtVN || formatNowVN(),
      status: res.accessDenied
        ? 'TU_CHOI_QUYEN'
        : res.noEventsOwned
          ? 'CHUA_CO_SU_KIEN'
          : res.requireEventSelection
            ? 'CHUA_CHON_SU_KIEN'
            : res.enough === false
              ? 'CHUA_DU_DU_LIEU'
              : 'THANH_CONG'
    });

    if (!res.ok || res.accessDenied || res.enough === false) continue;

    switch (item.name) {
      case 'getEventInfo': {
        cards.push(
          {
            title: 'Địa điểm tổ chức',
            value: res.venueName,
            subValue: res.address !== res.venueName ? res.address : `Ngày diễn: ${res.date}`,
            tone: 'info'
          },
          {
            title: 'Khung giờ sự kiện',
            value: res.startTime !== 'Chưa cập nhật' ? `${res.startTime} – ${res.endTime}` : res.date,
            subValue: `Mở cổng đón khách: ${res.doorsOpenTime}`,
            tone: 'success'
          }
        );
        if (res.directionsUrl) {
          addAction('google-maps-directions', {
            label: 'Chỉ đường',
            actionType: 'EXTERNAL_LINK',
            targetView: '',
            externalUrl: res.directionsUrl
          });
        }
        break;
      }

      case 'getBreakEven': {
        cards.push(
          {
            title: 'Vé cần bán thêm để hòa vốn',
            value: `${res.ticketsNeeded.toLocaleString('vi-VN')} vé`,
            subValue: res.isBreakEvenReached ? 'Đã đạt mốc hòa vốn' : `Mốc hòa vốn: ${res.breakEvenTickets.toLocaleString('vi-VN')} vé`,
            tone: res.isBreakEvenReached ? 'success' : 'warning'
          },
          {
            title: 'Tiến độ hòa vốn',
            value: `${res.breakEvenProgressPct}%`,
            subValue: `Đã bán ${res.currentTicketsSold.toLocaleString('vi-VN')} / ${res.breakEvenTickets.toLocaleString('vi-VN')} vé`,
            tone: res.isBreakEvenReached ? 'success' : 'info'
          }
        );
        if (!chart) {
          chart = {
            title: 'So sánh vé đã bán với mốc hòa vốn',
            type: 'BAR',
            unit: 'vé',
            items: [
              { label: 'Đã bán hiện tại', value: res.currentTicketsSold, displayValue: `${res.currentTicketsSold.toLocaleString('vi-VN')} vé`, pct: res.totalCapacity > 0 ? Math.min(100, Math.round((res.currentTicketsSold / res.totalCapacity) * 100)) : res.breakEvenProgressPct, tone: 'info' },
              { label: 'Mốc hòa vốn', value: res.breakEvenTickets, displayValue: `${res.breakEvenTickets.toLocaleString('vi-VN')} vé`, pct: res.totalCapacity > 0 ? Math.min(100, Math.round((res.breakEvenTickets / res.totalCapacity) * 100)) : 100, tone: 'warning' },
              ...(res.totalCapacity > 0 ? [{ label: 'Tổng sức chứa', value: res.totalCapacity, displayValue: `${res.totalCapacity.toLocaleString('vi-VN')} vé`, pct: 100, tone: 'neutral' }] : [])
            ]
          };
        }
        addAction('revenue', { label: 'Mở màn hình Doanh thu & Đối soát', actionType: 'OPEN_SCREEN', targetView: 'revenue-settlement' });
        break;
      }

      case 'simulateScenario': {
        const sim = res.simulated;
        const base = res.baseline;
        cards.push(
          {
            title: 'Doanh thu kịch bản',
            value: formatVND(sim.simulatedGrossRevenue),
            subValue: `${sim.simulatedTickets.toLocaleString('vi-VN')} vé × ${formatVND(sim.simulatedUnitPrice)}`,
            tone: sim.revenueDelta >= 0 ? 'success' : 'warning'
          },
          {
            title: 'Chênh lệch so với cơ sở',
            value: `${sim.revenueDelta >= 0 ? '+' : ''}${formatVND(sim.revenueDelta)}`,
            subValue: `${sim.revenueDeltaPct >= 0 ? '+' : ''}${sim.revenueDeltaPct}% so với ${formatVND(base.baseGrossRevenue)}`,
            tone: sim.revenueDelta >= 0 ? 'success' : 'danger'
          }
        );
        const maxRev = Math.max(base.baseGrossRevenue, sim.simulatedGrossRevenue, 1);
        chart = {
          title: 'Đối chiếu doanh thu: Cơ sở và Kịch bản mô phỏng',
          type: 'BAR',
          unit: '₫',
          items: [
            {
              label: 'Phương án hiện tại',
              value: base.baseGrossRevenue,
              displayValue: formatVND(base.baseGrossRevenue),
              pct: Math.round((base.baseGrossRevenue / maxRev) * 100),
              tone: 'info'
            },
            {
              label: `Kịch bản (${res.inputs.discountPct ? `giảm ${res.inputs.discountPct}%` : 'điều chỉnh'})`,
              value: sim.simulatedGrossRevenue,
              displayValue: formatVND(sim.simulatedGrossRevenue),
              pct: Math.round((sim.simulatedGrossRevenue / maxRev) * 100),
              tone: sim.revenueDelta >= 0 ? 'success' : 'warning'
            }
          ]
        };
        addAction('draft-promo', {
          label: 'Tạo bản nháp yêu cầu điều chỉnh chính sách vé',
          actionType: 'CREATE_DRAFT',
          targetView: 'change-requests',
          draftPayload: JSON.stringify({
            eventId: res.eventId,
            draftType: 'TICKET_PROMOTION_ADJUSTMENT',
            title: `Bản nháp đề xuất điều chỉnh giá/ưu đãi vé (${res.eventTitle})`,
            summary: `Đề xuất xem xét kịch bản điều chỉnh ${res.inputs.discountPct}% giá vé — Doanh thu dự kiến ${formatVND(sim.simulatedGrossRevenue)}.`
          })
        });
        break;
      }

      case 'getSalesProgress': {
        cards.push(
          {
            title: 'Sản lượng tiêu thụ vé',
            value: `${res.ticketsSold.toLocaleString('vi-VN')} / ${res.totalCapacity.toLocaleString('vi-VN')} vé`,
            subValue: `Tỷ lệ lấp đầy: ${res.fillRatePct}%`,
            tone: res.fillRatePct >= 60 ? 'success' : 'info'
          },
          {
            title: 'Doanh thu vé ròng',
            value: formatVND(res.netTicketRevenue),
            subValue: `Giá bình quân: ${formatVND(res.avgTicketPrice)}/vé`,
            tone: 'info'
          }
        );
        if (!chart) {
          chart = {
            title: 'Tỷ lệ tiêu thụ trên tổng sức chứa',
            type: 'PROGRESS',
            unit: '%',
            items: [
              { label: 'Tỷ lệ lấp đầy vé', value: res.fillRatePct, displayValue: `${res.fillRatePct}% (${res.ticketsSold}/${res.totalCapacity} vé)`, pct: Math.min(100, Math.round(res.fillRatePct)), tone: 'success' }
            ]
          };
        }
        addAction('revenue', { label: 'Mở màn hình Doanh thu & Đối soát', actionType: 'OPEN_SCREEN', targetView: 'revenue-settlement' });
        break;
      }

      case 'getSalesBySection': {
        if (!chart && Array.isArray(res.sections) && res.sections.length > 0) {
          chart = {
            title: 'Tỷ lệ lấp đầy theo khu vực / hạng vé',
            type: 'BAR',
            unit: '%',
            items: res.sections.slice(0, 5).map(sec => ({
              label: sec.sectionName,
              value: sec.fillRatePct,
              displayValue: `${sec.sold}/${sec.capacity} vé (${sec.fillRatePct}%)`,
              pct: Math.min(100, Math.round(sec.fillRatePct)),
              tone: sec.fillRatePct >= 70 ? 'success' : 'info'
            }))
          };
        }
        addAction('seating', { label: 'Mở Sơ đồ ghế & Khu vực vé', actionType: 'OPEN_SCREEN', targetView: 'seating' });
        break;
      }

      case 'forecastSales': {
        cards.push({
          title: 'Dự báo tổng vé đến ngày diễn',
          value: `${res.projectedTotalTickets.toLocaleString('vi-VN')} vé`,
          subValue: `Tốc độ TB ${res.windowDays} ngày: ${res.avgDailyTickets} vé/ngày`,
          tone: 'info'
        });
        break;
      }

      case 'getSettlementPreview': {
        cards.push({
          title: `Đối soát tạm tính (${res.salesModel})`,
          value: formatVND(res.salesModel === 'B' ? res.netTicketForPartner : res.netTicketRevenue),
          subValue: res.salesModelLabel,
          tone: 'success'
        });
        addAction('settlement', { label: 'Mở Bảng Đối Soát Doanh Thu', actionType: 'OPEN_SCREEN', targetView: 'revenue-settlement' });
        break;
      }

      case 'getWorkflowStatus': {
        cards.push({
          title: 'Trạng thái quy trình hiện tại',
          value: res.currentStatusLabel,
          subValue: `Phụ trách bước tiếp: ${res.responsibleParty}`,
          tone: 'info'
        });
        if (res.suggestedScreen) {
          addAction('workflow-screen', {
            label: 'Mở phân hệ thực hiện bước tiếp theo',
            actionType: 'OPEN_SCREEN',
            targetView: res.suggestedScreen
          });
        }
        break;
      }

      case 'getPaymentSchedule': {
        cards.push(
          {
            title: 'Đã thanh toán hợp đồng',
            value: formatVND(res.paidAmount),
            subValue: `Tổng hợp đồng: ${formatVND(res.totalContractAmount)}`,
            tone: 'success'
          },
          {
            title: 'Số tiền còn lại',
            value: formatVND(res.remainingAmount),
            subValue: res.overdueCount > 0 ? `Có ${res.overdueCount} đợt quá hạn` : 'Đúng tiến độ thanh toán',
            tone: res.overdueCount > 0 ? 'danger' : 'info'
          }
        );
        if (!chart && Array.isArray(res.installments) && res.installments.length > 0) {
          const maxInst = Math.max(...res.installments.map(i => i.amount), 1);
          chart = {
            title: 'Các đợt thanh toán hợp đồng',
            type: 'BAR',
            unit: '₫',
            items: res.installments.map(inst => ({
              label: `Đợt ${inst.installment} (${inst.statusLabel})`,
              value: inst.amount,
              displayValue: formatVND(inst.amount),
              pct: Math.round((inst.amount / maxInst) * 100),
              tone: inst.status === 'PAID' ? 'success' : inst.status === 'OVERDUE' ? 'danger' : 'warning'
            }))
          };
        }
        addAction('contracts', { label: 'Mở Hợp đồng & Thanh toán', actionType: 'OPEN_SCREEN', targetView: 'contracts' });
        break;
      }

      case 'getRiskScore': {
        cards.push({
          title: 'Điểm rủi ro sự kiện',
          value: `${res.totalRiskScore}/100 (${res.riskLevel})`,
          subValue: `Còn ${Math.max(0, res.daysRemaining)} ngày đến ngày diễn`,
          tone: res.totalRiskScore >= 60 ? 'danger' : res.totalRiskScore >= 35 ? 'warning' : 'success'
        });
        if (!chart && Array.isArray(res.breakdown) && res.breakdown.length > 0) {
          chart = {
            title: 'Phân rã điểm rủi ro theo nhóm yếu tố',
            type: 'BAR',
            unit: 'điểm',
            items: res.breakdown.map(b => ({
              label: b.factor,
              value: b.points,
              displayValue: `${b.points}/${b.maxPoints} điểm`,
              pct: b.maxPoints > 0 ? Math.round((b.points / b.maxPoints) * 100) : 0,
              tone: b.points >= 20 ? 'danger' : b.points > 0 ? 'warning' : 'success'
            }))
          };
        }
        addAction('milestones', { label: 'Mở Tiến độ & Mốc triển khai', actionType: 'OPEN_SCREEN', targetView: 'milestones' });
        break;
      }

      case 'getCostVariance': {
        cards.push({
          title: 'Chênh lệch chi phí dự toán',
          value: `${res.totalVariance >= 0 ? '+' : ''}${formatVND(res.totalVariance)}`,
          subValue: `Tỷ lệ lệch: ${res.totalVariancePct >= 0 ? '+' : ''}${res.totalVariancePct}%`,
          tone: res.totalVariance > 0 ? 'warning' : 'success'
        });
        if (!chart && Array.isArray(res.items) && res.items.length > 0) {
          const maxCost = Math.max(...res.items.map(i => Math.max(i.estimatedAmount, i.actualAmount)), 1);
          chart = {
            title: 'Chi phí thực tế theo hạng mục dự toán',
            type: 'BAR',
            unit: '₫',
            items: res.items.slice(0, 5).map(it => ({
              label: it.categoryLabel,
              value: it.actualAmount,
              displayValue: `${formatVND(it.actualAmount)} (${it.variancePct >= 0 ? '+' : ''}${it.variancePct}%)`,
              pct: Math.round((it.actualAmount / maxCost) * 100),
              tone: it.variance > 0 ? 'warning' : 'success'
            }))
          };
        }
        addAction('quotations', { label: 'Mở Bảng dự toán & Báo giá', actionType: 'OPEN_SCREEN', targetView: 'quotations' });
        break;
      }

      case 'comparePlans': {
        if (Array.isArray(res.plans) && res.plans.length > 0) {
          const latest = res.plans[res.plans.length - 1];
          cards.push({
            title: `Phương án v${latest.version}`,
            value: formatVND(latest.totalClientPrice),
            subValue: `Hòa vốn: ${latest.breakEvenTickets.toLocaleString('vi-VN')} vé`,
            tone: 'info'
          });
        }
        addAction('quotations', { label: 'Mở Bảng so sánh Phương án', actionType: 'OPEN_SCREEN', targetView: 'quotations' });
        break;
      }

      case 'compareWithPastEvents': {
        cards.push({
          title: `Trung bình ${res.eventCount} sự kiện của đối tác`,
          value: `${res.avgFillRatePct}% lấp đầy`,
          subValue: `Doanh thu TB: ${formatVND(res.avgGrossRevenue)}`,
          tone: 'info'
        });
        addAction('history', { label: 'Mở Lịch sử Sự kiện của tôi', actionType: 'OPEN_SCREEN', targetView: 'my-events' });
        break;
      }

      default:
        break;
    }
  }

  return {
    sources,
    cards: cards.slice(0, 4),
    chart,
    actions: Array.from(actionsMap.values())
  };
}

/**
 * Bộ sinh câu trả lời tiếng Việt trực tiếp từ kết quả công cụ đã chạy
 */
function buildDirectVietnameseAnswer(question, executedTools = [], { stoppedByMaxToolLimit = false } = {}) {
  if (!executedTools || executedTools.length === 0) {
    return buildNoMatchingToolResponse();
  }

  const denied = executedTools.find(t => t.result?.accessDenied);
  if (denied) {
    return `🔒 **${denied.result.message}**`;
  }

  const noEvents = executedTools.find(t => t.result?.noEventsOwned);
  if (noEvents) {
    return noEvents.result.message;
  }

  const needSelection = executedTools.find(t => t.result?.requireEventSelection);
  if (needSelection) {
    return needSelection.result.message;
  }

  const asksTraffic = isTrafficOrRouteQuestion(question);
  const sections = [];

  for (const item of executedTools) {
    const r = item.result || {};
    const label = r.toolLabel || TOOL_LABELS_VI[item.name] || item.name;

    if (r.enough === false) {
      sections.push(`• **${label}:** Chưa đủ dữ liệu (${r.message || 'Thiếu dữ liệu đầu vào trên hệ thống'}).`);
      continue;
    }

    if (!r.ok) {
      sections.push(`• **${label}:** Không thể tra cứu (${r.message || 'Lỗi truy vấn dữ liệu'}).`);
      continue;
    }

    switch (item.name) {
      case 'getEventInfo': {
        let infoLine =
          `• **${label} (${r.eventTitle}):**\n` +
          `  - **Địa điểm:** ${r.venueName}\n` +
          `  - **Địa chỉ:** ${r.address}\n` +
          `  - **Ngày diễn:** ${r.date}${r.endDate ? ` – ${r.endDate}` : ''}\n` +
          `  - **Giờ mở cổng:** ${r.doorsOpenTime} • **Giờ biểu diễn:** ${r.startTime} – ${r.endTime}`;
        if (asksTraffic) {
          infoLine += `\n\n⚠️ **Lưu ý giao thông:** ${TRAFFIC_DISCLAIMER_VI}`;
        }
        sections.push(infoLine);
        break;
      }

      case 'getBreakEven': {
        if (r.isBreakEvenReached) {
          sections.push(
            `• **${label} (${r.eventTitle}):** Sự kiện **đã vượt điểm hòa vốn**! Đã bán **${r.currentTicketsSold.toLocaleString('vi-VN')} vé**, vượt mốc hòa vốn **${r.breakEvenTickets.toLocaleString('vi-VN')} vé** (ngân sách mục tiêu **${formatVND(r.totalTargetCost)}**, giá vé bình quân **${formatVND(r.avgTicketPrice)}**).`
          );
        } else {
          sections.push(
            `• **${label} (${r.eventTitle}):** Cần bán thêm **${r.ticketsNeeded.toLocaleString('vi-VN')} vé** nữa để đạt điểm hòa vốn (**${r.breakEvenTickets.toLocaleString('vi-VN')} vé**, tương đương **${formatVND(r.breakEvenGrossRevenue)}**). Hiện đã bán **${r.currentTicketsSold.toLocaleString('vi-VN')} vé** (đạt **${r.breakEvenProgressPct}%** mốc hòa vốn, còn thiếu **${formatVND(r.revenueShortfall)}**).`
          );
        }
        break;
      }

      case 'simulateScenario': {
        const s = r.simulated;
        const b = r.baseline;
        sections.push(
          `• **${label} (${r.eventTitle}):** Với mức điều chỉnh giảm giá **${r.inputs.discountPct}%**${r.inputs.salesRateChangePct ? `, thay đổi sản lượng **${r.inputs.salesRateChangePct >= 0 ? '+' : ''}${r.inputs.salesRateChangePct}%**` : ''}${r.inputs.extraAttendees ? `, thêm **${r.inputs.extraAttendees} khách**` : ''}:\n` +
          `  - Giá vé bình quân mới: **${formatVND(s.simulatedUnitPrice)}** (giá gốc **${formatVND(b.baseUnitPrice)}**).\n` +
          `  - Sản lượng kịch bản: **${s.simulatedTickets.toLocaleString('vi-VN')} vé**.\n` +
          `  - Doanh thu gộp dự kiến: **${formatVND(s.simulatedGrossRevenue)}** (chênh lệch **${s.revenueDelta >= 0 ? '+' : ''}${formatVND(s.revenueDelta)}**, tức **${s.revenueDeltaPct >= 0 ? '+' : ''}${s.revenueDeltaPct}%** so với mức cơ sở **${formatVND(b.baseGrossRevenue)}**).` +
          (s.newBreakEvenTickets ? `\n  - Mốc hòa vốn mới ở mức giá này: **${s.newBreakEvenTickets.toLocaleString('vi-VN')} vé** (${s.reachesBreakEven ? 'Đạt hòa vốn' : 'Chưa đạt hòa vốn, cần bán thêm hoặc kết hợp kích cầu sản lượng'}).` : '')
        );
        break;
      }

      case 'getSalesProgress': {
        sections.push(
          `• **${label} (${r.eventTitle}):** Đã tiêu thụ **${r.ticketsSold.toLocaleString('vi-VN')} / ${r.totalCapacity.toLocaleString('vi-VN')} vé** (tỷ lệ lấp đầy **${r.fillRatePct}%**, còn **${r.remainingTickets.toLocaleString('vi-VN')} vé** trống). Doanh thu vé ròng hiện đạt **${formatVND(r.netTicketRevenue)}**.`
        );
        break;
      }

      case 'getSalesBySection': {
        const topLines = (r.sections || []).slice(0, 4).map(
          sec => `${sec.sectionName}: **${sec.sold}/${sec.capacity} vé** (${sec.fillRatePct}%, doanh thu **${formatVND(sec.revenue)}**)`
        ).join('; ');
        sections.push(`• **${label} (${r.eventTitle}):** ${topLines}.`);
        break;
      }

      case 'forecastSales': {
        sections.push(
          `• **${label} (${r.eventTitle}):** Trung bình trượt ${r.windowDays} ngày gần nhất đạt **${r.avgDailyTickets} vé/ngày** (**${formatVND(r.avgDailyRevenue)}/ngày**). Trong **${r.daysRemaining} ngày** còn lại, dự báo bán thêm khoảng **${r.projectedAdditionalTickets.toLocaleString('vi-VN')} vé**, nâng tổng sản lượng dự kiến lên **${r.projectedTotalTickets.toLocaleString('vi-VN')} vé** (**${formatVND(r.projectedTotalRevenue)}**).`
        );
        break;
      }

      case 'getSettlementPreview': {
        if (r.salesModel === 'B') {
          sections.push(
            `• **${label} (${r.salesModelLabel}):** Doanh thu vé ròng **${formatVND(r.netTicketRevenue)}**, hoa hồng nền tảng (${r.commissionRatePct}%) là **${formatVND(r.luminaCommissionAmount)}**, phần vé ròng thuộc đối tác là **${formatVND(r.netTicketForPartner)}** (đã chuyển **${formatVND(r.alreadyTransferredToPartner)}**, dự kiến còn nhận **${formatVND(r.remainingEscrowPayableToPartner)}**).`
          );
        } else {
          sections.push(
            `• **${label} (${r.salesModelLabel}):** Doanh thu vé ròng thuộc đối tác **${formatVND(r.netTicketRevenue)}**. Tổng giá trị hợp đồng dịch vụ **${formatVND(r.serviceContractTotal || 0)}** (đã thanh toán **${formatVND(r.serviceContractPaid || 0)}**, còn lại **${formatVND(r.serviceContractRemaining || 0)}**).`
          );
        }
        break;
      }

      case 'comparePlans': {
        const pLines = (r.plans || []).map(
          p => `Phiên bản ${p.version} (*${p.title}*): dự toán **${formatVND(p.totalClientPrice)}**, doanh thu kỳ vọng **${formatVND(p.expectedTicketRevenue)}**, hòa vốn **${p.breakEvenTickets.toLocaleString('vi-VN')} vé**`
        ).join('; ');
        sections.push(`• **${label} (${r.eventTitle}):** ${pLines}.`);
        break;
      }

      case 'compareWithPastEvents': {
        sections.push(
          `• **${label}:** Trung bình **${r.eventCount} sự kiện** của đối tác đạt tỷ lệ lấp đầy **${r.avgFillRatePct}%** và doanh thu vé bình quân **${formatVND(r.avgGrossRevenue)}**.`
        );
        break;
      }

      case 'getWorkflowStatus': {
        sections.push(
          `• **${label} (${r.eventTitle}):** Đang ở bước **${r.currentStatusLabel}**. Việc cần làm tiếp theo: *${r.nextActionRequired}* — Bên chịu trách nhiệm: **${r.responsibleParty}**.`
        );
        break;
      }

      case 'getPaymentSchedule': {
        sections.push(
          `• **${label} (${r.eventTitle}):** Tổng giá trị hợp đồng **${formatVND(r.totalContractAmount)}**, đã thanh toán **${formatVND(r.paidAmount)}**, còn lại **${formatVND(r.remainingAmount)}**${r.nextInstallment ? ` (Đợt kế tiếp: Đợt ${r.nextInstallment.installment} — **${formatVND(r.nextInstallment.amount)}**, trạng thái: *${r.nextInstallment.statusLabel}*)` : ''}.`
        );
        break;
      }

      case 'getRiskScore': {
        const factorText = (r.breakdown || [])
          .filter(b => b.points > 0)
          .map(b => `${b.factor} (+${b.points} điểm)`)
          .join(', ') || 'Các chỉ số đều trong ngưỡng an toàn';
        sections.push(
          `• **${label} (${r.eventTitle}):** Tổng điểm rủi ro **${r.totalRiskScore}/100** (Mức **${r.riskLevel}**). Phân rã yếu tố: ${factorText}.`
        );
        break;
      }

      case 'getCostVariance': {
        sections.push(
          `• **${label} (${r.eventTitle}):** Tổng dự toán **${formatVND(r.totalEstimated)}**, thực tế ghi nhận **${formatVND(r.totalActual)}**, độ lệch **${r.totalVariance >= 0 ? '+' : ''}${formatVND(r.totalVariance)}** (**${r.totalVariancePct >= 0 ? '+' : ''}${r.totalVariancePct}%**; có **${r.overrunCount}** hạng mục vượt dự toán).`
        );
        break;
      }

      default:
        break;
    }
  }

  const beTool = executedTools.find(t => t.name === 'getBreakEven' && t.result?.enough);
  const fcTool = executedTools.find(t => t.name === 'forecastSales');
  if (beTool && executedTools.length >= 2) {
    const be = beTool.result;
    if (!be.isBreakEvenReached) {
      if (fcTool?.result?.enough) {
        const fc = fcTool.result;
        const willReach = fc.projectedTotalTickets >= be.breakEvenTickets;
        sections.push(
          willReach
            ? `💡 **Đánh giá khả năng hòa vốn:** Với tốc độ trung bình trượt hiện tại (**${fc.avgDailyTickets} vé/ngày**), dự kiến tổng vé đạt **${fc.projectedTotalTickets.toLocaleString('vi-VN')} vé**, **kịp vượt mốc hòa vốn** (${be.breakEvenTickets.toLocaleString('vi-VN')} vé).`
            : `💡 **Đánh giá & Đề xuất hành động:** Với tốc độ hiện tại (**${fc.avgDailyTickets} vé/ngày**), dự kiến đạt **${fc.projectedTotalTickets.toLocaleString('vi-VN')} vé** — **chưa kịp mốc hòa vốn** (${be.breakEvenTickets.toLocaleString('vi-VN')} vé). Anh/chị có thể mở màn hình tạo bản nháp ưu đãi vé theo nhóm hoặc rà soát lại các hạng mục dự toán cùng Nhân viên tổ chức.`
        );
      } else {
        sections.push(
          `💡 **Đề xuất hành động tiếp theo:** Do sự kiện còn cần **${be.ticketsNeeded.toLocaleString('vi-VN')} vé** để hòa vốn, anh/chị có thể sử dụng nút bên dưới để tạo bản nháp chương trình kích cầu vé hoặc mở bảng Doanh thu & Đối soát để rà soát theo từng hạng vé.`
        );
      }
    }
  }

  if (stoppedByMaxToolLimit) {
    sections.push(
      `ℹ️ *Lưu ý: Hệ thống đã dừng ở giới hạn an toàn tối đa ${MAX_TOOL_CALLS_PER_TURN} lần gọi công cụ cho một lượt hỏi và tổng hợp từ toàn bộ kết quả đã thu thập ở trên.*`
    );
  }

  const lastTimeVN = executedTools[executedTools.length - 1]?.result?.calculatedAtVN || formatNowVN();
  const usedNames = [...new Set(executedTools.map(t => t.result?.toolLabel || TOOL_LABELS_VI[t.name] || t.name))].join(', ');
  sections.push(`📌 *Nguồn đối chiếu: ${usedNames} — Thời điểm tính: ${lastTimeVN}.*`);

  return sections.join('\n\n');
}

/**
 * Ghi nhật ký kiểm toán cho mỗi lượt hỏi đáp của đối tác
 */
async function writeCopilotAuditLog({ sessionUser, eventId, question, executedTools, usedGemini, fallbackReason, stoppedByMaxToolLimit, noMatchingTool, startedAt }) {
  try {
    const durationMs = Date.now() - startedAt;
    const actorId = sessionUser?._id || sessionUser?.id;
    const validActorId = actorId && mongoose.isValidObjectId(String(actorId)) ? actorId : undefined;
    const validEventId = eventId && mongoose.isValidObjectId(String(eventId)) ? eventId : undefined;

    await AuditLog.create({
      actorId: validActorId,
      userId: validActorId,
      userName: sessionUser?.companyName || sessionUser?.fullname || sessionUser?.username || 'Khách chưa xác thực',
      userRole: sessionUser?.role || 'UNKNOWN',
      eventId: validEventId,
      action: 'PARTNER_COPILOT_QUERY',
      entity: 'B2B_COPILOT',
      entityId: validEventId ? String(validEventId) : String(validActorId || 'GLOBAL'),
      reason: `Câu hỏi B2B Copilot: "${String(question || '').slice(0, 240)}"`,
      at: new Date(startedAt),
      newValue: {
        question: String(question || ''),
        askedAt: new Date(startedAt).toISOString(),
        completedAt: new Date().toISOString(),
        durationMs,
        usedGemini: Boolean(usedGemini),
        fallbackReason: fallbackReason || null,
        noMatchingTool: Boolean(noMatchingTool),
        stoppedByMaxToolLimit: Boolean(stoppedByMaxToolLimit),
        toolCallCount: executedTools.length,
        toolsCalled: executedTools.map(t => ({
          toolName: t.name,
          toolLabel: TOOL_LABELS_VI[t.name] || t.name,
          args: t.args,
          calledAt: t.calledAt,
          durationMs: t.durationMs,
          ok: Boolean(t.result?.ok),
          enough: t.result?.enough !== false,
          accessDenied: Boolean(t.result?.accessDenied)
        }))
      }
    });
  } catch (err) {
    console.warn('[B2B Copilot Audit] Không thể ghi nhật ký kiểm toán:', err.message);
  }
}

/**
 * Hàm chính xử lý mỗi lượt hội thoại của Trợ Lý Đối Tác Lumina
 */
async function askPartnerCopilot(params = {}, sessionUser = null, options = {}) {
  const startedAt = Date.now();
  const question = String(params.question || '').trim();
  const activeEventId = params.eventId != null ? String(params.eventId).trim() : '';
  const rawHistory = Array.isArray(params.history) ? params.history : [];
  const stepTimeoutMs = Number(options.stepTimeoutMs) || DEFAULT_STEP_TIMEOUT_MS;
  const totalTimeoutMs = Number(options.totalTimeoutMs) || DEFAULT_TOTAL_TIMEOUT_MS;

  if (!question) {
    return {
      reply: 'Vui lòng nhập câu hỏi cần tra cứu về sự kiện của anh/chị.',
      sources: [],
      cards: [],
      chart: null,
      actions: [],
      meta: {
        usedGemini: false,
        fallbackUsed: false,
        fallbackReason: null,
        noMatchingTool: false,
        toolCallCount: 0,
        stoppedByMaxToolLimit: false,
        durationMs: 0,
        calculatedAtVN: formatNowVN()
      }
    };
  }

  // ── BƯỚC 2: KIỂM TRA CÂU HỎI NGOÀI PHẠM VI CÔNG CỤ (THỜI TIẾT, THUẾ, PHÁP LÝ) ──
  const unsupported = classifyUnsupportedQuestion(question);
  if (unsupported.matched) {
    await writeCopilotAuditLog({
      sessionUser,
      eventId: activeEventId || null,
      question,
      executedTools: [],
      usedGemini: false,
      fallbackReason: unsupported.code,
      stoppedByMaxToolLimit: false,
      noMatchingTool: true,
      startedAt
    });

    return {
      reply: unsupported.reply,
      sources: [],
      cards: [],
      chart: null,
      actions: unsupported.actions || [],
      meta: {
        usedGemini: false,
        fallbackUsed: false,
        fallbackReason: unsupported.code,
        noMatchingTool: true,
        toolCallCount: 0,
        stoppedByMaxToolLimit: false,
        durationMs: Date.now() - startedAt,
        calculatedAtVN: formatNowVN()
      }
    };
  }

  // ── BƯỚC 1: KIỂM TRA SỰ KIỆN ĐANG CHỌN & QUYỀN SỞ HỮU Ở MÁY CHỦ TRƯỚC KHI CHẠY CÔNG CỤ ──
  const mentionedId = extractMentionedObjectId(question);
  const candidateEventId = activeEventId || mentionedId || '';
  const isPastComparisonOnly =
    /sự\s*kiện\s*trước|lịch\s*sử\s*sự\s*kiện|các\s*kỳ\s*trước|quá\s*khứ/i.test(question) && !candidateEventId;

  let verifiedEventId = candidateEventId;
  if (!isPastComparisonOnly) {
    const preAccess = await verifyEventAccess(candidateEventId, sessionUser);
    if (!preAccess.allowed) {
      const errInfo = preAccess.error || {};
      let replyMsg = errInfo.message || 'Không thể truy cập sự kiện này.';
      let suggestedActions = [];

      if (errInfo.noEventsOwned) {
        suggestedActions = [
          {
            label: 'Mở Tạo yêu cầu tổ chức sự kiện mới',
            actionType: 'OPEN_SCREEN',
            targetView: 'ai-create-request'
          }
        ];
      } else if (errInfo.accessDenied) {
        replyMsg = `🔒 **${errInfo.message}**`;
      }

      await writeCopilotAuditLog({
        sessionUser,
        eventId: candidateEventId || null,
        question,
        executedTools: candidateEventId
          ? [{ name: 'verifyEventAccess', args: { eventId: candidateEventId }, calledAt: new Date(startedAt).toISOString(), durationMs: Date.now() - startedAt, result: errInfo }]
          : [],
        usedGemini: false,
        fallbackReason: errInfo.code || 'EVENT_ACCESS_CHECK',
        stoppedByMaxToolLimit: false,
        noMatchingTool: false,
        startedAt
      });

      return {
        reply: replyMsg,
        sources: errInfo.accessDenied
          ? [{
              toolName: 'verifyEventAccess',
              toolLabel: 'Kiểm tra quyền sở hữu sự kiện',
              eventTitle: null,
              calculatedAt: new Date().toISOString(),
              calculatedAtVN: formatNowVN(),
              status: 'TU_CHOI_QUYEN'
            }]
          : [],
        cards: [],
        chart: null,
        actions: suggestedActions,
        meta: {
          usedGemini: false,
          fallbackUsed: false,
          fallbackReason: errInfo.code || null,
          noMatchingTool: false,
          toolCallCount: 0,
          stoppedByMaxToolLimit: false,
          durationMs: Date.now() - startedAt,
          calculatedAtVN: formatNowVN()
        }
      };
    }
    // Khóa chặt eventId đã xác thực của sự kiện đang chọn để truyền xuống mọi công cụ
    verifiedEventId = String(preAccess.event._id);
  }

  const executedTools = [];
  let usedGemini = false;
  let fallbackUsed = false;
  let fallbackReason = null;
  let noMatchingTool = false;
  let stoppedByMaxToolLimit = false;
  let finalReplyText = '';

  const runSingleToolSafe = async (toolName, args) => {
    const callStart = Date.now();
    const calledAt = new Date(callStart).toISOString();
    const result = await executeCopilotTool(toolName, args, sessionUser, verifiedEventId);
    const entry = {
      name: toolName,
      args: args || {},
      calledAt,
      durationMs: Date.now() - callStart,
      result
    };
    executedTools.push(entry);
    return result;
  };

  const apiKey = options.disableGemini ? null : process.env.GEMINI_API_KEY;
  const hasRealGeminiKey = Boolean(apiKey && apiKey !== 'dummy_key' && apiKey.trim() !== '');
  const hasCustomRunner = typeof options.customChatRunner === 'function';

  // ── NHÁNH A: VÒNG LẶP GỌI CÔNG CỤ GEMINI (TỐI ĐA 5 LẦN + TIMEOUT) ──
  if (hasRealGeminiKey || hasCustomRunner) {
    try {
      const chatHistory = rawHistory
        .slice(-6)
        .filter(m => m && m.content && String(m.content).trim() !== '')
        .map(m => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: String(m.content) }]
        }));

      while (chatHistory.length > 0 && chatHistory[0].role !== 'user') {
        chatHistory.shift();
      }

      const contextPrefix = verifiedEventId
        ? `[Sự kiện đối tác đang chọn: eventId="${verifiedEventId}"]\n`
        : '';

      let chatSession;
      if (hasCustomRunner) {
        chatSession = options.customChatRunner({
          systemInstruction: SYSTEM_INSTRUCTION_VI,
          tools: GEMINI_FUNCTION_DECLARATIONS,
          history: chatHistory
        });
      } else {
        const genAI = new GoogleGenerativeAI(apiKey);
        const modelName = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
        const model = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction: SYSTEM_INSTRUCTION_VI,
          tools: [{ functionDeclarations: GEMINI_FUNCTION_DECLARATIONS }]
        });
        chatSession = model.startChat({ history: chatHistory });
      }

      let nextPayload = contextPrefix + question;
      let loopGuard = 0;

      while (loopGuard < MAX_TOOL_CALLS_PER_TURN + 2) {
        loopGuard += 1;
        const elapsed = Date.now() - startedAt;
        const remainingBudget = totalTimeoutMs - elapsed;
        if (remainingBudget <= 300) {
          const timeoutErr = new Error('Quá tổng thời gian chờ xử lý hội thoại');
          timeoutErr.code = 'TIMEOUT';
          throw timeoutErr;
        }

        const sendResult = await withTimeout(
          chatSession.sendMessage(nextPayload),
          Math.min(stepTimeoutMs, remainingBudget),
          'Gemini Function Calling'
        );
        const response = sendResult.response;
        const fnCalls = typeof response.functionCalls === 'function' ? response.functionCalls() : null;

        if (!fnCalls || fnCalls.length === 0) {
          finalReplyText = (typeof response.text === 'function' ? response.text() : '') || '';
          usedGemini = true;
          if (executedTools.length === 0) {
            noMatchingTool = true;
          }
          break;
        }

        if (executedTools.length >= MAX_TOOL_CALLS_PER_TURN) {
          stoppedByMaxToolLimit = true;
          break;
        }

        const functionResponses = [];
        for (const call of fnCalls) {
          if (executedTools.length >= MAX_TOOL_CALLS_PER_TURN) {
            stoppedByMaxToolLimit = true;
            break;
          }
          const toolOut = await runSingleToolSafe(call.name, call.args || {});
          functionResponses.push({
            functionResponse: {
              name: call.name,
              response: toolOut
            }
          });
        }

        if (stoppedByMaxToolLimit) {
          break;
        }

        nextPayload = functionResponses;
      }

      if (stoppedByMaxToolLimit || (!finalReplyText.trim() && executedTools.length > 0)) {
        finalReplyText = buildDirectVietnameseAnswer(question, executedTools, { stoppedByMaxToolLimit });
      } else if (!finalReplyText.trim() && executedTools.length === 0) {
        noMatchingTool = true;
        finalReplyText = buildNoMatchingToolResponse();
      }
    } catch (err) {
      fallbackUsed = true;
      fallbackReason = err?.code === 'TIMEOUT' ? 'GEMINI_TIMEOUT' : `GEMINI_ERROR: ${err?.message || 'Unknown'}`;
      console.warn('[Trợ Lý Đối Tác Lumina] Chuyển sang hiển thị trực tiếp kết quả công cụ:', fallbackReason);
    }
  } else {
    fallbackUsed = true;
    fallbackReason = options.disableGemini ? 'GEMINI_DISABLED_EXPLICIT' : 'GEMINI_KEY_NOT_CONFIGURED';
  }

  // ── NHÁNH B: DỰ PHÒNG AN TOÀN KHI GEMINI TẮT / LỖI / QUÁ THỜI GIAN CHỜ ──
  if (fallbackUsed) {
    if (executedTools.length === 0) {
      const plannedCalls = planFallbackToolCalls(question, verifiedEventId);
      if (plannedCalls.length === 0) {
        // BƯỚC 2: Không có công cụ nào phù hợp -> KHÔNG gọi công cụ lạ, trả thông báo rõ ràng
        noMatchingTool = true;
        finalReplyText = buildNoMatchingToolResponse();
      } else {
        for (const p of plannedCalls) {
          if (executedTools.length >= MAX_TOOL_CALLS_PER_TURN) {
            stoppedByMaxToolLimit = true;
            break;
          }
          await runSingleToolSafe(p.name, p.args);
        }
        finalReplyText = buildDirectVietnameseAnswer(question, executedTools, { stoppedByMaxToolLimit });
      }
    } else {
      finalReplyText = buildDirectVietnameseAnswer(question, executedTools, { stoppedByMaxToolLimit });
    }
  }

  // BƯỚC 3: Đảm bảo câu hỏi về tuyến đường / giao thông luôn kèm đúng câu cảnh báo không có dữ liệu giao thông thời gian thực
  if (
    executedTools.some(t => t.name === 'getEventInfo' && t.result?.enough) &&
    isTrafficOrRouteQuestion(question) &&
    !finalReplyText.includes('chưa có dữ liệu giao thông theo thời gian thực')
  ) {
    finalReplyText = `${finalReplyText.trim()}\n\n⚠️ ${TRAFFIC_DISCLAIMER_VI}`;
  }

  // Rào chắn hậu kiểm cho trường hợp công cụ phù hợp đã chạy nhưng thiếu dữ liệu đầu vào (enough=false)
  const allInsufficient = executedTools.length > 0 && executedTools.every(t => t.result?.enough === false);
  if (allInsufficient && !finalReplyText.includes('Chưa đủ dữ liệu')) {
    finalReplyText = `Chưa đủ dữ liệu.\n\n${finalReplyText}`;
  }

  const artifacts = buildStructuredUiArtifacts(executedTools);

  await writeCopilotAuditLog({
    sessionUser,
    eventId: verifiedEventId || executedTools[0]?.result?.eventId,
    question,
    executedTools,
    usedGemini,
    fallbackReason,
    stoppedByMaxToolLimit,
    noMatchingTool,
    startedAt
  });

  return {
    reply: finalReplyText,
    sources: artifacts.sources,
    cards: artifacts.cards,
    chart: artifacts.chart,
    actions: artifacts.actions,
    meta: {
      usedGemini,
      fallbackUsed,
      fallbackReason,
      noMatchingTool,
      toolCallCount: executedTools.length,
      stoppedByMaxToolLimit,
      durationMs: Date.now() - startedAt,
      calculatedAtVN: formatNowVN()
    }
  };
}

module.exports = {
  MAX_TOOL_CALLS_PER_TURN,
  TRAFFIC_DISCLAIMER_VI,
  SYSTEM_INSTRUCTION_VI,
  askPartnerCopilot,
  classifyUnsupportedQuestion,
  isTrafficOrRouteQuestion,
  planFallbackToolCalls,
  buildStructuredUiArtifacts,
  buildDirectVietnameseAnswer
};
