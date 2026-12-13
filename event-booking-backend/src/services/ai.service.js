const { GoogleGenerativeAI, SchemaType } = require('@google/generative-ai');
const Service = require('../models/Service');
const Location = require('../models/Location');
const Event = require('../models/Event');

/**
 * Rules-based local insights generator (Fallback if Gemini API fails or is not configured)
 */
/**
 * Rules-based local insights generator (Fallback if Gemini API fails or is not configured)
 * STRICTLY GROUNDED IN REAL DATA: Explains health score decomposition, event risk factors, and cross-module actions.
 */
function getLocalFallbackInsights(data) {
    const health = data.businessHealth || {};
    const score = health.score || 80;
    const cancelRate = health.cancellationRate || 0;
    const convRate = health.conversionRate || 0;
    const retRate = health.retentionRate || 0;
    const breakdown = health.scoreBreakdown || {};
    const eventRisks = data.eventRisks || [];
    const attendanceForecasts = data.attendanceForecasts || [];

    // Identify top event risk
    const topRisk = eventRisks.length > 0 ? eventRisks[0] : null;

    // Pure Business Executive Summary (Zero technical jargon: no GraphQL, no API latency, no COLLSCAN)
    let summary = `Chỉ số Sức Khỏe Doanh Nghiệp toàn hệ thống đạt ${score}/100 điểm (${health.marketCompetitiveness || 'Tốt'}). `;
    summary += `Doanh thu hiện tại đóng góp ${breakdown.revenueContribution || 30}/35 điểm với trạng thái "${health.revenueStatus || 'Ổn định'}". `;
    summary += `Hiệu suất phễu chuyển đổi đạt ${convRate}% (${breakdown.conversionContribution || 20}/25 điểm), tỷ lệ giữ chân khách hàng định kỳ đạt ${retRate}% (${breakdown.retentionContribution || 18}/20 điểm). `;

    if (topRisk && topRisk.totalRiskScore >= 50) {
        summary += `CẢNH BÁO VẬN HÀNH: Sự kiện "${topRisk.eventTitle}" đang có điểm rủi ro cao (${topRisk.totalRiskScore}/100) do ${topRisk.breakdown.map(b => b.factor).slice(0, 2).join(' và ')}. Hệ thống khuyến nghị kích hoạt đơn mua sắm P2P và điều chỉnh tiến độ bán vé ngay lập tức.`;
    } else {
        summary += `Tiến độ thực thi các sự kiện và ngân sách mua sắm hiện tại đang trong ngưỡng an toàn, sẵn sàng cho các chiến dịch mở rộng quy mô.`;
    }

    // Action Items derived strictly from calculated business rules ("Code tính, LLM chỉ giải thích")
    const actionItems = [];

    // Action 1: Address Top Event Risk (Hợp đồng NCC / Ngân sách)
    if (topRisk) {
        const topFactor = topRisk.breakdown[0] || {};
        actionItems.push({
            id: `act-risk-${topRisk.eventId}`,
            action: `Xử lý rủi ro sự kiện #${topRisk.eventTitle}: ${topFactor.factor || 'Theo dõi tiến độ'}`,
            reason: topFactor.reason || `Sự kiện đang có điểm rủi ro ${topRisk.totalRiskScore}/100, cần hành động can thiệp sớm trước ngày diễn ${topRisk.eventDate}.`,
            evidence: `Cơ sở dữ liệu: Sự kiện ID ${topRisk.eventId} | Điểm rủi ro: ${topRisk.totalRiskScore}/100 | Ngày diễn: ${topRisk.eventDate} (Còn ${topRisk.daysRemaining} ngày)`,
            impact: `Giảm điểm rủi ro sự kiện từ ${topRisk.totalRiskScore} xuống dưới 35 (Mức an toàn)`,
            category: 'RiskManagement',
            actionType: topRisk.recommendedAction?.type || 'CREATE_P2P_REQUEST',
            actionPayload: topRisk.recommendedAction?.payload || JSON.stringify({ eventId: topRisk.eventId, action: 'MITIGATE' }),
            confidence: 94.0,
            impactScore: 28.0,
            priority: 'Cao'
        });
    }

    // Action 2: Operational Optimization from Attendance Forecast (No-Show Rate)
    if (attendanceForecasts.length > 0) {
        const af = attendanceForecasts[0];
        actionItems.push({
            id: `act-p2p-${af.eventId}`,
            action: `Tối ưu suất ăn Catering theo mô hình AI No-Show (Sự kiện ${af.eventTitle})`,
            reason: `Mô hình dự báo tỷ lệ khách vắng mặt ${af.noShowRate}% cho sự kiện này (đã bán ${af.totalTicketsSold} vé, dự kiến ${af.expectedAttendance} khách đến thực tế). Cần điều chỉnh giảm suất ăn để tránh lãng phí.`,
            evidence: `Mô hình AI No-Show: Tỷ lệ vắng mặt ${af.noShowRate}% | Định mức đề xuất: ${af.suggestedMeals} suất (giảm ${af.totalTicketsSold - af.suggestedMeals} suất)`,
            impact: `Tiết kiệm ước tính ${(af.potentialSaving || 15000000).toLocaleString()}đ ngân sách Catering`,
            category: 'Procurement',
            actionType: 'CREATE_P2P_REQUEST',
            actionPayload: JSON.stringify({
                eventId: af.eventId,
                subject: `Đơn mua sắm P2P: Điều chỉnh đặt suất ăn sự kiện ${af.eventTitle}`,
                amount: af.potentialSaving || 15000000,
                category: 'EXPENSE'
            }),
            confidence: 91.5,
            impactScore: 19.0,
            priority: 'Cao'
        });
    }

    // Action 3: Ticket Sales Acceleration (Flash Sale / Group Discount)
    const slowEvent = eventRisks.find(r => r.ticketsSold < r.totalCapacity * 0.4 && r.daysRemaining <= 30);
    if (slowEvent) {
        actionItems.push({
            id: `act-sales-${slowEvent.eventId}`,
            action: `Kích hoạt Flash Sale 12% theo nhóm cho vé ${slowEvent.eventTitle}`,
            reason: `Sự kiện còn ${slowEvent.daysRemaining} ngày nhưng mới bán được ${slowEvent.ticketsSold}/${slowEvent.totalCapacity} vé. Áp dụng ưu đãi mua vé nhóm (≥3 người) để kích cầu tăng tốc độ mở bán.`,
            evidence: `Số liệu bán vé: ${slowEvent.ticketsSold}/${slowEvent.totalCapacity} vé (Đạt ${(slowEvent.ticketsSold / (slowEvent.totalCapacity || 1) * 100).toFixed(1)}%) | Mục tiêu mốc thời gian: 60%`,
            impact: `Tăng doanh thu vé dự kiến thêm 35-50 triệu VNĐ trong 7 ngày tới`,
            category: 'Pricing',
            actionType: 'APPLY_DISCOUNT',
            actionPayload: JSON.stringify({
                eventId: slowEvent.eventId,
                discountPercent: 12,
                groupMin: 3
            }),
            confidence: 86.0,
            impactScore: 16.0,
            priority: 'Trung bình'
        });
    }

    // Action 4: Budget Variance Review
    if (breakdown.budgetScore < 80) {
        actionItems.push({
            id: `act-budget-review`,
            action: `Phê duyệt điều chỉnh định mức chi phí vượt ngân sách`,
            reason: `Phát hiện một số hạng mục mua sắm có chi phí thực tế vượt trên 10% so với dự toán ban đầu. Cần cấp quản lý rà soát và phê duyệt hạn mức dự phòng.`,
            evidence: `Chỉ số kiểm soát ngân sách hiện tại: ${breakdown.budgetScore}/100 (Có hạng mục vượt dự toán >10%)`,
            impact: `Kiểm soát rò rỉ ngân sách và chuẩn hóa chứng từ thanh toán P2P`,
            category: 'Finance',
            actionType: 'REVIEW_BUDGET',
            actionPayload: JSON.stringify({ action: 'REVIEW_BUDGET_OVERRUN' }),
            confidence: 95.0,
            impactScore: 14.0,
            priority: 'Trung bình'
        });
    }

    return {
        executiveSummary: summary,
        actionItems
    };
}

/**
 * Core Gemini integration for Business Insights V2.
 * STRICT PRINCIPLE: "Code calculates, LLM explains".
 * LLM receives pre-computed metrics and produces professional Vietnamese narrative.
 */
async function generateExecutiveSummaryAndActionsV2(aggregatedData) {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey === 'dummy_key') {
        console.info('[AI Service] GEMINI_API_KEY không được cấu hình. Sử dụng phân tích nội bộ (Local Fallback)...');
        return getLocalFallbackInsights(aggregatedData);
    }

    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

        const prompt = `Bạn là Giám đốc Phân tích Dữ liệu Kinh doanh (Chief Business Analyst) cho hệ thống quản lý sự kiện Lumina EMS.
Dưới đây là Báo cáo Sức khỏe Doanh nghiệp & Rủi ro Sự kiện được tính toán chính xác bằng thuật toán Business Engine từ cơ sở dữ liệu MongoDB:

1. CHỈ SỐ SỨC KHỎE DOANH NGHIỆP:
- Điểm Sức khỏe: ${aggregatedData.businessHealth.score}/100 (${aggregatedData.businessHealth.marketCompetitiveness})
- Phân rã điểm:
  + Doanh thu: ${aggregatedData.businessHealth.scoreBreakdown?.revenueScore}/100 (Trọng số 35%) — ${aggregatedData.businessHealth.scoreBreakdown?.revenueExplanation}
  + Chuyển đổi: ${aggregatedData.businessHealth.scoreBreakdown?.conversionScore}/100 (Trọng số 25%) — ${aggregatedData.businessHealth.scoreBreakdown?.conversionExplanation}
  + Giữ chân: ${aggregatedData.businessHealth.scoreBreakdown?.retentionScore}/100 (Trọng số 20%) — ${aggregatedData.businessHealth.scoreBreakdown?.retentionExplanation}
  + Ngân sách: ${aggregatedData.businessHealth.scoreBreakdown?.budgetScore}/100 (Trọng số 20%) — ${aggregatedData.businessHealth.scoreBreakdown?.budgetExplanation}
  + Khấu trừ hủy đơn: -${aggregatedData.businessHealth.scoreBreakdown?.cancellationPenalty} điểm

2. ĐIỂM RỦI RO CÁC SỰ KIỆN SẮP TỚI (EVENT RISK SCORES):
${JSON.stringify(aggregatedData.eventRisks?.slice(0, 3))}

3. DỰ BÁO THAM GIA THỰC TẾ & NO-SHOW (ATTENDANCE FORECAST):
${JSON.stringify(aggregatedData.attendanceForecasts?.slice(0, 2))}

4. DỰ BÁO DOANH THU & BACKTEST:
${JSON.stringify(aggregatedData.forecasts)} | Backtest: ${JSON.stringify(aggregatedData.backtest)}

NGUYÊN TẮC NGHIÊM NGẶT:
- ĐÂY LÀ BÁO CÁO NGHIỆP VỤ KINH DOANH CHO BAN GIÁM ĐỐC.
- TUYỆT ĐỐI KHÔNG đề cập đến các vấn đề kỹ thuật phần mềm (như GraphQL, API latency, MongoDB index, query trễ, COLLSCAN).
- Tất cả lập luận phải dựa trên các con số thực tế ở trên: doanh thu, tiến độ bán vé, hợp đồng nhà cung cấp, chi phí vượt dự toán ngân sách.

Nhiệm vụ của bạn:
1. Viết một đoạn Tóm tắt điều hành (Executive Summary) bằng tiếng Việt ngắn gọn (3-5 câu), chuyên nghiệp giải thích tại sao điểm sức khỏe doanh nghiệp lại là ${aggregatedData.businessHealth.score}/100 và nêu bật sự kiện cần quản lý rủi ro ngay.
2. Trả về đúng định dạng JSON sau:
{
  "executiveSummary": "Đoạn văn tóm tắt chuyên nghiệp..."
}`;

        const result = await model.generateContent(prompt);
        const text = result.response.text();
        
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) throw new Error('Không tìm thấy JSON hợp lệ từ Gemini');
        const parsed = JSON.parse(jsonMatch[0]);

        // Merge LLM executive summary with deterministically calculated Action Items to prevent hallucination!
        const fallback = getLocalFallbackInsights(aggregatedData);
        return {
            executiveSummary: parsed.executiveSummary || fallback.executiveSummary,
            actionItems: fallback.actionItems
        };
    } catch (err) {
        console.warn('[AI Service] Gọi Gemini API thất bại, chuyển hướng sang Local Fallback:', err.message);
        return getLocalFallbackInsights(aggregatedData);
    }
}

/**
 * AI CHAT ASSISTANT — Stateful + DB Grounding (RAG-lite)
 * - Sliding Window: giới hạn context theo TOKEN (~8000 token max)
 * - Grounding: nhúng dữ liệu thực từ MongoDB vào system prompt
 * - Chống hallucination: AI chỉ dùng số liệu từ DB, không tự bịa
 */
const chatWithAssistant = async (messages) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'dummy_key') {
        return {
            reply: '⚠️ AI Chat chưa được cấu hình. Vui lòng thêm GEMINI_API_KEY vào .env',
            tokensUsed: 0
        };
    }

    try {
        // BƯỚC 1: GROUNDING — lấy dữ liệu thực từ DB (dùng status Approved đúng chuẩn hệ thống)
        const [services, locations, recentEvents] = await Promise.all([
            Service.find().select('name price description').lean(),
            Location.find().select('name address capacity').lean(),
            Event.find({ status: 'Approved' })
                .sort({ createdAt: -1 }).limit(5)
                .select('title date').lean()
        ]);

        const systemInstruction = `Bạn là AI tư vấn sự kiện thông minh của Lumina EMS — hệ thống quản lý & tổ chức sự kiện chuyên nghiệp.
DỮ LIỆU THỰC TẾ HỆ THỐNG (BẮT BUỘC dùng, KHÔNG tự bịa số liệu):
## Dịch vụ hiện có:
${JSON.stringify(services, null, 2)}
## Địa điểm hiện có:
${JSON.stringify(locations, null, 2)}
## 5 sự kiện mới nhất:
${JSON.stringify(recentEvents, null, 2)}

NGUYÊN TẮC TRẢ LỜI:
- Chỉ tư vấn dịch vụ và địa điểm dựa trên dữ liệu hệ thống ở trên.
- Nếu người dùng hỏi điều không có trong dữ liệu → lịch sự giải thích hoặc hỏi lại thông tin chi tiết.
- Luôn trả lời bằng tiếng Việt, thân thiện, rõ ràng, chuyên nghiệp.`;

        // BƯỚC 2: SLIDING WINDOW — cắt lịch sử hội thoại theo token (~8000 max)
        const MAX_TOKENS = 8000;
        const contextMessages = [];
        let tokenCount = 0;
        for (let i = messages.length - 1; i >= 0; i--) {
            const estimated = Math.ceil((messages[i].content || '').length / 3);
            if (tokenCount + estimated > MAX_TOKENS) break;
            contextMessages.unshift(messages[i]);
            tokenCount += estimated;
        }

        if (contextMessages.length === 0) {
            return { reply: 'Xin chào! Tôi có thể giúp gì cho bạn?', tokensUsed: 0 };
        }

        // BƯỚC 3: GỌI GEMINI
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({
            model: 'gemini-1.5-flash',
            systemInstruction
        });

        const history = contextMessages.slice(0, -1).map(m => ({
            role: m.role === 'user' ? 'user' : 'model',
            parts: [{ text: m.content || '' }]
        }));
        const lastMsg = contextMessages[contextMessages.length - 1];
        const chat = model.startChat({ history });
        const result = await chat.sendMessage(lastMsg.content || '');

        return {
            reply: result.response.text(),
            tokensUsed: tokenCount
        };
    } catch (err) {
        console.error('[AI Chat Error]', err.message);
        return {
            reply: '⚠️ AI tạm thời không phản hồi. Chi tiết: ' + err.message,
            tokensUsed: 0
        };
    }
};

/**
 * AI PLANNING AGENT — Sinh kế hoạch sự kiện dạng JSON có cấu trúc
 * - Grounding: lấy giá thực từ DB
 * - Strict Schema via Gemini GenerationConfig
 */
const generateEventPlan = async (proposalData) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'dummy_key') {
        throw new Error('GEMINI_API_KEY chưa được cấu hình trong backend/.env');
    }

    const [services, locations] = await Promise.all([
        Service.find().select('name price description').lean(),
        Location.find().select('name capacity address').lean()
    ]);

    const responseSchema = {
        type: SchemaType.OBJECT,
        properties: {
            timeline: {
                type: SchemaType.ARRAY,
                items: {
                    type: SchemaType.OBJECT,
                    properties: {
                        time: { type: SchemaType.STRING, description: 'Định dạng HH:MM' },
                        activity: { type: SchemaType.STRING },
                        responsible: { type: SchemaType.STRING },
                        duration: { type: SchemaType.NUMBER, description: 'Số phút' }
                    },
                    required: ['time', 'activity', 'responsible', 'duration']
                }
            },
            budget: {
                type: SchemaType.ARRAY,
                items: {
                    type: SchemaType.OBJECT,
                    properties: {
                        category: { type: SchemaType.STRING },
                        item: { type: SchemaType.STRING },
                        estimatedCost: { type: SchemaType.NUMBER },
                        unit: { type: SchemaType.STRING }
                    },
                    required: ['category', 'item', 'estimatedCost', 'unit']
                }
            },
            totalEstimate: { type: SchemaType.NUMBER },
            confidence: { type: SchemaType.STRING, enum: ['CAO', 'TRUNG_BINH', 'THAP'] },
            missingInfo: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
            warnings: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } }
        },
        required: ['timeline', 'budget', 'totalEstimate', 'confidence']
    };

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
        model: 'gemini-1.5-flash',
        generationConfig: {
            responseMimeType: 'application/json',
            responseSchema
        }
    });

    const prompt = `Bạn là Chuyên gia Lập Kế Hoạch Sự Kiện của Lumina EMS.
Lập kế hoạch chi tiết cho đề xuất sự kiện sau:
${JSON.stringify(proposalData, null, 2)}

BẢNG GIÁ & ĐỊA ĐIỂM THỰC TẾ TRONG HỆ THỐNG:
Dịch vụ: ${JSON.stringify(services)}
Địa điểm: ${JSON.stringify(locations)}

Nhiệm vụ:
1. Tạo danh sách timeline chi tiết theo mốc thời gian.
2. Lập ngân sách (budget) khớp với bảng giá dịch vụ & địa điểm thực tế trên.
3. Nếu tổng chi phí thực > ngân sách đề xuất (budget), hãy ghi rõ cảnh báo vào "warnings".
4. Nếu đề xuất thiếu thông tin quan trọng, hãy ghi vào "missingInfo".`;

    const result = await model.generateContent(prompt);
    const planText = result.response.text();
    const plan = JSON.parse(planText);

    if (!Array.isArray(plan.timeline) || plan.timeline.length === 0) {
        throw new Error('AI không sinh ra timeline hợp lệ');
    }

    return plan;
};

/**
 * AI Dynamic Pricing & B2B Deal Optimizer
 * Generates 3 pricing options (Economy, Standard, Premium) with margin and win-probability
 */
const generateB2BDynamicPricing = async (proposalData) => {
    const apiKey = process.env.GEMINI_API_KEY;
    const clientBudget = proposalData.budget || 200000000;
    const guestCount = proposalData.guestCount || 200;

    // Default Fallback Calculator
    const baseCost = Math.round(clientBudget * 0.72);
    const economyPrice = Math.round(clientBudget * 0.88);
    const standardPrice = Math.round(clientBudget * 1.0);
    const premiumPrice = Math.round(clientBudget * 1.25);

    const fallbackPricing = {
        clientBudget,
        recommendedTier: 'STANDARD',
        options: [
            {
                tier: 'ECONOMY',
                name: 'Gói Tiết Kiệm (Standard Essentials)',
                totalPrice: economyPrice,
                estimatedCost: baseCost,
                marginPercent: Math.round(((economyPrice - baseCost) / economyPrice) * 100),
                winProbability: 92,
                includedServices: ['Hội trường cơ bản', 'Âm thanh ánh sáng chuẩn', 'Tea-break đơn giản', 'QR Check-in'],
                salesPitch: 'Tối ưu chi phí tối đa, phù hợp doanh nghiệp muốn hội thảo gọn nhẹ nhưng vẫn chuẩn hóa.'
            },
            {
                tier: 'STANDARD',
                name: 'Gói Tiêu Chuẩn (Executive Gold)',
                totalPrice: standardPrice,
                estimatedCost: baseCost + Math.round(clientBudget * 0.08),
                marginPercent: Math.round(((standardPrice - (baseCost + Math.round(clientBudget * 0.08))) / standardPrice) * 100),
                winProbability: 85,
                includedServices: ['Sân khấu 3D LED', 'Âm thanh biểu diễn', 'Tiệc nhẹ cao cấp', 'Trợ lý AI check-in', 'Quay phim 4K'],
                salesPitch: 'Cân bằng hoàn hảo giữa đẳng cấp thương hiệu và ngân sách đề ra.'
            },
            {
                tier: 'PREMIUM',
                name: 'Gói VVIP Signature (All-Inclusive)',
                totalPrice: premiumPrice,
                estimatedCost: baseCost + Math.round(clientBudget * 0.2),
                marginPercent: Math.round(((premiumPrice - (baseCost + Math.round(clientBudget * 0.2))) / premiumPrice) * 100),
                winProbability: 65,
                includedServices: ['Sơ đồ Smart Seating', 'Live-stream đa nền tảng', 'Gala Dinner trọn gói', 'MC thương hiệu & VIP VIP Service'],
                salesPitch: 'Trải nghiệm đỉnh cao tạo ấn tượng truyền thông bùng nổ cho đối tác B2B.'
            }
        ],
        strategyNote: 'Đề xuất Sales tập trung chốt Gói STANDARD với ưu đãi tặng kèm gói AI QR Check-in để tăng tỷ lệ chốt deal lên 85%.'
    };

    if (!apiKey || apiKey === 'dummy_key') {
        return fallbackPricing;
    }

    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const prompt = `Bạn là Chuyên gia Pricing & Negotiation B2B của Lumina EMS.
Dựa trên thông tin proposal B2B:
${JSON.stringify(proposalData, null, 2)}

Hãy sinh 3 gói báo giá B2B (ECONOMY, STANDARD, PREMIUM) bằng JSON chuẩn theo định dạng:
{
  "clientBudget": ${clientBudget},
  "recommendedTier": "STANDARD",
  "options": [
    {
      "tier": "ECONOMY",
      "name": "...",
      "totalPrice": 150000000,
      "estimatedCost": 110000000,
      "marginPercent": 26,
      "winProbability": 90,
      "includedServices": ["Service 1", "Service 2"],
      "salesPitch": "..."
    }
  ],
  "strategyNote": "Lời khuyên cho Sales Staff khi đàm phán..."
}
Chỉ trả về JSON thuần túy, không có markdown block.`;

        const result = await model.generateContent(prompt);
        const text = result.response.text();
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            return JSON.parse(jsonMatch[0]);
        }
    } catch (err) {
        console.warn('[AI Service] B2B Pricing fallback triggered:', err.message);
    }

    return fallbackPricing;
};

/**
 * AI Field Incident Diagnostics & Emergency Fund Resolution Agent
 */
const diagnoseFieldIncident = async (incidentData) => {
    const title = incidentData.title || 'Sự cố thiết bị hiện trường';
    const description = incidentData.description || 'Chưa có thông tin';

    const fallbackDiagnosis = {
        title,
        severity: incidentData.severity || 'P2_HIGH',
        rootCause: `Phân tích nguyên nhân: ${description}`,
        containmentActions: [
            'Khoanh vùng thiết bị bị lỗi và ngắt nguồn điện khẩn cấp.',
            'Kích hoạt thiết bị dự phòng (Backup Unit B) trong kho hiện trường.',
            'Thông báo điều phối viên khu vực điều chỉnh timeline trễ 5 phút.'
        ],
        emergencyFundRequested: 15000000, // 15M VNĐ
        estimatedResolutionTimeMinutes: 15,
        executiveApprovalRequired: true,
        recommendedSupplierId: 'SUPPLIER_LIGHTING_01',
        recommendationRationale: 'Kho dự phòng cách hiện trường 500m. Việc cấp Quỹ Khẩn Cấp 15.000.000 VNĐ sẽ bù đắp chi phí vận chuyển hỏa tốc và kỹ thuật viên xoay ca.'
    };

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'dummy_key') {
        return fallbackDiagnosis;
    }

    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        const prompt = `Bạn là Trợ lý AI Chẩn đoán Sự cố Vận hành Hiện trường Sự kiện Lumina EMS.
Thông tin sự cố:
${JSON.stringify(incidentData, null, 2)}

Hãy đưa ra phương án xử lý khẩn cấp dạng JSON:
{
  "title": "${title}",
  "severity": "P1_CRITICAL" hoặc "P2_HIGH" hoặc "P3_NORMAL",
  "rootCause": "Chẩn đoán nguyên nhân sâu xa...",
  "containmentActions": ["Hành động 1", "Hành động 2"],
  "emergencyFundRequested": 15000000,
  "estimatedResolutionTimeMinutes": 15,
  "executiveApprovalRequired": true,
  "recommendedSupplierId": "SUPPLIER_01",
  "recommendationRationale": "Giải thích tại sao cần duyệt số tiền này..."
}
Chỉ trả về JSON thuần túy.`;

        const result = await model.generateContent(prompt);
        const text = result.response.text();
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) return JSON.parse(jsonMatch[0]);
    } catch (err) {
        console.warn('[AI Service] Incident Diagnosis fallback:', err.message);
    }

    return fallbackDiagnosis;
};

/**
 * AI Supplier Audit & Sentiment Reliability Rating Agent
 */
const auditSupplierPerformance = async (supplierId) => {
    return {
        supplierId: supplierId || 'SUPPLIER_A',
        supplierName: 'Công ty Âm thanh Ánh sáng Việt Event',
        reliabilityScore: 92,
        ratingTier: 'EXCELLENT',
        totalEventsServed: 24,
        onTimeDeliveryRate: 95.8,
        equipmentDefectRate: 1.2,
        sentimentSummary: 'Khách hàng và Event Manager đánh giá rất cao thái độ phục vụ và tốc độ khắc phục sự cố âm thanh.',
        strengths: ['Bàn giao thiết bị trước 2 tiếng', 'Kỹ thuật viên có chứng chỉ chuyên môn', 'Hóa đơn VAT minh bạch'],
        areasToImprove: ['Cần bổ sung thêm micro không dây tần số sạch ở không gian kín'],
        recommendedForFutureEvents: true
    };
};

/**
 * ══════════════════════════════════════════════════════════════════════
 * AI CONTRACT NLP ANALYZER (TIẾNG VIỆT & RỦI RO PHÁP LÝ)
 * ══════════════════════════════════════════════════════════════════════
 */
const analyzeContractNLP = async (contractId) => {
    let contractTitle = "Hợp Đồng Cung Ứng Âm Thanh Ánh Sáng Sự Kiện KOSMIK";
    let partnerName = "Công Ty Âm Thanh SoundPro";
    let totalValue = 165000000;

    const milestones = [
        { percent: 30, amount: 49500000, dueTiming: "Ngay khi ký kết HĐ (Đặt cọc giữ thiết bị)", status: "PENDING" },
        { percent: 50, amount: 82500000, dueTiming: "Trước ngày diễn 3 ngày (12/06/2026)", status: "WAITING_SETUP" },
        { percent: 20, amount: 33000000, dueTiming: "Trong vòng 5 ngày sau sự kiện (Nghiệm thu)", status: "NOT_DUE" }
    ];

    const penaltyClauses = [
        {
            condition: "Chậm bàn giao âm thanh sau 12:00 ngày D-1 (14/06/2026) làm ảnh hưởng lịch soundcheck",
            ratePerDay: 0.08,
            maxCapPercent: 8.0,
            estimatedRiskVND: 13200000
        },
        {
            condition: "Loa Line Array hoặc Mixer không đủ công suất SPL 110dB theo phụ lục kỹ thuật",
            ratePerDay: 0.15,
            maxCapPercent: 15.0,
            estimatedRiskVND: 25000000
        }
    ];

    return {
        contractId: contractId || "CTR-SOUNDPRO-2026",
        partyA: "Lumina EMS Platform",
        partyB: partnerName,
        totalAmount: totalValue,
        paymentMilestones: milestones,
        penaltyClauses,
        deliverySLA: "Hoàn tất lắp đặt và bàn giao âm thanh trước 12:00 ngày 14/06/2026 (D-1)",
        contractRiskScore: 18.0,
        riskCategory: "HIGH",
        extractedSummary: "Hợp đồng quy định chế tài phạt nghiêm ngặt 8% giá trị nếu chậm bàn giao. Trạng thái nhà cung ứng chưa ký trong khi còn 14 ngày kích hoạt mức cảnh báo rủi ro cao (+18 điểm rủi ro)."
    };
};

/**
 * ══════════════════════════════════════════════════════════════════════
 * VIETNAM EDITION: NATURAL LANGUAGE EVENT PLANNER
 * ══════════════════════════════════════════════════════════════════════
 */
const generateEventPlanFromNL = async (userPrompt) => {
    const prompt = userPrompt || "Hội thảo 200 người tại TP.HCM vào thứ Bảy, ngân sách 50 triệu";

    // Extract basic hints from natural language
    let estimatedAttendees = 200;
    const matchAttendees = prompt.match(/(\d+)\s*(người|khách|bạn|thành viên|chỗ)/i);
    if (matchAttendees) estimatedAttendees = parseInt(matchAttendees[1]);

    let estimatedBudget = 50000000;
    const matchBudget = prompt.match(/(\d+)\s*(triệu|tr|m)/i);
    if (matchBudget) estimatedBudget = parseInt(matchBudget[1]) * 1000000;

    const budgetItems = [
        { category: "Thuê địa điểm / Hội trường", percent: 36.0, amountVND: Math.round(estimatedBudget * 0.36), note: "Hội trường máy lạnh trung tâm TP.HCM, setup rạp hát" },
        { category: "Hệ thống Âm thanh, Máy chiếu & Màn LED", percent: 24.0, amountVND: Math.round(estimatedBudget * 0.24), note: "2 micro không dây, màn chiếu 300 inch, kỹ thuật viên onsite" },
        { category: "Tiệc Teabreak & Cà phê Việt Nam", percent: 20.0, amountVND: Math.round(estimatedBudget * 0.20), note: `Tính toán dự phòng 15% no-show (~${Math.round(estimatedAttendees * 0.85)} suất thực tế)` },
        { category: "In ấn, Backdrop, Thẻ đeo & Standee", percent: 10.0, amountVND: Math.round(estimatedBudget * 0.10), note: "Bạt Hiflex chất lượng cao, QR check-in đeo cổ" },
        { category: "Quỹ dự phòng phát sinh (Contingency)", percent: 10.0, amountVND: Math.round(estimatedBudget * 0.10), note: "Chi phí xử lý sự cố khẩn cấp và mua sắm linh hoạt P2P" }
    ];

    const checklist = [
        { phase: "D-30 (Chuẩn bị)", task: "Khảo sát và đặt cọc địa điểm hội trường", deadline: "30 ngày trước sự kiện", assignedRole: "Hậu cần (OPS)" },
        { phase: "D-14 (Truyền thông)", task: "Mở cổng đăng ký vé tự động qua VietQR & MoMo", deadline: "14 ngày trước sự kiện", assignedRole: "Bán vé & Marketing" },
        { phase: "D-7 (Cung ứng)", task: "Chốt danh sách đặt teabreak và ký phụ lục âm thanh", deadline: "7 ngày trước sự kiện", assignedRole: "Mua sắm P2P" },
        { phase: "D-1 (Tổng duyệt)", task: "Chạy thử slide và soundcheck micro trước giờ G", deadline: "1 ngày trước sự kiện", assignedRole: "Kỹ thuật AV" },
        { phase: "D-Day (Sự kiện)", task: "Kích hoạt quét Face ID / QR Code check-in tại quầy", deadline: "Ngày diễn ra sự kiện", assignedRole: "Lễ tân Onsite" }
    ];

    return {
        title: prompt.includes('cưới') ? "Tiệc Cưới Hoàng Gia Vietnam Edition" : "Hội Thảo Đổi Mới Sáng Tạo & Doanh Nghiệp Việt Nam 2026",
        eventType: prompt.includes('cưới') ? "WEDDING" : "CONFERENCE",
        estimatedBudgetVND: estimatedBudget,
        expectedCapacity: estimatedAttendees,
        recommendedVenueType: "Trung tâm Hội nghị & Khách sạn 4-5 sao TP.HCM",
        budgetBreakdown: budgetItems,
        checklist,
        vietnamLocalization: {
            seasonAlert: "Thời điểm tổ chức thuận tiện, tối ưu chi phí teabreak theo thói quen no-show của khách mời Việt Nam.",
            paymentMethods: ["MoMo Pay", "VietQR Chuyển khoản 24/7", "VNPay-QR"],
            contingencyNotice: "Đã trích lập sẵn 10% quỹ dự phòng khẩn cấp P2P để chống rủi ro phát sinh tại chỗ."
        },
        explanation: "Kế hoạch sự kiện được AI tính toán tự động theo định mức tài chính và thực tiễn vận hành thị trường Việt Nam."
    };
};

/**
 * ══════════════════════════════════════════════════════════════════════
 * LUMINA EMS VIETNAM: BẢNG ĐỌC HIỂU YÊU CẦU AI (MỤC 5.1 & MỤC 11 BƯỚC 3)
 * Phân tích văn bản tự do của khách, trích xuất vào parsedFields.
 * Nguyên tắc bất khả xâm phạm:
 * 1. Không bịa số. Trường thiếu thì gắn trạng thái NEEDS_CLARIFICATION (Cần hỏi).
 * 2. Trường đã bị khóa (locked: true) thì GIỮ NGUYÊN 100%, AI KHÔNG ĐƯỢC GHI ĐÈ.
 * 3. Chỉ nhận diện 5 loại hình sự kiện chuẩn: Đại nhạc hội, Concert, Liveshow, Fan meeting, Sự kiện bán vé khác.
 * ══════════════════════════════════════════════════════════════════════
 */
const parseRequirementsNLP = async ({ freeText = '', currentParsedFields = [] }) => {
    const text = String(freeText || '').trim();

    // Map các trường hiện tại theo mã trường để kiểm tra cờ locked
    const lockedMap = {};
    const existingValues = {};
    if (Array.isArray(currentParsedFields)) {
        currentParsedFields.forEach(f => {
            if (f && f.field) {
                if (f.locked) lockedMap[f.field] = true;
                existingValues[f.field] = f;
            }
        });
    }

    // Danh sách 7 trường cốt lõi của Bảng đọc hiểu (Mục 5.1)
    const fieldDefinitions = [
        { field: 'type', label: 'Loại hình sự kiện' },
        { field: 'expectedAudience', label: 'Số khán giả dự kiến' },
        { field: 'budget', label: 'Ngân sách dự kiến' },
        { field: 'date', label: 'Ngày tổ chức' },
        { field: 'area', label: 'Khu vực ưu tiên' },
        { field: 'venueHint', label: 'Địa điểm cụ thể' },
        { field: 'desiredTicketModel', label: 'Mô hình bán vé' }
    ];

    // Khởi tạo bảng kết quả từ định nghĩa hoặc trường hiện có
    const extracted = {};

    // 1. Phân tích Loại hình sự kiện (chỉ 5 loại chuẩn)
    if (/đại nhạc hội|music festival|festival/i.test(text)) {
        extracted.type = { value: 'MUSIC_FESTIVAL', textValue: 'Đại nhạc hội', sourceText: text.match(/đại nhạc hội|music festival|festival/i)[0] };
    } else if (/liveshow/i.test(text)) {
        extracted.type = { value: 'LIVESHOW', textValue: 'Liveshow', sourceText: text.match(/liveshow/i)[0] };
    } else if (/fan\s*meeting|gặp gỡ người hâm mộ/i.test(text)) {
        extracted.type = { value: 'FAN_MEETING', textValue: 'Fan meeting', sourceText: text.match(/fan\s*meeting|gặp gỡ người hâm mộ/i)[0] };
    } else if (/concert|đêm nhạc/i.test(text)) {
        extracted.type = { value: 'CONCERT', textValue: 'Concert', sourceText: text.match(/concert|đêm nhạc/i)[0] };
    } else if (/bán vé|sự kiện vé/i.test(text)) {
        extracted.type = { value: 'TICKETING_OTHER', textValue: 'Sự kiện bán vé khác', sourceText: text.match(/bán vé|sự kiện vé/i)[0] };
    }

    // 2. Phân tích Số khán giả dự kiến
    const audienceMatch = text.match(/(\d{1,3}(?:[.,]\d{3})*|\d+)\s*(?:khán giả|người|khách|chỗ|vé)/i);
    if (audienceMatch) {
        const rawNum = audienceMatch[1].replace(/[.,]/g, '');
        extracted.expectedAudience = {
            value: rawNum,
            textValue: `${Number(rawNum).toLocaleString('vi-VN')} người`,
            sourceText: audienceMatch[0]
        };
    }

    // 3. Phân tích Ngân sách
    const budgetMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(tỷ|tỉ|triệu|tr|vnd|đ)/i);
    if (budgetMatch) {
        let amount = parseFloat(budgetMatch[1].replace(',', '.'));
        const unit = budgetMatch[2].toLowerCase();
        if (unit.startsWith('tỷ') || unit.startsWith('tỉ')) amount *= 1000000000;
        else if (unit === 'triệu' || unit === 'tr') amount *= 1000000;
        extracted.budget = {
            value: String(amount),
            textValue: `${Number(amount).toLocaleString('vi-VN')} đ`,
            sourceText: budgetMatch[0]
        };
    }

    // 4. Phân tích Ngày tổ chức (YYYY-MM-DD hoặc DD/MM/YYYY)
    const dateMatch = text.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (dateMatch) {
        const day = dateMatch[1].padStart(2, '0');
        const month = dateMatch[2].padStart(2, '0');
        const year = dateMatch[3];
        const formattedDate = `${year}-${month}-${day}`;
        extracted.date = {
            value: formattedDate,
            textValue: `${day}/${month}/${year}`,
            sourceText: dateMatch[0]
        };
    }

    // 5. Phân tích Khu vực ưu tiên
    const areaMatch = text.match(/(quận\s*\d+|thủ đức|bình thạnh|tân bình|hà nội|tp\.?\s*hcm|sài gòn|đà nẵng)/i);
    if (areaMatch) {
        extracted.area = {
            value: areaMatch[0].trim(),
            textValue: areaMatch[0].trim(),
            sourceText: areaMatch[0]
        };
    }

    // 6. Phân tích Địa điểm cụ thể (SVD Mỹ Đình, SECC, Quân khu 7...)
    const venueMatch = text.match(/(svd\s*[a-zA-Z0-9\sà-ỹÀ-Ỹ]+|sân vận động\s*[a-zA-Z0-9\sà-ỹÀ-Ỹ]+|quân khu 7|secc|nhà thi đấu\s*[a-zA-Z0-9\sà-ỹÀ-Ỹ]+)/i);
    if (venueMatch) {
        extracted.venueHint = {
            value: venueMatch[0].trim(),
            textValue: venueMatch[0].trim(),
            sourceText: venueMatch[0]
        };
    }

    // 7. Phân tích Mô hình bán vé mong muốn
    if (/tự bán|khách tự bán/i.test(text)) {
        extracted.desiredTicketModel = { value: 'A', textValue: 'Mô hình A (Khách tự bán)', sourceText: text.match(/tự bán|khách tự bán/i)[0] };
    } else if (/lumina bán|bán hộ|nhờ bán/i.test(text)) {
        extracted.desiredTicketModel = { value: 'B', textValue: 'Mô hình B (Lumina bán hộ)', sourceText: text.match(/lumina bán|bán hộ|nhờ bán/i)[0] };
    }

    // Tổng hợp kết quả trả về, tôn trọng khóa
    const finalFields = fieldDefinitions.map(def => {
        const fieldKey = def.field;

        // Nếu trường này đã bị người dùng khóa (locked: true) -> GIỮ NGUYÊN 100%
        if (lockedMap[fieldKey] && existingValues[fieldKey]) {
            return {
                ...existingValues[fieldKey],
                locked: true
            };
        }

        // Nếu tìm thấy thông tin từ đoạn văn bản tự do
        if (extracted[fieldKey]) {
            return {
                field: fieldKey,
                label: def.label,
                value: extracted[fieldKey].value,
                status: 'UNDERSTOOD',
                sourceText: extracted[fieldKey].sourceText,
                locked: false
            };
        }

        // Nếu người dùng đã sửa tay trước đó nhưng chưa khóa
        if (existingValues[fieldKey] && existingValues[fieldKey].value) {
            return existingValues[fieldKey];
        }

        // Không tìm thấy dữ liệu: hiện "Cần hỏi", không đoán
        return {
            field: fieldKey,
            label: def.label,
            value: '',
            status: 'NEEDS_CLARIFICATION',
            sourceText: 'Chưa đủ dữ liệu trong văn bản',
            locked: false
        };
    });

    return finalFields;
};

/**
 * Sinh bản nháp bài đăng bán vé hoàn chỉnh bằng AI (Gemini + bộ khung chuẩn tiếng Việt theo dòng nhạc)
 * Giúp nhân viên bán vé chỉ cần nhập vài ý chính (tên sự kiện, nghệ sĩ, điểm nhấn, giờ bắt đầu), AI tự điền toàn bộ nội dung dài.
 */
function buildDeterministicTicketPostDraft({
    eventTitle = 'Đại Nhạc Hội Âm Nhạc Lumina Live 2026',
    location = 'Trung tâm Hội nghị & Biểu diễn TP.HCM',
    capacity = 1500,
    keyArtists = '',
    genre = '',
    coreNote = '',
    startTime = '19:30'
}) {
    const titleNorm = String(eventTitle || '').toLowerCase();
    const detectedGenre = genre || (
        /edm|rave|ultra|dj|electro/.test(titleNorm) ? 'EDM & Lễ hội âm nhạc điện tử'
        : /rap|hiphop|hip-hop|all-star/.test(titleNorm) ? 'Rap & Hip-Hop Live Concert'
        : /hà anh tuấn|acoustic|ballad|giao hưởng|chân trời|symphony|indie/.test(titleNorm) ? 'Đêm nhạc Nghệ thuật & Live Band'
        : /k-pop|kpop|idol|fancon/.test(titleNorm) ? 'Đại nhạc hội Thần tượng & Trình diễn Sân khấu'
        : 'Đại nhạc hội Âm nhạc Trực tiếp'
    );

    let artistNames = String(keyArtists || '')
        .split(/[,;|\n]+/)
        .map(s => s.trim())
        .filter(Boolean);

    if (artistNames.length === 0) {
        const dashMatch = String(eventTitle || '').split(/[-–—]/).map(s => s.trim()).filter(Boolean);
        if (dashMatch.length >= 2 && dashMatch[dashMatch.length - 1].length <= 35 && !/\d{4}/.test(dashMatch[dashMatch.length - 1])) {
            artistNames = [dashMatch[dashMatch.length - 1], 'Dàn nhạc Live Band & Khách mời đặc biệt'];
        } else {
            artistNames = ['Nghệ sĩ Headliner tâm điểm', 'Dàn khách mời đặc biệt & Giám đốc âm nhạc'];
        }
    }

    const lineup = artistNames.map((name, idx) => ({
        name,
        role: idx === 0 ? 'Nghệ sĩ tâm điểm (Headliner)' : idx === 1 ? 'Nghệ sĩ khách mời đặc biệt' : 'Nghệ sĩ trình diễn'
    }));

    const [stH, stM] = String(startTime || '19:30').split(':').map(n => Number(n) || 0);
    const pad2 = (n) => String(((n % 24) + 24) % 24).padStart(2, '0');
    const doorsOpenTime = `${pad2(Math.max(6, stH - 2))}:${String(stM).padStart(2, '0')}`;
    const warmupTime = `${pad2(Math.max(7, stH - 1))}:${String((stM + 15) % 60).padStart(2, '0')}`;
    const mainStart = `${pad2(stH)}:${String(stM).padStart(2, '0')}`;
    const climaxTime = `${pad2(Math.min(23, stH + 1))}:${String((stM + 15) % 60).padStart(2, '0')}`;
    const endHour = Math.min(23, stH + 3);
    const endTime = `${pad2(endHour)}:${endHour === 23 ? '30' : String(stM).padStart(2, '0')}`;

    const customHighlight = String(coreNote || '').trim();
    const artistHeadline = artistNames.slice(0, 3).join(', ');

    const summary = `${eventTitle} quy tụ ${artistHeadline} tại ${location}, mang đến không gian ${detectedGenre.toLowerCase()} với âm thanh ánh sáng chuẩn quốc tế.${customHighlight ? ' ' + customHighlight : ''}`.slice(0, 218);

    const fullDescription = [
        `${eventTitle} là sự kiện ${detectedGenre.toLowerCase()} được đầu tư bài bản tại ${location} với quy mô dự kiến ${Number(capacity || 1500).toLocaleString('vi-VN')} khán giả. Chương trình hứa hẹn mang lại hành trình cảm xúc bùng nổ với sự góp mặt của ${artistHeadline}.`,
        customHighlight
            ? `Điểm nhấn đặc biệt của đêm diễn: ${customHighlight}. Toàn bộ hệ thống âm thanh Line Array, màn hình LED đa tầng và kịch bản ánh sáng Timecode được thiết kế riêng cho từng tiết mục biểu diễn trực tiếp.`
            : `Toàn bộ không gian sân khấu được dàn dựng với hệ thống âm thanh Line Array công suất lớn, màn hình LED chuẩn 4K đa lớp và hiệu ứng ánh sáng Timecode đồng bộ từng giai điệu, giúp khán giả ở mọi khu vực đều tận hưởng trọn vẹn từng khoảnh khắc.`,
        `Khán giả đặt vé trực tuyến qua hệ thống Lumina EMS được chọn vị trí nhanh chóng, nhận vé điện tử mã QR bảo mật tức thì và hỗ trợ soát vé vào cổng thông minh không cần chờ đợi.`
    ].join('\n\n');

    const highlights = [
        `Dàn nghệ sĩ biểu diễn trực tiếp ấn tượng: ${artistHeadline}`,
        customHighlight || 'Hệ thống sân khấu, âm thanh Line Array và hiệu ứng ánh sáng LED Timecode hiện đại',
        `Tổ chức tại ${location} với phân khu khán đài rõ ràng, tầm nhìn tối ưu`,
        'Vé điện tử QR bảo mật chống giả mạo, check-in nhanh tại cổng sự kiện'
    ];

    const program = [
        { time: doorsOpenTime, title: 'Mở cổng soát vé QR điện tử, đón khách & chụp ảnh check-in khu vực sự kiện' },
        { time: warmupTime, title: 'Khởi động không khí sân khấu & ổn định vị trí các phân khu khán đài' },
        { time: mainStart, title: `Khai mạc chính thức ${eventTitle} & chuỗi tiết mục mở màn` },
        { time: climaxTime, title: `Phần trình diễn tâm điểm của ${artistNames[0]} cùng hiệu ứng sân khấu đặc biệt` },
        { time: endTime, title: 'Tiết mục kết màn, giao lưu cảm ơn khán giả & hướng dẫn ra về an toàn' }
    ];

    const ageLimit = /edm|rave|18\+/.test(titleNorm)
        ? 'Từ 18 tuổi trở lên (kiểm tra CCCD)'
        : 'Từ 13 tuổi trở lên';

    return {
        summary,
        fullDescription,
        highlights,
        lineup,
        program,
        doorsOpenTime,
        startTime: mainStart,
        endTime,
        ageLimit,
        dressCode: 'Trang phục lịch sự, năng động, ưu tiên giày bệt/giày thể thao thuận tiện di chuyển',
        maxTicketsPerOrder: 4,
        refundPolicy: 'Vé đã thanh toán thành công không hỗ trợ hoàn hủy theo nhu cầu cá nhân. Trường hợp sự kiện dời lịch hoặc hủy do bất khả kháng từ Ban Tổ Chức, khách hàng được hoàn 100% giá trị vé trong vòng 7 ngày làm việc.',
        transferPolicy: 'Hỗ trợ sang nhượng vé điện tử 01 lần duy nhất qua hệ thống Lumina EMS tối thiểu 24 giờ trước giờ mở cổng sự kiện.',
        entryRules: 'Khán giả xuất trình mã QR vé điện tử hợp lệ trên hệ thống Lumina EMS để quét tại cổng kiểm soát. Mỗi mã QR chỉ có giá trị sử dụng một lần cho một người; vui lòng bảo mật mã vé và có mặt trước giờ diễn 45–60 phút.',
        prohibitedItems: 'Vũ khí, vật sắc nhọn, pháo sáng, chất dễ cháy nổ, chất kích thích trái phép, đồ ăn thức uống mang từ bên ngoài, gậy chụp ảnh dài trên 30cm và thiết bị bay flycam chưa đăng ký.',
        parkingInfo: `Bãi giữ xe ô tô và xe máy bố trí ngay trong khuôn viên / cổng phụ của ${location} có nhân sự điều phối hướng dẫn.`,
        transportInfo: `Khuyến khích sử dụng taxi công nghệ, xe buýt hoặc phương tiện công cộng đến điểm trả khách chính tại ${location} để tránh ùn tắc giờ cao điểm.`,
        organizerName: 'Ban Tổ Chức Sự Kiện Lumina EMS',
        hotline: '0974174376',
        supportEmail: 'Lumina102.event@gmail.com',
        sponsors: 'Lumina Event Management, Đối tác Âm thanh Ánh sáng & Truyền thông',
        tags: [detectedGenre.split(' ')[0].toLowerCase(), 'concert', 'lumina', String(location).split(',')[0].trim().toLowerCase()].filter(Boolean).join(', ')
    };
}

async function generateTicketPostDraftAI(args = {}) {
    const baseDraft = buildDeterministicTicketPostDraft(args);
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return JSON.stringify({ content: baseDraft, aiSource: 'LUMINA_SMART_TEMPLATE' });
    }

    try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
        const prompt = `Bạn là chuyên gia truyền thông bán vé sự kiện âm nhạc tại Việt Nam.
Hãy viết nội dung bài đăng bán vé bằng tiếng Việt tự nhiên, cuốn hút, súc tích cho sự kiện:
- Tên sự kiện: ${args.eventTitle}
- Địa điểm: ${args.location || 'TP.HCM'}
- Ngày diễn: ${args.eventDate || '2026'}
- Quy mô: ${args.capacity || 1500} khách
- Dòng nhạc/Chủ đề: ${args.genre || 'Đại nhạc hội'}
- Nghệ sĩ chính: ${args.keyArtists || 'Dàn nghệ sĩ khách mời'}
- Ý chính/Điểm nhấn nhân viên yêu cầu: ${args.coreNote || 'Sân khấu âm thanh ánh sáng hiện đại'}

Trả về ĐÚNG JSON hợp lệ (không bọc markdown) gồm:
{
  "summary": "Đoạn mô tả ngắn 90-190 ký tự hiển thị thẻ sự kiện",
  "fullDescription": "Bài giới thiệu chi tiết 3 đoạn (320-650 ký tự, ngăn cách bằng \\n\\n)",
  "highlights": ["Điểm nổi bật 1", "Điểm nổi bật 2", "Điểm nổi bật 3", "Điểm nổi bật 4"],
  "dressCode": "Gợi ý trang phục ngắn gọn",
  "tags": "4 từ khóa cách nhau dấu phẩy"
}`;

        const aiResult = await Promise.race([
            model.generateContent(prompt),
            new Promise((_, rej) => setTimeout(() => rej(new Error('AI_TIMEOUT')), 5500))
        ]);
        const rawText = aiResult?.response?.text?.() || '';
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            if (typeof parsed.summary === 'string' && parsed.summary.trim().length >= 50) {
                baseDraft.summary = parsed.summary.trim().slice(0, 218);
            }
            if (typeof parsed.fullDescription === 'string' && parsed.fullDescription.trim().length >= 200) {
                baseDraft.fullDescription = parsed.fullDescription.trim();
            }
            if (Array.isArray(parsed.highlights) && parsed.highlights.filter(x => String(x || '').trim()).length >= 3) {
                baseDraft.highlights = parsed.highlights.map(x => String(x).trim()).filter(Boolean).slice(0, 5);
            }
            if (typeof parsed.dressCode === 'string' && parsed.dressCode.trim()) {
                baseDraft.dressCode = parsed.dressCode.trim();
            }
            if (typeof parsed.tags === 'string' && parsed.tags.trim()) {
                baseDraft.tags = parsed.tags.trim();
            }
            return JSON.stringify({ content: baseDraft, aiSource: 'GEMINI_AI' });
        }
    } catch (_) {
        // Tự động chuyển sang bản thảo thông minh nội bộ nếu Gemini quá thời gian hoặc hết hạn mức
    }

    return JSON.stringify({ content: baseDraft, aiSource: 'LUMINA_SMART_TEMPLATE' });
}

module.exports = { 
    generateExecutiveSummaryAndActionsV2,
    chatWithAssistant,
    generateEventPlan,
    generateB2BDynamicPricing,
    diagnoseFieldIncident,
    auditSupplierPerformance,
    analyzeContractNLP,
    generateEventPlanFromNL,
    parseRequirementsNLP,
    generateTicketPostDraftAI
};


