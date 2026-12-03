/**
 * b2bCopilot.service.js
 * Bộ điều phối vòng lặp hội thoại gọi công cụ (Function Calling) với Gemini cho Lumina B2B Copilot.
 *
 * BƯỚC 3: Tối đa 5 lần gọi công cụ mỗi câu hỏi + giới hạn thời gian chờ (timeout) + System Prompt nghiêm ngặt.
 * BƯỚC 4: Chuẩn hóa dữ liệu hiển thị (dòng nguồn + thời điểm tính, thẻ số liệu, biểu đồ nhỏ, nút hành động chỉ mở màn hình / tạo bản nháp)
 *         và dự phòng hiển thị trực tiếp số liệu công cụ khi Gemini tắt / lỗi / quá thời gian.
 * BƯỚC 5: Ghi nhật ký kiểm toán (AuditLog) cho từng lượt hỏi đáp: ai hỏi, câu hỏi, công cụ đã gọi, thời gian.
 */

const mongoose = require('mongoose');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const AuditLog = require('../models/AuditLog');
const {
  TOOL_LABELS_VI,
  GEMINI_FUNCTION_DECLARATIONS,
  executeCopilotTool
} = require('./b2bCopilotTools.service');

const MAX_TOOL_CALLS_PER_TURN = 5;
const DEFAULT_STEP_TIMEOUT_MS = 10000;
const DEFAULT_TOTAL_TIMEOUT_MS = 22000;

const SYSTEM_INSTRUCTION_VI = `Bạn là Trợ lý Cố vấn Đối tác Lumina B2B Copilot của hệ thống quản lý sự kiện Lumina EMS.

NGUYÊN TẮC BẮT BUỘC (KHÔNG ĐƯỢC VI PHẠM):
1. Toàn bộ câu trả lời phải viết bằng TIẾNG VIỆT thuần túy, rõ ràng, lịch sự, chuyên nghiệp. Không chèn tên hàm tiếng Anh hay thuật ngữ kỹ thuật lập trình vào câu trả lời.
2. MÃ TÍNH SỐ, BẠN CHỈ GIẢI THÍCH: Chỉ được sử dụng đúng các con số có trong kết quả JSON của công cụ vừa gọi. Tuyệt đối không tự ước lượng, không làm tròn sai lệch và không bịa thêm bất kỳ con số nào.
3. Nêu rõ nguồn dữ liệu (tên nghiệp vụ tiếng Việt của công cụ) và thời điểm tính toán có trong kết quả công cụ.
4. Nếu kết quả công cụ có trường "enough": false, bạn BẮT BUỘC phải nói rõ cụm từ "Chưa đủ dữ liệu" và nêu ngắn gọn lý do thiếu dữ liệu từ công cụ, tuyệt đối không suy đoán thay.
5. Nếu kết quả công cụ có trường "accessDenied": true, hãy thông báo từ chối lịch sự đúng theo lý do phân quyền, không tiết lộ bất kỳ thông tin nào khác.
6. Nếu câu hỏi yêu cầu tư vấn chuyên sâu ngoài phạm vi hệ thống (tư vấn thuế, kế toán thuế, tranh chấp pháp lý, luật sư), hãy từ chối ngắn gọn trong 1–2 câu và đề nghị đối tác liên hệ trực tiếp Nhân viên tổ chức phụ trách dự án.
7. Công cụ của bạn chỉ đọc và mô phỏng; TUYỆT ĐỐI không khẳng định hệ thống đã tự động giảm giá vé, sửa hợp đồng, chuyển tiền hay gửi thông báo khi chưa có thao tác xác nhận của người dùng.`;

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

/**
 * Phát hiện câu hỏi tư vấn thuế / pháp lý nằm ngoài phạm vi công cụ vận hành sự kiện
 */
function detectOutOfScopeTaxOrLegal(question = '') {
  const q = String(question || '').toLowerCase().trim();
  const outOfScopePatterns = [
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
  return outOfScopePatterns.some((re) => re.test(q));
}

/**
 * Trích xuất mã ObjectId 24 ký tự nếu người dùng nhắc trực tiếp đến một sự kiện / đối tác cụ thể trong câu hỏi
 */
function extractMentionedObjectId(question = '') {
  const match = String(question || '').match(/\b([a-f0-9]{24})\b/i);
  return match ? match[1] : null;
}

/**
 * Trích xuất tham số kịch bản từ câu hỏi tiếng Việt (dùng cho bộ lập kế hoạch dự phòng khi tắt Gemini)
 */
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
 * Bộ chọn công cụ tất định khi Gemini không bật hoặc gặp sự cố (đảm bảo luôn tính số thật từ mã, tối đa 5 công cụ)
 */
function planFallbackToolCalls(question = '', activeEventId = null) {
  const q = String(question || '').toLowerCase();
  const mentionedId = extractMentionedObjectId(question);
  const targetEventId = mentionedId || activeEventId || undefined;
  const planned = [];

  const pushUnique = (name, args = {}) => {
    if (planned.length >= MAX_TOOL_CALLS_PER_TURN) return;
    if (!planned.some(p => p.name === name && JSON.stringify(p.args) === JSON.stringify(args))) {
      planned.push({ name, args });
    }
  };

  // Câu hỏi phức hợp: "kịp hòa vốn không, nếu không thì làm gì?" -> gọi chuỗi nhiều công cụ liên tiếp
  const isComplexBreakEvenAdvisory =
    (q.includes('kịp hòa vốn') || (q.includes('hòa vốn') && (q.includes('làm gì') || q.includes('kịp') || q.includes('giải pháp') || q.includes('phương án'))));

  if (isComplexBreakEvenAdvisory) {
    pushUnique('getBreakEven', { eventId: targetEventId });
    pushUnique('getSalesProgress', { eventId: targetEventId });
    pushUnique('forecastSales', { eventId: targetEventId });
    pushUnique('getRiskScore', { eventId: targetEventId });
    pushUnique('simulateScenario', { eventId: targetEventId, discountPct: 10, salesRateChangePct: 15, extraAttendees: 0 });
    return planned;
  }

  if (q.includes('giảm giá') || q.includes('tăng giá') || q.includes('mô phỏng') || q.includes('kịch bản') || q.includes('nếu thêm') || q.includes('giả sử')) {
    const scParams = extractScenarioParamsFromQuestion(question);
    pushUnique('simulateScenario', { eventId: targetEventId, ...scParams });
  }

  if (q.includes('hòa vốn')) {
    pushUnique('getBreakEven', { eventId: targetEventId });
  }

  if (q.includes('khu vực') || q.includes('hạng vé') || q.includes('khán đài') || q.includes('zone') || q.includes('từng hạng')) {
    pushUnique('getSalesBySection', { eventId: targetEventId });
  }

  if (q.includes('dự báo') || q.includes('xu hướng') || q.includes('trung bình trượt') || q.includes('sắp tới bán')) {
    pushUnique('forecastSales', { eventId: targetEventId });
  }

  if (q.includes('đối soát') || q.includes('quyết toán') || q.includes('thực nhận') || q.includes('hoa hồng') || q.includes('mô hình a') || q.includes('mô hình b')) {
    pushUnique('getSettlementPreview', { eventId: targetEventId });
  }

  if (q.includes('so sánh phương án') || q.includes('các phương án') || q.includes('phiên bản kế hoạch') || q.includes('so sánh gói')) {
    pushUnique('comparePlans', { eventId: targetEventId });
  }

  if (q.includes('sự kiện trước') || q.includes('lịch sử sự kiện') || q.includes('các kỳ trước') || q.includes('quá khứ')) {
    const askOtherPartner = q.includes('đối tác khác') && mentionedId ? mentionedId : undefined;
    pushUnique('compareWithPastEvents', askOtherPartner ? { partnerId: askOtherPartner } : {});
  }

  if (q.includes('trạng thái') || q.includes('quy trình') || q.includes('việc cần làm') || q.includes('bước tiếp') || q.includes('ai phụ trách') || q.includes('chịu trách nhiệm')) {
    pushUnique('getWorkflowStatus', { eventId: targetEventId });
  }

  if (q.includes('lịch thanh toán') || q.includes('đặt cọc') || q.includes('hợp đồng') || q.includes('đợt thanh toán') || q.includes('còn nợ')) {
    pushUnique('getPaymentSchedule', { eventId: targetEventId });
  }

  if (q.includes('rủi ro') || q.includes('nguy cơ') || q.includes('cảnh báo')) {
    pushUnique('getRiskScore', { eventId: targetEventId });
  }

  if (q.includes('độ lệch') || q.includes('vượt dự toán') || q.includes('chênh lệch chi phí') || q.includes('dự toán') || q.includes('ngân sách thực tế')) {
    pushUnique('getCostVariance', { eventId: targetEventId });
  }

  if (q.includes('tiến độ bán') || q.includes('bán được bao nhiêu') || q.includes('doanh thu vé') || q.includes('lấp đầy')) {
    pushUnique('getSalesProgress', { eventId: targetEventId });
  }

  // Mặc định cho câu hỏi tổng quát về sự kiện hiện tại
  if (planned.length === 0) {
    pushUnique('getWorkflowStatus', { eventId: targetEventId });
    pushUnique('getSalesProgress', { eventId: targetEventId });
  }

  return planned.slice(0, MAX_TOOL_CALLS_PER_TURN);
}

/**
 * Xây dựng Thẻ số liệu (cards), Biểu đồ nhỏ (chart), Dòng nguồn (sources) và Nút hành động an toàn (actions)
 * hoàn toàn từ kết quả công cụ đã chạy (100% số từ mã, thuần tiếng Việt).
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
      status: res.accessDenied ? 'TU_CHOI_QUYEN' : (res.enough === false ? 'CHUA_DU_DU_LIEU' : 'THANH_CONG')
    });

    if (!res.ok || res.accessDenied || res.enough === false) continue;

    switch (item.name) {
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
 * Bộ sinh câu trả lời tiếng Việt trực tiếp từ kết quả công cụ (dùng khi tắt Gemini, Gemini lỗi/quá hạn chờ, hoặc dừng ở giới hạn 5 lần gọi)
 */
function buildDirectVietnameseAnswer(question, executedTools = [], { stoppedByMaxToolLimit = false } = {}) {
  if (!executedTools || executedTools.length === 0) {
    return 'Chưa đủ dữ liệu để trả lời câu hỏi này. Anh/chị vui lòng chọn sự kiện cần tra cứu hoặc liên hệ Nhân viên tổ chức phụ trách.';
  }

  // Nếu có bất kỳ công cụ nào bị từ chối quyền truy cập -> trả ngay thông báo từ chối
  const denied = executedTools.find(t => t.result?.accessDenied);
  if (denied) {
    return `🔒 **${denied.result.message}**`;
  }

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

  // Nếu câu hỏi dạng tư vấn phức hợp (vừa có getBreakEven vừa có forecastSales / simulateScenario), tổng hợp khuyến nghị hành động dựa trên kết quả đã tính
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
          `💡 **Đề xuất hành động tiếp theo:** Do sự kiện còn cần **${be.ticketsNeeded.toLocaleString('vi-VN')} vé** để hòa vốn (và dữ liệu theo ngày hiện chưa đủ tối thiểu để dự báo trung bình trượt), anh/chị có thể sử dụng nút bên dưới để tạo bản nháp chương trình kích cầu vé hoặc mở bảng Doanh thu & Đối soát để rà soát theo từng hạng vé.`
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
 * BƯỚC 5: Ghi nhật ký kiểm toán cho mỗi lượt hỏi đáp của đối tác
 */
async function writeCopilotAuditLog({ sessionUser, eventId, question, executedTools, usedGemini, fallbackReason, stoppedByMaxToolLimit, outOfScopeRefused, startedAt }) {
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
        stoppedByMaxToolLimit: Boolean(stoppedByMaxToolLimit),
        outOfScopeRefused: Boolean(outOfScopeRefused),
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
 * Hàm chính xử lý mỗi lượt hội thoại của Lumina B2B Copilot (BƯỚC 3 + BƯỚC 4 + BƯỚC 5)
 * @param {Object} params { question, eventId, history: [{ role, content }] }
 * @param {Object} sessionUser Người dùng từ phiên đăng nhập máy chủ (context.user)
 * @param {Object} options Tùy chọn kiểm thử/cấu hình { disableGemini, stepTimeoutMs, totalTimeoutMs, customChatRunner }
 */
async function askPartnerCopilot(params = {}, sessionUser = null, options = {}) {
  const startedAt = Date.now();
  const question = String(params.question || '').trim();
  const activeEventId = params.eventId ? String(params.eventId).trim() : null;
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
        toolCallCount: 0,
        stoppedByMaxToolLimit: false,
        durationMs: 0,
        calculatedAtVN: formatNowVN()
      }
    };
  }

  // Kiểm tra câu hỏi ngoài phạm vi (thuế, pháp lý chuyên sâu) -> Từ chối ngắn gọn & đề nghị liên hệ Nhân viên tổ chức
  if (detectOutOfScopeTaxOrLegal(question)) {
    const refusalText =
      'Nội dung tư vấn chuyên sâu về thuế và pháp lý nằm ngoài phạm vi hỗ trợ của Trợ lý Lumina B2B Copilot. ' +
      'Anh/chị vui lòng liên hệ trực tiếp **Nhân viên tổ chức phụ trách sự kiện** để được bộ phận chuyên môn hướng dẫn chính xác.';

    await writeCopilotAuditLog({
      sessionUser,
      eventId: activeEventId,
      question,
      executedTools: [],
      usedGemini: false,
      fallbackReason: 'OUT_OF_SCOPE_TAX_LEGAL',
      stoppedByMaxToolLimit: false,
      outOfScopeRefused: true,
      startedAt
    });

    return {
      reply: refusalText,
      sources: [],
      cards: [],
      chart: null,
      actions: [
        {
          label: 'Mở màn hình Gửi yêu cầu cho Nhân viên tổ chức',
          actionType: 'OPEN_SCREEN',
          targetView: 'change-requests'
        }
      ],
      meta: {
        usedGemini: false,
        fallbackUsed: false,
        fallbackReason: 'OUT_OF_SCOPE_TAX_LEGAL',
        toolCallCount: 0,
        stoppedByMaxToolLimit: false,
        durationMs: Date.now() - startedAt,
        calculatedAtVN: formatNowVN()
      }
    };
  }

  const executedTools = [];
  let usedGemini = false;
  let fallbackUsed = false;
  let fallbackReason = null;
  let stoppedByMaxToolLimit = false;
  let finalReplyText = '';

  const runSingleToolSafe = async (toolName, args) => {
    const callStart = Date.now();
    const calledAt = new Date(callStart).toISOString();
    const result = await executeCopilotTool(toolName, args, sessionUser, activeEventId);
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

  // ── NHÁNH A: VÒNG LẶP GỌI CÔNG CỤ GEMINI (TỐI ĐA 5 LẦN GỌI CÔNG CỤ + TIMEOUT) ──
  if (hasRealGeminiKey || hasCustomRunner) {
    try {
      const chatHistory = rawHistory
        .slice(-6)
        .filter(m => m && m.content && String(m.content).trim() !== '')
        .map(m => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: String(m.content) }]
        }));

      // Gemini yêu cầu lượt đầu tiên trong history phải có role === 'user'
      while (chatHistory.length > 0 && chatHistory[0].role !== 'user') {
        chatHistory.shift();
      }

      const contextPrefix = activeEventId
        ? `[Sự kiện đang chọn của đối tác: eventId="${activeEventId}"]\n`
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
          break;
        }

        // Kiểm tra giới hạn cứng 5 lần gọi công cụ mỗi câu hỏi (BƯỚC 3 & Ca kiểm thử 8)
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

      // Nếu dừng do chạm trần 5 lần gọi công cụ hoặc Gemini trả chuỗi rỗng -> tổng hợp trực tiếp từ kết quả công cụ đã có
      if (stoppedByMaxToolLimit || !finalReplyText.trim()) {
        finalReplyText = buildDirectVietnameseAnswer(question, executedTools, { stoppedByMaxToolLimit });
      }
    } catch (err) {
      fallbackUsed = true;
      fallbackReason = err?.code === 'TIMEOUT' ? 'GEMINI_TIMEOUT' : `GEMINI_ERROR: ${err?.message || 'Unknown'}`;
      console.warn('[Lumina B2B Copilot] Chuyển sang hiển thị trực tiếp kết quả công cụ:', fallbackReason);
    }
  } else {
    fallbackUsed = true;
    fallbackReason = options.disableGemini ? 'GEMINI_DISABLED_EXPLICIT' : 'GEMINI_KEY_NOT_CONFIGURED';
  }

  // ── NHÁNH B: DỰ PHÒNG AN TOÀN KHI GEMINI TẮT / LỖI / QUÁ THỜI GIAN CHỜ ──
  if (fallbackUsed || !finalReplyText.trim()) {
    if (executedTools.length === 0) {
      const plannedCalls = planFallbackToolCalls(question, activeEventId);
      for (const p of plannedCalls) {
        if (executedTools.length >= MAX_TOOL_CALLS_PER_TURN) {
          stoppedByMaxToolLimit = true;
          break;
        }
        await runSingleToolSafe(p.name, p.args);
      }
    }
    finalReplyText = buildDirectVietnameseAnswer(question, executedTools, { stoppedByMaxToolLimit });
  }

  // Rào chắn hậu kiểm: Nếu mọi công cụ gọi đều trả enough=false mà câu trả lời của AI thiếu cụm "Chưa đủ dữ liệu", bổ sung rõ ràng
  const allInsufficient = executedTools.length > 0 && executedTools.every(t => t.result?.enough === false);
  if (allInsufficient && !finalReplyText.includes('Chưa đủ dữ liệu')) {
    finalReplyText = `Chưa đủ dữ liệu.\n\n${finalReplyText}`;
  }

  const artifacts = buildStructuredUiArtifacts(executedTools);

  await writeCopilotAuditLog({
    sessionUser,
    eventId: activeEventId || executedTools[0]?.result?.eventId,
    question,
    executedTools,
    usedGemini,
    fallbackReason,
    stoppedByMaxToolLimit,
    outOfScopeRefused: false,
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
      toolCallCount: executedTools.length,
      stoppedByMaxToolLimit,
      durationMs: Date.now() - startedAt,
      calculatedAtVN: formatNowVN()
    }
  };
}

module.exports = {
  MAX_TOOL_CALLS_PER_TURN,
  SYSTEM_INSTRUCTION_VI,
  askPartnerCopilot,
  detectOutOfScopeTaxOrLegal,
  planFallbackToolCalls,
  buildStructuredUiArtifacts,
  buildDirectVietnameseAnswer
};
