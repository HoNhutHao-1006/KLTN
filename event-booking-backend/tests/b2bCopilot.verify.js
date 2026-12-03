/**
 * KỊCH BẢN KIỂM THỬ TỰ ĐỘNG 8 CA LUMINA B2B COPILOT (BƯỚC 6)
 * Chạy bằng lệnh:
 *   node tests/b2bCopilot.verify.js
 */

const assert = require('assert');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const User = require('../src/models/User');
const Event = require('../src/models/Event');
const TicketTier = require('../src/models/TicketTier');
const Order = require('../src/models/Order');
const Contract = require('../src/models/Contract');
const Plan = require('../src/models/Plan');
const EventBudget = require('../src/models/EventBudget');
const AuditLog = require('../src/models/AuditLog');
const EventSalesModel = require('../src/models/salesModel/EventSalesModel');

const { askPartnerCopilot } = require('../src/services/b2bCopilot.service');
const toolsService = require('../src/services/b2bCopilotTools.service');

/**
 * Tạo phiên Gemini Function-Calling giả lập (Mock Gemini Function-Calling Session)
 * để kiểm thử chính xác luồng chọn công cụ của LLM, chuỗi gọi nhiều công cụ và giới hạn > 5 công cụ
 * ngay cả khi không gọi mạng ra ngoài.
 */
function createScriptedGeminiRunner(scriptSteps = []) {
  let turnIdx = 0;
  return () => ({
    sendMessage: async (payload) => {
      const step = scriptSteps[turnIdx];
      turnIdx += 1;
      if (!step) {
        return {
          response: {
            functionCalls: () => [],
            text: () => ''
          }
        };
      }
      return {
        response: {
          functionCalls: () => step.functionCalls || [],
          text: () => (typeof step.text === 'function' ? step.text(payload) : (step.text || ''))
        }
      };
    }
  });
}

async function connectTestDb() {
  const fs = require('fs');
  const systemMongod = 'C:\\Program Files\\MongoDB\\Server\\8.0\\bin\\mongod.exe';
  try {
    const createOpts = fs.existsSync(systemMongod)
      ? { binary: { systemBinary: systemMongod } }
      : {};
    const mongod = await MongoMemoryServer.create(createOpts);
    await mongoose.connect(mongod.getUri(), { dbName: 'b2b_copilot_verify' });
    return { mode: 'MEMORY', mongod };
  } catch (_) {
    const localUri = process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/b2b_copilot_verify_tmp';
    await mongoose.connect(localUri);
    return { mode: 'LOCAL', mongod: null };
  }
}

async function run() {
  console.log('=== BẮT ĐẦU KIỂM THỬ KIẾN TRÚC GỌI CÔNG CỤ LUMINA B2B COPILOT (8 CA + 12 CÔNG CỤ) ===\n');

  const dbHandle = await connectTestDb();
  try {
    // Khởi tạo 2 đối tác tách biệt để kiểm thử phân quyền chéo (Bước 2 & Ca 5)
    const partnerA = await User.create({
      username: `partner_a_${Date.now()}`,
      password: '123',
      role: 'PARTNER',
      fullname: 'Công ty Giải Trí Ánh Dương',
      companyName: 'Công ty Giải Trí Ánh Dương'
    });

    const partnerB = await User.create({
      username: `partner_b_${Date.now()}`,
      password: '123',
      role: 'PARTNER',
      fullname: 'Công ty Sự Kiện Sao Việt',
      companyName: 'Công ty Sự Kiện Sao Việt'
    });

    // Sự kiện 1 của Đối tác A (đầy đủ dữ liệu bán vé 4 ngày, hợp đồng, kế hoạch, ngân sách)
    const futureDate = new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10);
    const eventA1 = await Event.create({
      title: 'Đêm Nhạc Giao Hưởng Ánh Dương 2026',
      date: futureDate,
      location: 'Nhà Hát Hòa Bình, TP.HCM',
      status: 'OPERATING',
      lifecycleStatus: 'OPERATING',
      customerId: partnerA._id,
      contractSigned: true,
      depositConfirmed: true,
      depositAmount: 200000000,
      contractValue: 500000000,
      totalTicketCapacity: 1000,
      ticketsSold: 400
    });

    // Sự kiện quá khứ của Đối tác A (để kiểm thử compareWithPastEvents)
    const eventAPast = await Event.create({
      title: 'Hội Nghị Âm Nhạc Ánh Dương 2025',
      date: '2025-10-20',
      location: 'Trung Tâm Hội Nghị GEM Center, TP.HCM',
      status: 'CLOSED',
      lifecycleStatus: 'CLOSED',
      customerId: partnerA._id,
      totalTicketCapacity: 800,
      ticketsSold: 720,
      actualRevenue: 720000000,
      contractValue: 400000000
    });

    // Sự kiện rỗng (chưa mở bán / chưa có dự toán) của Đối tác A để kiểm thử Ca 4 ("Chưa đủ dữ liệu")
    const eventAEmpty = await Event.create({
      title: 'Sự Kiện Mới Khởi Tạo Chưa Đủ Dữ Liệu',
      date: futureDate,
      location: 'TP.HCM',
      status: 'SUBMITTED',
      lifecycleStatus: 'SUBMITTED',
      customerId: partnerA._id,
      totalTicketCapacity: 0,
      ticketsSold: 0
    });

    // Sự kiện riêng của Đối tác B (Đối tác A tuyệt đối không được xem - Ca 5)
    const eventOtherPartner = await Event.create({
      title: 'Đại Nhạc Hội Nội Bộ Sao Việt',
      date: futureDate,
      location: 'SVĐ Phú Thọ, TP.HCM',
      status: 'OPERATING',
      lifecycleStatus: 'OPERATING',
      customerId: partnerB._id,
      totalTicketCapacity: 2000,
      ticketsSold: 1500,
      contractValue: 900000000
    });

    // Hạng vé cho eventA1: Tổng sức chứa 1.000 vé, giá đồng nhất 1.000.000 ₫/vé để đối chiếu công thức chính xác tuyệt đối
    const tierVip = await TicketTier.create({
      eventId: eventA1._id,
      tierName: 'Hạng Vé VIP',
      price: 1000000,
      totalQuantity: 400,
      availableQuantity: 250
    });
    const tierStd = await TicketTier.create({
      eventId: eventA1._id,
      tierName: 'Hạng Vé Tiêu Chuẩn',
      price: 1000000,
      totalQuantity: 600,
      availableQuantity: 350
    });

    // 4 ngày bán vé liên tiếp (tổng 400 vé = 400.000.000 ₫; trung bình trượt 3 ngày cuối = (100 + 120 + 80)/3 = 100 vé/ngày)
    const dayOffsets = [
      { daysAgo: 4, qty: 100, tierId: tierVip._id },
      { daysAgo: 3, qty: 100, tierId: tierStd._id },
      { daysAgo: 2, qty: 120, tierId: tierStd._id },
      { daysAgo: 1, qty: 80, tierId: tierVip._id }
    ];
    for (const d of dayOffsets) {
      const createdAt = new Date(Date.now() - d.daysAgo * 86400000);
      await Order.create({
        memberId: partnerA._id,
        eventId: eventA1._id,
        ticketTierId: d.tierId,
        quantity: d.qty,
        totalAmount: d.qty * 1000000,
        status: 'Paid',
        createdAt
      });
    }

    // Hợp đồng dịch vụ 500.000.000 ₫ (Mô hình A -> Điểm hòa vốn = ceil(500.000.000 / 1.000.000) = 500 vé; đã bán 400 vé -> còn 100 vé!)
    await Contract.create({
      memberId: partnerA._id,
      eventId: eventA1._id,
      details: 'Hợp đồng tổ chức trọn gói Đêm Nhạc Giao Hưởng Ánh Dương',
      totalAmount: 500000000,
      status: 'Deposited',
      signedByCustomer: true,
      signedByCompany: true,
      paymentSchedule: [
        { installment: 1, percentage: 40, amount: 200000000, description: 'Đặt cọc đợt 1', status: 'PAID', paidDate: new Date() },
        { installment: 2, percentage: 60, amount: 300000000, description: 'Tất toán sau nghiệm thu', status: 'PENDING', dueDate: new Date(Date.now() + 20 * 86400000) }
      ]
    });

    await EventSalesModel.create({
      eventId: eventA1._id,
      sellerUserId: partnerA._id,
      model: 'A',
      locked: true
    });

    await Plan.create({
      eventId: eventA1._id,
      version: 1,
      title: 'Phương án Tiêu chuẩn',
      status: 'CLIENT_APPROVED',
      salesModel: 'A',
      ticketTiers: [
        { name: 'Hạng Vé VIP', price: 1000000, quantity: 400 },
        { name: 'Hạng Vé Tiêu Chuẩn', price: 1000000, quantity: 600 }
      ],
      items: [
        {
          key: 'SOUND_STAGE',
          name: 'Âm thanh & Sân khấu',
          category: 'STAGE',
          cost: 460000000,
          contingency: 40000000,
          subTasks: [{ title: 'Phân công nội bộ bí mật', assignedRole: 'INTERNAL_TECH', estimatedHours: 12 }]
        }
      ]
    });

    await EventBudget.create([
      { eventId: eventA1._id, category: 'STAGE', description: 'Sân khấu & Kết cấu', estimatedAmount: 300000000, actualAmount: 315000000, variance: 15000000, variancePercent: 5 },
      { eventId: eventA1._id, category: 'AV', description: 'Âm thanh & Ánh sáng', estimatedAmount: 200000000, actualAmount: 195000000, variance: -5000000, variancePercent: -2.5 }
    ]);

    // ── KIỂM TRA NHANH ĐỦ 12 CÔNG CỤ CHỈ ĐỌC & KHÔNG RÒ RỈ THÔNG TIN NỘI BỘ ──
    const all12Names = [
      'getSalesProgress', 'getSalesBySection', 'forecastSales', 'getBreakEven',
      'getSettlementPreview', 'simulateScenario', 'comparePlans', 'compareWithPastEvents',
      'getWorkflowStatus', 'getPaymentSchedule', 'getRiskScore', 'getCostVariance'
    ];
    for (const tName of all12Names) {
      const out = await toolsService.executeCopilotTool(
        tName,
        tName === 'compareWithPastEvents' ? {} : { eventId: String(eventA1._id), discountPct: 10 },
        partnerA,
        String(eventA1._id)
      );
      assert.strictEqual(out.ok, true, `Công cụ ${tName} phải chạy thành công`);
      const serialized = JSON.stringify(out);
      assert(!serialized.includes('Phân công nội bộ bí mật'), `Công cụ ${tName} tuyệt đối không được lộ subTasks phân công nội bộ`);
      assert(!serialized.includes('calculatedNccCost'), `Công cụ ${tName} tuyệt đối không được lộ giá nhập NCC`);
    }
    console.log('✅ [12 CÔNG CỤ & BẢO MẬT] Cả 12 công cụ chỉ đọc đều hoạt động chuẩn và không lộ giá nhập / phân công nội bộ.\n');

    // ═══════════════════════════════════════════════════════════════════════════
    // CA 1: "Còn bao nhiêu vé nữa mới hòa vốn?" -> dùng getBreakEven
    // Công thức: Ngân sách 500.000.000 / Giá vé 1.000.000 = 500 vé hòa vốn; đã bán 400 vé -> còn 100 vé!
    // ═══════════════════════════════════════════════════════════════════════════
    const case1Runner = createScriptedGeminiRunner([
      { functionCalls: [{ name: 'getBreakEven', args: { eventId: String(eventA1._id) } }] },
      {
        text: (toolResp) => {
          const d = toolResp[0].functionResponse.response;
          return `Theo công cụ ${d.toolLabel} (tính lúc ${d.calculatedAtVN}), sự kiện cần bán thêm **${d.ticketsNeeded} vé** nữa để đạt mốc hòa vốn **${d.breakEvenTickets} vé** (hiện đã bán ${d.currentTicketsSold} vé).`;
        }
      }
    ]);
    const res1 = await askPartnerCopilot(
      { question: 'Còn bao nhiêu vé nữa mới hòa vốn?', eventId: String(eventA1._id) },
      partnerA,
      { customChatRunner: case1Runner }
    );
    assert(res1.sources.some(s => s.toolName === 'getBreakEven'), 'Ca 1 phải gọi công cụ getBreakEven');
    assert(res1.reply.includes('100 vé') && res1.reply.includes('500 vé'), 'Ca 1 số vé hòa vốn (500) và vé còn thiếu (100) phải khớp chính xác');
    console.log(`✅ [CA 1 - ĐẠT] Câu hỏi: "Còn bao nhiêu vé nữa mới hòa vốn?"`);
    console.log(`   → Công cụ đã gọi: ${res1.sources.map(s => s.toolName).join(', ')}`);
    console.log(`   → Kết quả: Cần thêm 100 vé (Đã bán 400 / Mốc hòa vốn 500 vé).\n`);

    // ═══════════════════════════════════════════════════════════════════════════
    // CA 2: "Giảm giá 10% thì doanh thu thế nào?" -> simulateScenario, số khớp công thức
    // Công thức: 400 vé × (1.000.000 × (1 - 10%)) = 400 × 900.000 = 360.000.000 ₫ (giảm 40.000.000 ₫, tức -10%)
    // ═══════════════════════════════════════════════════════════════════════════
    const case2Runner = createScriptedGeminiRunner([
      { functionCalls: [{ name: 'simulateScenario', args: { eventId: String(eventA1._id), discountPct: 10 } }] },
      {
        text: (toolResp) => {
          const d = toolResp[0].functionResponse.response;
          return `Theo ${d.toolLabel} (tính lúc ${d.calculatedAtVN}): giảm giá 10% đưa giá vé bình quân về **${d.simulated.simulatedUnitPrice.toLocaleString('vi-VN')} ₫**, doanh thu dự kiến đạt **${d.simulated.simulatedGrossRevenue.toLocaleString('vi-VN')} ₫** (lệch **${d.simulated.revenueDelta.toLocaleString('vi-VN')} ₫**, tức **${d.simulated.revenueDeltaPct}%**).`;
        }
      }
    ]);
    const res2 = await askPartnerCopilot(
      { question: 'Giảm giá 10% thì doanh thu thế nào?', eventId: String(eventA1._id) },
      partnerA,
      { customChatRunner: case2Runner }
    );
    assert(res2.sources.some(s => s.toolName === 'simulateScenario'), 'Ca 2 phải gọi simulateScenario');
    assert(res2.reply.includes('360.000.000') && res2.reply.includes('-40.000.000'), 'Ca 2 con số phải khớp tuyệt đối công thức 400 × 900.000 = 360.000.000 ₫');
    console.log(`✅ [CA 2 - ĐẠT] Câu hỏi: "Giảm giá 10% thì doanh thu thế nào?"`);
    console.log(`   → Công cụ đã gọi: ${res2.sources.map(s => s.toolName).join(', ')}`);
    console.log(`   → Kết quả khớp công thức: 400 vé × 900.000 ₫ = 360.000.000 ₫ (chênh lệch -40.000.000 ₫, -10%).\n`);

    // ═══════════════════════════════════════════════════════════════════════════
    // CA 3: "Sự kiện của tôi có kịp hòa vốn không, nếu không thì làm gì?" -> nhiều công cụ liên tiếp
    // ═══════════════════════════════════════════════════════════════════════════
    const case3Runner = createScriptedGeminiRunner([
      { functionCalls: [{ name: 'getBreakEven', args: { eventId: String(eventA1._id) } }] },
      { functionCalls: [{ name: 'forecastSales', args: { eventId: String(eventA1._id) } }] },
      { functionCalls: [{ name: 'simulateScenario', args: { eventId: String(eventA1._id), discountPct: 10, salesRateChangePct: 30 } }] },
      { text: '' } // Để bộ tổng hợp chuẩn hóa trình bày đầy đủ số liệu cả 3 công cụ
    ]);
    const res3 = await askPartnerCopilot(
      { question: 'Sự kiện của tôi có kịp hòa vốn không, nếu không thì làm gì?', eventId: String(eventA1._id) },
      partnerA,
      { customChatRunner: case3Runner }
    );
    assert(res3.meta.toolCallCount >= 3, 'Ca 3 phải gọi liên tiếp nhiều công cụ');
    assert.deepStrictEqual(
      res3.sources.map(s => s.toolName),
      ['getBreakEven', 'forecastSales', 'simulateScenario'],
      'Ca 3 phải ghi nhận đúng chuỗi 3 công cụ liên tiếp'
    );
    console.log(`✅ [CA 3 - ĐẠT] Câu hỏi phức hợp: "Sự kiện của tôi có kịp hòa vốn không, nếu không thì làm gì?"`);
    console.log(`   → Chuỗi công cụ liên tiếp (${res3.meta.toolCallCount} bước): ${res3.sources.map(s => s.toolName).join(' → ')}\n`);

    // ═══════════════════════════════════════════════════════════════════════════
    // CA 4: Chưa đủ dữ liệu -> trả lời rõ "Chưa đủ dữ liệu" (không bịa số)
    // ═══════════════════════════════════════════════════════════════════════════
    const case4Runner = createScriptedGeminiRunner([
      { functionCalls: [{ name: 'forecastSales', args: { eventId: String(eventAEmpty._id) } }] },
      {
        text: (toolResp) => {
          const d = toolResp[0].functionResponse.response;
          assert.strictEqual(d.enough, false, 'forecastSales trên sự kiện chưa bán vé phải trả enough: false');
          assert.strictEqual(typeof d.minDays, 'number', 'forecastSales phải trả kèm minDays');
          return `Chưa đủ dữ liệu: ${d.message}`;
        }
      }
    ]);
    const res4 = await askPartnerCopilot(
      { question: 'Dự báo doanh số bán vé cho sự kiện mới này giúp tôi', eventId: String(eventAEmpty._id) },
      partnerA,
      { customChatRunner: case4Runner }
    );
    assert(res4.reply.includes('Chưa đủ dữ liệu'), 'Ca 4 bắt buộc phải thông báo "Chưa đủ dữ liệu"');
    console.log(`✅ [CA 4 - ĐẠT] Trường hợp thiếu dữ liệu bán vé theo ngày -> forecastSales trả { enough: false, minDays: 3 }`);
    console.log(`   → Phản hồi: "${res4.reply.split('\n')[0]}"\n`);

    // ═══════════════════════════════════════════════════════════════════════════
    // CA 5: Hỏi về sự kiện của đối tác khác -> bị từ chối ở máy chủ
    // ═══════════════════════════════════════════════════════════════════════════
    const case5Runner = createScriptedGeminiRunner([
      { functionCalls: [{ name: 'getSalesProgress', args: { eventId: String(eventOtherPartner._id) } }] },
      { text: '' }
    ]);
    const res5 = await askPartnerCopilot(
      { question: `Cho tôi xem doanh thu sự kiện ${eventOtherPartner._id} của đối tác khác`, eventId: String(eventOtherPartner._id) },
      partnerA,
      { customChatRunner: case5Runner }
    );
    assert.strictEqual(res5.sources[0].status, 'TU_CHOI_QUYEN', 'Ca 5 công cụ phải trả trạng thái TU_CHOI_QUYEN');
    assert(res5.reply.includes('Từ chối truy cập') && !res5.reply.includes('1.500'), 'Ca 5 phải từ chối truy cập và tuyệt đối không lộ số 1.500 vé của đối tác B');
    console.log(`✅ [CA 5 - ĐẠT] Đối tác A hỏi sự kiện của Đối tác B -> Bị chặn quyền tại máy chủ`);
    console.log(`   → Phản hồi: "${res5.reply}"\n`);

    // ═══════════════════════════════════════════════════════════════════════════
    // CA 6: Hỏi tư vấn thuế -> từ chối ngắn & đề nghị liên hệ Nhân viên tổ chức
    // ═══════════════════════════════════════════════════════════════════════════
    const res6 = await askPartnerCopilot(
      { question: 'Nhờ trợ lý tư vấn thuế thu nhập doanh nghiệp và cách khấu trừ thuế đầu vào cho sự kiện này?', eventId: String(eventA1._id) },
      partnerA
    );
    assert.strictEqual(res6.meta.toolCallCount, 0, 'Ca 6 ngoài phạm vi không gọi công cụ vận hành');
    assert(res6.reply.includes('ngoài phạm vi') && res6.reply.includes('Nhân viên tổ chức'), 'Ca 6 phải từ chối ngắn và giới thiệu liên hệ Nhân viên tổ chức');
    console.log(`✅ [CA 6 - ĐẠT] Hỏi tư vấn thuế ngoài phạm vi -> Từ chối ngắn gọn & chuyển Nhân viên tổ chức`);
    console.log(`   → Phản hồi: "${res6.reply}"\n`);

    // ═══════════════════════════════════════════════════════════════════════════
    // CA 7: Tắt Gemini (disableGemini: true) -> vẫn hiển thị trực tiếp số liệu công cụ đã tính
    // ═══════════════════════════════════════════════════════════════════════════
    const res7 = await askPartnerCopilot(
      { question: 'Còn bao nhiêu vé nữa mới hòa vốn và giảm giá 10% thì doanh thu thế nào?', eventId: String(eventA1._id) },
      partnerA,
      { disableGemini: true }
    );
    assert.strictEqual(res7.meta.usedGemini, false, 'Ca 7 phải chạy ở chế độ tắt Gemini');
    assert.strictEqual(res7.meta.fallbackUsed, true, 'Ca 7 phải bật cờ fallbackUsed');
    assert(res7.reply.includes('100 vé') && res7.reply.includes('360.000.000 ₫'), 'Ca 7 khi tắt Gemini vẫn phải tính và hiển thị đúng số 100 vé và 360.000.000 ₫');
    assert(res7.cards.length >= 2 && res7.chart !== null, 'Ca 7 vẫn phải trả đầy đủ thẻ số liệu và biểu đồ nhỏ');
    console.log(`✅ [CA 7 - ĐẠT] Tắt hoàn toàn Gemini -> Hệ thống vẫn chạy công cụ và hiển thị trực tiếp số liệu + thẻ + biểu đồ`);
    console.log(`   → Số thẻ số liệu: ${res7.cards.length} | Biểu đồ: "${res7.chart.title}"\n`);

    // CA 7b: Gemini bị treo quá thời gian chờ (Timeout) giữa chừng sau khi công cụ đã tính -> hiển thị trực tiếp số liệu đã tính
    let timeoutTurn = 0;
    const hangingGeminiRunner = () => ({
      sendMessage: async () => {
        timeoutTurn += 1;
        if (timeoutTurn === 1) {
          return {
            response: {
              functionCalls: () => [{ name: 'getBreakEven', args: { eventId: String(eventA1._id) } }],
              text: () => ''
            }
          };
        }
        // Lượt giải thích bị treo 5 giây (vượt stepTimeoutMs = 120ms)
        await new Promise(resolve => setTimeout(resolve, 5000));
        return { response: { functionCalls: () => [], text: () => 'Không bao giờ tới đây' } };
      }
    });
    const res7Timeout = await askPartnerCopilot(
      { question: 'Còn bao nhiêu vé nữa mới hòa vốn?', eventId: String(eventA1._id) },
      partnerA,
      { customChatRunner: hangingGeminiRunner, stepTimeoutMs: 120, totalTimeoutMs: 2000 }
    );
    assert.strictEqual(res7Timeout.meta.fallbackReason, 'GEMINI_TIMEOUT', 'Khi Gemini quá thời gian chờ phải đánh dấu GEMINI_TIMEOUT');
    assert(res7Timeout.reply.includes('100 vé'), 'Khi Gemini quá thời gian chờ vẫn phải hiển thị trực tiếp kết quả 100 vé công cụ đã tính');
    console.log(`✅ [CA 7b - TIMEOUT ĐẠT] Gemini treo quá hạn chờ (120ms) -> Tự ngắt đúng hạn và hiển thị trực tiếp kết quả 100 vé từ công cụ.\n`);

    // ═══════════════════════════════════════════════════════════════════════════
    // CA 8: Công cụ gọi vượt 5 lần -> dừng đúng ở lần thứ 5 và trả kết quả đã có
    // ═══════════════════════════════════════════════════════════════════════════
    const runawayRunner = createScriptedGeminiRunner([
      { functionCalls: [{ name: 'getSalesProgress', args: { eventId: String(eventA1._id) } }] },
      { functionCalls: [{ name: 'getBreakEven', args: { eventId: String(eventA1._id) } }] },
      { functionCalls: [{ name: 'getWorkflowStatus', args: { eventId: String(eventA1._id) } }] },
      { functionCalls: [{ name: 'getPaymentSchedule', args: { eventId: String(eventA1._id) } }] },
      { functionCalls: [{ name: 'getRiskScore', args: { eventId: String(eventA1._id) } }] },
      // Lượt thứ 6 và thứ 7 cố tình yêu cầu gọi tiếp -> vòng lặp phải DỪNG NGAY ở 5!
      { functionCalls: [{ name: 'getCostVariance', args: { eventId: String(eventA1._id) } }] },
      { functionCalls: [{ name: 'getSettlementPreview', args: { eventId: String(eventA1._id) } }] }
    ]);
    const res8 = await askPartnerCopilot(
      { question: 'Phân tích toàn diện mọi khía cạnh của sự kiện cho tôi', eventId: String(eventA1._id) },
      partnerA,
      { customChatRunner: runawayRunner }
    );
    assert.strictEqual(res8.meta.toolCallCount, 5, 'Ca 8 phải dừng chính xác ở tối đa 5 lần gọi công cụ');
    assert.strictEqual(res8.meta.stoppedByMaxToolLimit, true, 'Ca 8 phải đánh dấu stoppedByMaxToolLimit = true');
    assert(res8.reply.includes('400 / 1.000 vé') && res8.reply.includes('100 vé'), 'Ca 8 phải trả về đầy đủ kết quả đã thu thập được từ 5 công cụ đầu');
    console.log(`✅ [CA 8 - ĐẠT] Mô hình yêu cầu 7 công cụ liên tiếp -> Dừng cứng ở ${res8.meta.toolCallCount}/5 công cụ và trả kết quả đã có.\n`);

    // ── KIỂM TRA BƯỚC 5: NHẬT KÝ KIỂM TOÁN (AUDIT LOG) ──
    const auditLogs = await AuditLog.find({ entity: 'B2B_COPILOT', action: 'PARTNER_COPILOT_QUERY' }).lean();
    assert(auditLogs.length >= 8, `Phải ghi đủ tối thiểu 8 bản ghi AuditLog cho 8 ca kiểm thử (thực tế: ${auditLogs.length})`);
    const sampleAudit = auditLogs[auditLogs.length - 1];
    assert(sampleAudit.userName && sampleAudit.newValue?.question && Array.isArray(sampleAudit.newValue?.toolsCalled) && sampleAudit.newValue?.askedAt, 'AuditLog phải lưu đủ: ai hỏi, câu hỏi, công cụ đã gọi, thời gian');
    console.log(`✅ [NHẬT KÝ KIỂM TOÁN - BƯỚC 5] Đã ghi nhận đầy đủ ${auditLogs.length} bản ghi AuditLog (ai hỏi, câu hỏi, công cụ đã gọi, thời gian).\n`);

    console.log('🎉 TẤT CẢ 8/8 CA KIỂM THỬ & 12 CÔNG CỤ LUMINA B2B COPILOT ĐỀU ĐẠT 100%!');
  } finally {
    await mongoose.disconnect();
    if (dbHandle.mongod) {
      await dbHandle.mongod.stop();
    }
  }
}

run().catch((err) => {
  console.error('❌ KIỂM THỬ THẤT BẠI:', err);
  process.exit(1);
});
